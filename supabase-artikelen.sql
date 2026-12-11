-- Artikelen: eigen pagina's (/artikelen/<slug>/), los van het forum.
-- Iedereen mag lezen. Alleen beheerders (bible_profiles.is_admin = true) mogen schrijven.
-- Opnieuw uitvoerbaar. Uitvoeren in Supabase > SQL Editor (project vodswfyhlwvhhkqewtap).

create table if not exists public.bible_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body text not null default '',
  author uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bible_articles enable row level security;

drop policy if exists "articles: read all" on public.bible_articles;
create policy "articles: read all" on public.bible_articles
  for select to anon, authenticated using (true);

drop policy if exists "articles: admin insert" on public.bible_articles;
create policy "articles: admin insert" on public.bible_articles
  for insert to authenticated with check (bible_is_admin());

drop policy if exists "articles: admin update" on public.bible_articles;
create policy "articles: admin update" on public.bible_articles
  for update to authenticated using (bible_is_admin()) with check (bible_is_admin());

drop policy if exists "articles: admin delete" on public.bible_articles;
create policy "articles: admin delete" on public.bible_articles
  for delete to authenticated using (bible_is_admin());

-- Controle (alleen lezen): deze query moet 1 rij geven met de kolommen hierboven.
-- select count(*) from public.bible_articles;
