-- Kanalen (besluit 2026-11-20). Eén keer uitvoeren in Supabase > SQL Editor > Run.
-- Veilig opnieuw uit te voeren (idempotent). Verandert GEEN bestaande policies: de rechten
-- komen als extra RESTRICTIVE policies erbij, dus bestaande berichten blijven zichtbaar.
--
-- Regels:
--   openbaar : iedereen (ook uitgelogd) ziet het kanaal en de berichten; die komen ook in de tijdlijn (met kanaaltag)
--   privé    : alleen ingelogde leden zien het kanaal; berichten alleen in het kanaal zelf
--   vrienden : alleen de maker en wederzijdse vrienden (bible_is_friend); berichten alleen in het kanaal zelf
--   aanmaken : alleen ingelogde leden; wijzigen/verwijderen: eigenaar (en beheerder)
--   posten   : ingelogde leden die het kanaal zien

-- 1. Tabel kanalen
create table if not exists public.bible_channels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 300),
  logo_url text,
  banner_url text,
  visibility text not null default 'public' check (visibility in ('public','private','friends')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bible_channels enable row level security;

-- 2. Berichten krijgen een optioneel kanaal (null = gewone tijdlijn, zoals nu)
alter table public.bible_forum_topics add column if not exists channel_id uuid references public.bible_channels(id) on delete cascade;
create index if not exists bible_forum_topics_channel_idx on public.bible_forum_topics(channel_id);

-- 3. Hulpfuncties (security definer: lezen de kanaaltabel buiten de RLS om, om recursie te voorkomen)
create or replace function public.onk_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin from public.bible_profiles p where p.user_id = auth.uid()), false)
$$;

create or replace function public.onk_channel_visible(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select cid is null or exists (
    select 1 from public.bible_channels c
    where c.id = cid and (
      c.visibility = 'public'
      or (auth.uid() is not null and c.visibility = 'private')
      or (auth.uid() is not null and c.owner_id = auth.uid())
      or (auth.uid() is not null and c.visibility = 'friends' and public.bible_is_friend(c.owner_id))
      or public.onk_is_admin()
    )
  )
$$;

create or replace function public.onk_channel_can_post(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.onk_channel_visible(cid) and exists (select 1 from public.bible_channels c where c.id = cid)
$$;

create or replace function public.onk_topic_channel(tid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select t.channel_id from public.bible_forum_topics t where t.id = tid
$$;

-- 4. Rechten kanalen
drop policy if exists onk_channels_select on public.bible_channels;
create policy onk_channels_select on public.bible_channels for select to anon, authenticated
  using (
    visibility = 'public'
    or (auth.uid() is not null and visibility = 'private')
    or (auth.uid() is not null and owner_id = auth.uid())
    or (auth.uid() is not null and visibility = 'friends' and public.bible_is_friend(owner_id))
    or public.onk_is_admin()
  );

drop policy if exists onk_channels_insert on public.bible_channels;
create policy onk_channels_insert on public.bible_channels for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists onk_channels_update on public.bible_channels;
create policy onk_channels_update on public.bible_channels for update to authenticated
  using (owner_id = auth.uid() or public.onk_is_admin())
  with check (owner_id = auth.uid() or public.onk_is_admin());

drop policy if exists onk_channels_delete on public.bible_channels;
create policy onk_channels_delete on public.bible_channels for delete to authenticated
  using (owner_id = auth.uid() or public.onk_is_admin());

-- 5. Restrictive policies op berichten: berichten in een kanaal zijn alleen zichtbaar als het kanaal dat is
drop policy if exists onk_topics_channel_read on public.bible_forum_topics;
create policy onk_topics_channel_read on public.bible_forum_topics as restrictive for select to anon, authenticated
  using (public.onk_channel_visible(channel_id));

drop policy if exists onk_topics_channel_write on public.bible_forum_topics;
create policy onk_topics_channel_write on public.bible_forum_topics as restrictive for insert to authenticated
  with check (channel_id is null or public.onk_channel_can_post(channel_id));

-- 6. Reacties volgen het bericht
drop policy if exists onk_posts_channel_read on public.bible_forum_posts;
create policy onk_posts_channel_read on public.bible_forum_posts as restrictive for select to anon, authenticated
  using (public.onk_channel_visible(public.onk_topic_channel(topic_id)));

drop policy if exists onk_posts_channel_write on public.bible_forum_posts;
create policy onk_posts_channel_write on public.bible_forum_posts as restrictive for insert to authenticated
  with check (public.onk_channel_visible(public.onk_topic_channel(topic_id)));

-- 7. Afbeeldingen (logo en banner) komen in de bestaande bucket 'forum' onder kanalen/<kanaal-id>/.
--    Het uploaden gebruikt dezelfde rechten als nu voor forum-uploads. Geen nieuwe bucket nodig.

-- 8. Controle (alleen-lezen, na Run)
-- select count(*) from public.bible_channels;                      -- 0 bij start
-- select count(*) from public.bible_forum_topics where channel_id is not null;  -- 0 bij start

-- 9. Eigenaar van kanaal 'Jesus Bootcamp' overzetten van Ritchie naar het account Jesus Bootcamp zelf:
update public.bible_channels
   set owner_id = (
     select user_id
       from public.bible_profiles
      where username ilike 'jesusbootcamp'
         or username ilike '%jesusbootcamp%'
         or display_name ilike 'Jesus Bootcamp'
      order by case when username = 'jesusbootcamp' then 1 else 2 end
      limit 1
   )
 where name ilike 'Jesus Bootcamp';

-- Controle na run:
select c.id, c.name, c.owner_id, p.username, p.display_name
  from public.bible_channels c
  left join public.bible_profiles p on p.user_id = c.owner_id
 where c.name ilike 'Jesus Bootcamp';

