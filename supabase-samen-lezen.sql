-- Samen lezen: leesplan samen doen of in een leesgroep (1 of meer vrienden).
-- Opnieuw uitvoerbaar. Alle schrijfacties gaan via security definer functies.
-- Vriend = wederzijds volgen (bible_is_friend). Nooit e-mail: namen komen uit
-- bible_forum_profile.display_name, anders bible_profiles; een naam met @ wordt "Lid".

create table if not exists public.bible_plan_groups (
  id uuid primary key default gen_random_uuid(),
  plan_key text not null,
  config jsonb,
  title text,
  owner_id uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bible_plan_group_members (
  group_id uuid not null references public.bible_plan_groups(id) on delete cascade,
  user_id uuid not null,
  status text not null default 'invited' check (status in ('invited','accepted','declined')),
  invited_by uuid,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (group_id, user_id)
);
create index if not exists bible_pgm_user on public.bible_plan_group_members(user_id, status);

alter table public.bible_plan_groups enable row level security;
alter table public.bible_plan_group_members enable row level security;

drop policy if exists pg_select on public.bible_plan_groups;
create policy pg_select on public.bible_plan_groups for select using (
  exists (select 1 from public.bible_plan_group_members m where m.group_id = id and m.user_id = auth.uid()));
drop policy if exists pgm_select on public.bible_plan_group_members;
create policy pgm_select on public.bible_plan_group_members for select using (user_id = auth.uid());
-- Geen insert/update/delete-policies: alleen de functies hieronder schrijven.

create or replace function public.onk_pg_name(u uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when n is null or n = '' or position('@' in n) > 0 then 'Lid' else n end
  from (select coalesce(nullif((select display_name from public.bible_forum_profile where user_id = u), ''),
                        nullif((select display_name from public.bible_profiles where user_id = u), ''),
                        (select username from public.bible_profiles where user_id = u)) as n) x
$$;

-- Uitnodigen: maakt de groep als die er nog niet is. Alleen vrienden, alleen als ik zelf het plan heb.
create or replace function public.onk_pg_invite(p_plan_key text, p_users uuid[], p_title text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); gid uuid; cfg jsonb; u uuid; n int := 0;
begin
  if me is null then raise exception 'login'; end if;
  select g.id into gid from public.bible_plan_groups g
    join public.bible_plan_group_members m on m.group_id = g.id and m.user_id = me and m.status = 'accepted'
    where g.plan_key = p_plan_key limit 1;
  if gid is null then
    select config into cfg from public.bible_plans where user_id = me and plan_key = p_plan_key;
    if not found then raise exception 'geen plan'; end if;
    insert into public.bible_plan_groups(plan_key, config, title, owner_id) values (p_plan_key, cfg, p_title, me) returning id into gid;
    insert into public.bible_plan_group_members(group_id, user_id, status, invited_by, responded_at) values (gid, me, 'accepted', me, now());
  end if;
  foreach u in array coalesce(p_users, '{}') loop
    if u = me or not public.bible_is_friend(u) then continue; end if;
    insert into public.bible_plan_group_members(group_id, user_id, status, invited_by)
      values (gid, u, 'invited', me)
      on conflict (group_id, user_id) do update
        set status = 'invited', invited_by = me, created_at = now(), responded_at = null
        where public.bible_plan_group_members.status = 'declined';
    n := n + 1;
  end loop;
  return gid;
end $$;

-- Accepteren of weigeren. Accepteren start het plan voor mij (vandaag), tenzij ik het al heb.
drop function if exists public.onk_pg_respond(uuid, boolean);
create or replace function public.onk_pg_respond(p_group uuid, p_accept boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g record; made boolean := false;
begin
  if me is null then raise exception 'login'; end if;
  select * into g from public.bible_plan_groups where id = p_group;
  if not found then raise exception 'weg'; end if;
  update public.bible_plan_group_members
     set status = case when p_accept then 'accepted' else 'declined' end, responded_at = now()
   where group_id = p_group and user_id = me and status = 'invited';
  if not found then return false; end if;
  if p_accept then
    -- Eigen start op het moment van accepteren (Nederlandse datum); voortgang van anderen telt niet mee.
    insert into public.bible_plans(user_id, plan_key, start_date, config, created_at)
      values (me, g.plan_key, (now() at time zone 'Europe/Amsterdam')::date, g.config, now())
      on conflict (user_id, plan_key) do nothing;
    made := found;
  end if;
  return made;
end $$;

-- Groep verlaten. Is er niemand meer over (of alleen nog uitgenodigden), dan verdwijnt de groep.
create or replace function public.onk_pg_leave(p_group uuid)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  delete from public.bible_plan_group_members where group_id = p_group and user_id = me;
  if not exists (select 1 from public.bible_plan_group_members where group_id = p_group and status = 'accepted') then
    delete from public.bible_plan_groups where id = p_group;
  end if;
end $$;

-- Mijn openstaande uitnodigingen.
create or replace function public.onk_pg_mine()
returns table(group_id uuid, plan_key text, config jsonb, title text, invited_by uuid, inviter_name text,
              inviter_avatar text, members int, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select g.id, g.plan_key, g.config, g.title, m.invited_by, public.onk_pg_name(m.invited_by),
         (select avatar_url from public.bible_forum_profile where user_id = m.invited_by),
         (select count(*)::int from public.bible_plan_group_members x where x.group_id = g.id and x.status = 'accepted'),
         m.created_at
  from public.bible_plan_group_members m join public.bible_plan_groups g on g.id = m.group_id
  where m.user_id = auth.uid() and m.status = 'invited'
  order by m.created_at desc
$$;

-- Wie doet er mee in mijn groep voor dit plan, en hoe ver is iedereen (voltooide delen).
create or replace function public.onk_pg_members(p_plan_key text)
returns table(group_id uuid, user_id uuid, name text, avatar text, status text, is_me boolean, days int[])
language sql stable security definer set search_path = public as $$
  with mine as (
    select g.id from public.bible_plan_groups g
    join public.bible_plan_group_members m on m.group_id = g.id and m.user_id = auth.uid() and m.status = 'accepted'
    where g.plan_key = p_plan_key limit 1)
  select m.group_id, m.user_id, public.onk_pg_name(m.user_id),
         (select avatar_url from public.bible_forum_profile where user_id = m.user_id),
         m.status, m.user_id = auth.uid(),
         case when m.status = 'accepted'
              then coalesce((select array_agg(p.day_number order by p.day_number) from public.bible_plan_progress p
                             where p.user_id = m.user_id and p.plan_key = p_plan_key), '{}')
              else '{}'::int[] end
  from public.bible_plan_group_members m
  where m.group_id in (select id from mine) and m.status in ('accepted','invited')
  order by (m.status = 'accepted') desc, m.created_at
$$;

-- Plannen waarin ik samen lees (voor het label in de lijst).
create or replace function public.onk_pg_overview()
returns table(group_id uuid, plan_key text, members int)
language sql stable security definer set search_path = public as $$
  select g.id, g.plan_key, (select count(*)::int from public.bible_plan_group_members x where x.group_id = g.id and x.status = 'accepted')
  from public.bible_plan_groups g
  join public.bible_plan_group_members m on m.group_id = g.id and m.user_id = auth.uid() and m.status = 'accepted'
$$;

revoke all on function public.onk_pg_invite(text, uuid[], text), public.onk_pg_respond(uuid, boolean), public.onk_pg_leave(uuid),
  public.onk_pg_mine(), public.onk_pg_members(text), public.onk_pg_overview(), public.onk_pg_name(uuid) from public, anon;
grant execute on function public.onk_pg_invite(text, uuid[], text), public.onk_pg_respond(uuid, boolean), public.onk_pg_leave(uuid),
  public.onk_pg_mine(), public.onk_pg_members(text), public.onk_pg_overview(), public.onk_pg_name(uuid) to authenticated;

-- ===== Groepen (kanalen in Gemeenschap), 2026-12-06 =====
-- Uitnodigen kan ook een of meer kanalen waar ik eigenaar of volger van ben: alle volgers plus de eigenaar
-- krijgen de uitnodiging (max 500, nooit het account De Samenkomst). Het kanaal wordt onthouden in
-- join_channels, zodat een bericht met de knop Meedoen daar werkt (onk_pg_join).
alter table public.bible_plan_groups add column if not exists join_channels uuid[] not null default '{}';

drop function if exists public.onk_pg_invite(text, uuid[], text);
drop function if exists public.onk_pg_invite(text, uuid[], text, uuid[]);
create or replace function public.onk_pg_invite(p_plan_key text, p_users uuid[], p_title text default null, p_channels uuid[] default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); gid uuid; cfg jsonb; u uuid; c uuid; allu uuid[] := '{}'; used uuid[] := '{}'; chown uuid;
begin
  if me is null then raise exception 'login'; end if;
  select g.id into gid from public.bible_plan_groups g
    join public.bible_plan_group_members m on m.group_id = g.id and m.user_id = me and m.status = 'accepted'
    where g.plan_key = p_plan_key limit 1;
  if gid is null then
    select config into cfg from public.bible_plans where user_id = me and plan_key = p_plan_key;
    if not found then raise exception 'geen plan'; end if;
    insert into public.bible_plan_groups(plan_key, config, title, owner_id) values (p_plan_key, cfg, p_title, me) returning id into gid;
    insert into public.bible_plan_group_members(group_id, user_id, status, invited_by, responded_at) values (gid, me, 'accepted', me, now());
  end if;
  foreach u in array coalesce(p_users, '{}') loop
    if u <> me and public.bible_is_friend(u) then allu := allu || u; end if;
  end loop;
  foreach c in array coalesce(p_channels, '{}') loop
    select owner_id into chown from public.bible_channels where id = c;
    if not found then continue; end if;
    if not (chown = me or public.onk_is_admin() or exists (select 1 from public.bible_channel_followers(c) f where f.user_id = me)) then continue; end if;
    used := used || c;
    allu := allu || chown || coalesce((select array_agg(f.user_id) from public.bible_channel_followers(c) f), '{}');
  end loop;
  if cardinality(used) > 0 then
    update public.bible_plan_groups set join_channels = (select array_agg(distinct x) from unnest(join_channels || used) x) where id = gid;
  end if;
  for u in select distinct x from unnest(allu) x limit 500 loop
    if u = me then continue; end if;
    insert into public.bible_plan_group_members(group_id, user_id, status, invited_by)
      values (gid, u, 'invited', me)
      on conflict (group_id, user_id) do update
        set status = 'invited', invited_by = me, created_at = now(), responded_at = null
        where public.bible_plan_group_members.status = 'declined';
  end loop;
  return jsonb_build_object('group_id', gid, 'invited', (select count(*) from public.bible_plan_group_members where group_id = gid and status = 'invited'));
end $$;

-- Meedoen vanuit een bericht in een kanaal: alleen als ik dat kanaal mag zien (of al uitgenodigd ben).
create or replace function public.onk_pg_join(p_group uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g record; made boolean := false; vis boolean;
begin
  if me is null then raise exception 'login'; end if;
  select * into g from public.bible_plan_groups where id = p_group;
  if not found then raise exception 'weg'; end if;
  select coalesce(bool_or(public.onk_channel_visible(c)), false) into vis from unnest(g.join_channels) c;
  if not vis and not exists (select 1 from public.bible_plan_group_members where group_id = p_group and user_id = me) then
    raise exception 'geen toegang';
  end if;
  insert into public.bible_plan_group_members(group_id, user_id, status, invited_by, responded_at)
    values (p_group, me, 'accepted', g.owner_id, now())
    on conflict (group_id, user_id) do update set status = 'accepted', responded_at = now();
  insert into public.bible_plans(user_id, plan_key, start_date, config, created_at)
    values (me, g.plan_key, (now() at time zone 'Europe/Amsterdam')::date, g.config, now())
    on conflict (user_id, plan_key) do nothing;
  made := found;
  return jsonb_build_object('made', made, 'plan_key', g.plan_key, 'config', g.config);
end $$;

revoke all on function public.onk_pg_invite(text, uuid[], text, uuid[]), public.onk_pg_join(uuid) from public, anon;
grant execute on function public.onk_pg_invite(text, uuid[], text, uuid[]), public.onk_pg_join(uuid) to authenticated;

-- ===== Toestandsmatrix (voltooid, gestopt, afgerond), 2026-12-06 =====
-- Uitgevoerd als migraties samen_lezen_voltooid en samen_lezen_matrix. Kort:
--  * bible_plan_groups.parts (aantal delen, gezet door de client via onk_pg_parts of onk_pg_invite)
--  * onk_pg_done / onk_pg_active / onk_pg_open / onk_pg_open_many: lid "bezig" = heeft het plan en nog niet voltooid;
--    een groep is "open" zolang minstens een geaccepteerd lid bezig is
--  * trigger onk_pg_plan_delete: een plan stoppen (rij in bible_plans weg) = automatisch uit de groep
--  * onk_pg_invite weigert ('voltooid', 'geen plan') als het eigen plan voltooid of weg is
--  * onk_pg_respond(group, accept, restart) en onk_pg_join(group, restart) weigeren 'afgerond' als niemand meer bezig is
--    en 'al_voltooid' als de ander het plan al voltooid heeft en niet bewust opnieuw begint (restart wist de eigen voortgang)
--  * onk_pg_mine geeft is_open, onk_pg_members geeft is_done
-- De volledige functietekst staat in de migraties van het Supabase-project (volgorde: samen_lezen, _respond_nul, _groepen, _groepen_fix, _voltooid, _matrix).

-- Inbox-bericht bij uitnodigen: zie migratie samen_lezen_inbox (onk_pg_invite voegt per nieuw uitgenodigde een rij toe in bible_forum_messages).
