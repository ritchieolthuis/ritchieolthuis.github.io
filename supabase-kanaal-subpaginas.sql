-- Subpagina's onder een kanaal (2026-11-24). Eén keer uitvoeren in Supabase > SQL Editor > Run (opnieuw uitvoerbaar).
-- Wie: de eigenaar van het kanaal of een admin maakt, hernoemt en verwijdert subpagina's. Iedereen die het kanaal mag zien, ziet ze.
-- Berichten kunnen bij een subpagina horen (bible_forum_topics.subpage_id). Verwijder je een subpagina, dan blijven de berichten staan in het kanaal.

create table if not exists public.bible_channel_subpages (
  id          uuid primary key default gen_random_uuid(),
  channel_id  uuid not null references public.bible_channels(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  sort        integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists bible_channel_subpages_channel_idx on public.bible_channel_subpages (channel_id, sort, created_at);

alter table public.bible_channel_subpages enable row level security;

drop policy if exists onk_subpages_select on public.bible_channel_subpages;
create policy onk_subpages_select on public.bible_channel_subpages
  for select to anon, authenticated using (public.onk_channel_visible(channel_id));

drop policy if exists onk_subpages_insert on public.bible_channel_subpages;
create policy onk_subpages_insert on public.bible_channel_subpages
  for insert to authenticated with check (exists (
    select 1 from public.bible_channels c
     where c.id = bible_channel_subpages.channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));

drop policy if exists onk_subpages_update on public.bible_channel_subpages;
create policy onk_subpages_update on public.bible_channel_subpages
  for update to authenticated
  using (exists (select 1 from public.bible_channels c
     where c.id = bible_channel_subpages.channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())))
  with check (exists (select 1 from public.bible_channels c
     where c.id = bible_channel_subpages.channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));

drop policy if exists onk_subpages_delete on public.bible_channel_subpages;
create policy onk_subpages_delete on public.bible_channel_subpages
  for delete to authenticated using (exists (
    select 1 from public.bible_channels c
     where c.id = bible_channel_subpages.channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));

grant select on public.bible_channel_subpages to anon, authenticated;
grant insert, update, delete on public.bible_channel_subpages to authenticated;

-- Bericht hoort bij een subpagina (leeg = gewoon in het kanaal)
alter table public.bible_forum_topics
  add column if not exists subpage_id uuid references public.bible_channel_subpages(id) on delete set null;
create index if not exists bible_forum_topics_subpage_idx on public.bible_forum_topics (subpage_id);

-- Controle (alleen lezen)
select column_name from information_schema.columns where table_schema='public' and table_name='bible_forum_topics' and column_name='subpage_id';
select policyname, cmd from pg_policies where schemaname='public' and tablename='bible_channel_subpages' order by cmd;
