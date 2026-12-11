-- Samen lezen: discussie per leesdeel (2026-12-09).
-- Opmerkingen en vragen per deel van het plan, met reacties/antwoorden eronder. Alleen geaccepteerde leden van de groep
-- kunnen lezen en plaatsen. Geen directe tabeltoegang: alles via functies. Markeringen van anderen komen hier nooit in.
create table if not exists public.bible_plan_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.bible_plan_groups(id) on delete cascade,
  user_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.bible_plan_group_posts
  add column if not exists day_number int,
  add column if not exists parent_id uuid references public.bible_plan_group_posts(id) on delete cascade,
  add column if not exists kind text not null default 'remark';
alter table public.bible_plan_group_posts drop constraint if exists bible_pgp_kind;
alter table public.bible_plan_group_posts add constraint bible_pgp_kind check (kind in ('remark','question'));
create index if not exists bible_plan_group_posts_group_idx on public.bible_plan_group_posts (group_id, day_number, created_at);
alter table public.bible_plan_group_posts enable row level security;
revoke all on public.bible_plan_group_posts from anon, authenticated;

create or replace function public.onk_pg_is_member(p_group uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.bible_plan_group_members m
                 where m.group_id = p_group and m.user_id = auth.uid() and m.status = 'accepted')
$$;

drop function if exists public.onk_pg_posts(uuid);
create or replace function public.onk_pg_posts(p_group uuid)
returns table(id uuid, user_id uuid, name text, avatar text, body text, created_at timestamptz, is_me boolean,
              day_number int, parent_id uuid, kind text)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.user_id, public.onk_pg_name(p.user_id),
         (select avatar_url from public.bible_forum_profile f where f.user_id = p.user_id),
         p.body, p.created_at, p.user_id = auth.uid(), p.day_number, p.parent_id, p.kind
  from public.bible_plan_group_posts p
  where p.group_id = p_group and public.onk_pg_is_member(p_group)
  order by p.created_at asc
  limit 500
$$;

drop function if exists public.onk_pg_post(uuid, text);
create or replace function public.onk_pg_post(p_group uuid, p_body text, p_day int default null, p_parent uuid default null, p_kind text default 'remark')
returns uuid language plpgsql security definer set search_path to 'public' as $$
declare t text := btrim(coalesce(p_body, '')); nid uuid; d int; k text := case when p_kind = 'question' then 'question' else 'remark' end; mx int;
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  if not public.onk_pg_is_member(p_group) then raise exception 'geen toegang'; end if;
  if char_length(t) < 1 or char_length(t) > 1000 then raise exception 'ongeldige lengte'; end if;
  if (select count(*) from public.bible_plan_group_posts
      where group_id = p_group and user_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'te snel';
  end if;
  if p_parent is not null then
    select day_number into d from public.bible_plan_group_posts where id = p_parent and group_id = p_group and parent_id is null;
    if not found then raise exception 'bericht niet gevonden'; end if;
    k := 'remark';
  else
    select parts into mx from public.bible_plan_groups where id = p_group;
    d := p_day;
    if d is null or d < 1 or d > coalesce(mx, 5000) then raise exception 'ongeldig deel'; end if;
  end if;
  insert into public.bible_plan_group_posts (group_id, user_id, body, day_number, parent_id, kind)
    values (p_group, auth.uid(), t, d, p_parent, k) returning id into nid;
  return nid;
end $$;

create or replace function public.onk_pg_post_delete(p_id uuid) returns void
language sql security definer set search_path to 'public' as $$
  delete from public.bible_plan_group_posts where id = p_id and user_id = auth.uid()
$$;

-- Voor de bel: nieuwe berichten van anderen in mijn groepen.
create or replace function public.onk_pg_feed(p_since timestamptz default (now() - interval '14 days'))
returns table(id uuid, group_id uuid, plan_key text, day_number int, user_id uuid, name text, avatar text, body text,
              kind text, parent_id uuid, created_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.group_id, g.plan_key, p.day_number, p.user_id, public.onk_pg_name(p.user_id),
         (select avatar_url from public.bible_forum_profile f where f.user_id = p.user_id),
         p.body, p.kind, p.parent_id, p.created_at
  from public.bible_plan_group_posts p
  join public.bible_plan_groups g on g.id = p.group_id
  where p.user_id <> auth.uid() and p.created_at >= p_since and public.onk_pg_is_member(p.group_id)
  order by p.created_at desc
  limit 40
$$;

revoke all on function public.onk_pg_is_member(uuid), public.onk_pg_posts(uuid), public.onk_pg_post(uuid, text, int, uuid, text),
  public.onk_pg_post_delete(uuid), public.onk_pg_feed(timestamptz) from public, anon;
grant execute on function public.onk_pg_is_member(uuid), public.onk_pg_posts(uuid), public.onk_pg_post(uuid, text, int, uuid, text),
  public.onk_pg_post_delete(uuid), public.onk_pg_feed(timestamptz) to authenticated;

-- Ronde 2 (2026-12-09), reeds uitgevoerd als migraties samen_lezen_gedeelde_aantekeningen, samen_lezen_discussie_vers en samen_lezen_een_bericht_per_vers:
-- * kolommen ref (bijv. LUK:1:7 of LUK:1:7-9) en label op bible_plan_group_posts; kinds remark, question, note
-- * een bericht per persoon per vers: unieke index (group_id, user_id, ref) waar parent_id leeg is en ref gevuld
-- * onk_pg_my_groups(), onk_pg_share_note(group, ref, label, body, dag, kind), onk_pg_unshare_note(ref), onk_pg_shared_in(ref)
-- * onk_pg_post(group, body, dag, parent, kind, ref, label), onk_pg_posts en onk_pg_feed geven ref en label mee
-- Privacy: alles via security definer functies; alleen geaccepteerde groepsleden lezen en plaatsen (getest in teruggedraaide transactie).

-- Ronde 3 (2026-12-09), uitgevoerd als migraties samen_lezen_verwijderen_eigenaar, samen_lezen_intrekken_per_groep, samen_lezen_kleuren en samen_lezen_kleuren_fix:
-- * onk_pg_post_delete: eigen bericht of de eigenaar van de groep (bible_plan_groups.owner_id) mag elk bericht verwijderen; onk_pg_posts geeft can_del mee
-- * onk_pg_unshare_note(ref, groep)
-- * bible_member_colors (een kleur per persoon, voor iedereen gelijk, ook voor jezelf), onk_pg_palette() (20 kleuren),
--   onk_pg_colors(groep) (geeft per lid een kleur: de eerste vrije uit het palet, bewaard), onk_pg_set_color(kleur) (alleen vrije kleuren)
