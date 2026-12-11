-- Eigen bijbelvers-ontwerpen bewaren in het account.
-- Eenmalig uitvoeren in de Supabase SQL-editor van het project dat de Bijbel-app gebruikt.
-- Zonder deze tabel werkt de ontwerp-studio nog steeds: ontwerpen worden dan op het apparaat bewaard.

create table if not exists public.bible_designs (
  id          uuid primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null default '',
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists bible_designs_user_idx on public.bible_designs (user_id, updated_at desc);

alter table public.bible_designs enable row level security;

drop policy if exists "bible_designs_select_own" on public.bible_designs;
drop policy if exists "bible_designs_insert_own" on public.bible_designs;
drop policy if exists "bible_designs_update_own" on public.bible_designs;
drop policy if exists "bible_designs_delete_own" on public.bible_designs;

create policy "bible_designs_select_own" on public.bible_designs for select using (auth.uid() = user_id);
create policy "bible_designs_insert_own" on public.bible_designs for insert with check (auth.uid() = user_id);
create policy "bible_designs_update_own" on public.bible_designs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "bible_designs_delete_own" on public.bible_designs for delete using (auth.uid() = user_id);
