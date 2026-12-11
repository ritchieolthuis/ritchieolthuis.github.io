-- Delen van activiteit: wat en met wie. Uitgevoerd op 2026-11-18 (opnieuw uitvoerbaar, verwijdert geen bestaande berichten).
-- 1. Instellingen per lid: soorten (gelezen, markeringen, favorieten, leesplannen), publiek (iedereen of alleen vrienden), aantekeningen (standaard UIT, alleen met vrienden).
-- 2. Zichtbaarheid wordt door de database afgedwongen (leesrechten op bible_forum_topics), niet alleen door de pagina.
--    Vrienden = wederzijds volgen. Badges en level blijven altijd zichtbaar. Admins zien geen aantekeningen.
-- 3. Aantekeningen worden alleen gespiegeld naar de feed zolang het lid dat aan heeft, en verdwijnen weer als het uit gaat.

create table if not exists public.onk_share_settings (
  user_id uuid primary key,
  audience text not null default 'everyone' check (audience in ('everyone','friends')),
  share_read boolean not null default true,
  share_highlight boolean not null default true,
  share_favorite boolean not null default true,
  share_plan boolean not null default true,
  share_notes boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.onk_share_settings enable row level security;
drop policy if exists onk_share_own on public.onk_share_settings;
create policy onk_share_own on public.onk_share_settings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.bible_is_friend(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and auth.uid() is not null
    and exists (select 1 from public.bible_forum_member_follows f where f.follower_id = auth.uid() and f.followee_id = a)
    and exists (select 1 from public.bible_forum_member_follows f where f.follower_id = a and f.followee_id = auth.uid())
$$;

create or replace function public.bible_activity_visible(a uuid, k text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when k in ('badge','levelup') then true
    else coalesce((select p.share_activity from public.bible_forum_profile p where p.user_id = a), true)
      and case
        when k = 'note' then
          coalesce((select s.share_notes from public.onk_share_settings s where s.user_id = a), false) and public.bible_is_friend(a)
        else
          coalesce((select case
                      when k in ('chapter_read','verse_read','read') then s.share_read
                      when k = 'highlight' then s.share_highlight
                      when k = 'favorite' then s.share_favorite
                      when k in ('plan','plan_done') then s.share_plan
                      else true end
                    from public.onk_share_settings s where s.user_id = a), true)
          and (coalesce((select s.audience from public.onk_share_settings s where s.user_id = a), 'everyone') = 'everyone'
               or public.bible_is_friend(a))
      end
  end
$$;

drop policy if exists "forum topics: members read" on public.bible_forum_topics;
create policy "forum topics: members read" on public.bible_forum_topics for select to authenticated
  using (
    not is_activity
    or author = auth.uid()
    or (public.bible_is_admin() and activity_kind is distinct from 'note')
    or public.bible_activity_visible(author, activity_kind)
  );

create or replace function public.onk_mirror_note() returns trigger
language plpgsql security definer set search_path = public as $$
declare ok boolean;
begin
  if tg_op = 'DELETE' then
    delete from public.bible_forum_topics where author = old.user_id and is_activity and activity_kind = 'note' and activity_ref = old.ref;
    return old;
  end if;
  select coalesce(s.share_notes, false) into ok from public.onk_share_settings s where s.user_id = new.user_id;
  if not coalesce(ok, false) then return new; end if;
  if not coalesce((select p.share_activity from public.bible_forum_profile p where p.user_id = new.user_id), true) then return new; end if;
  delete from public.bible_forum_topics where author = new.user_id and is_activity and activity_kind = 'note' and activity_ref = new.ref;
  insert into public.bible_forum_topics (author, category_id, title, body, is_activity, activity_kind, activity_ref)
  values (new.user_id, null, coalesce(new.label, ''),
          jsonb_build_object('kind', 'note', 'ref', new.ref, 'label', new.label, 'text', left(coalesce(new.body, ''), 4000)),
          true, 'note', new.ref);
  return new;
end $$;
drop trigger if exists trg_onk_mirror_note on public.bible_notes;
create trigger trg_onk_mirror_note after insert or update or delete on public.bible_notes
  for each row execute function public.onk_mirror_note();

create or replace function public.onk_notes_off() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'DELETE' or not new.share_notes) and old.share_notes then
    delete from public.bible_forum_topics where author = old.user_id and is_activity and activity_kind = 'note';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists trg_onk_notes_off on public.onk_share_settings;
create trigger trg_onk_notes_off after update or delete on public.onk_share_settings
  for each row execute function public.onk_notes_off();
