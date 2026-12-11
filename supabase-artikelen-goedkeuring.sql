-- Artikelen met goedkeuring. Bouwt voort op supabase-artikelen.sql (eerder uitgevoerd).
--   - Iedereen die is ingelogd kan een artikel indienen (status 'pending').
--   - Alleen een beheerder (bible_is_admin) keurt goed (status 'approved') of bewerkt.
--   - Iedereen (ook niet ingelogd) ziet alleen goedgekeurde artikelen.
--   - De maker mag een eigen concept nog bewerken of intrekken zolang het 'pending' is.
-- Opnieuw uitvoerbaar. Uitvoeren in Supabase > SQL Editor (project vodswfyhlwvhhkqewtap).

alter table public.bible_articles
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'approved'));

alter table public.bible_articles
  add column if not exists approved_at timestamptz;

drop policy if exists "articles: read all" on public.bible_articles;
create policy "articles: read approved or own or admin" on public.bible_articles
  for select to anon, authenticated
  using (status = 'approved' or author = auth.uid() or bible_is_admin());

drop policy if exists "articles: admin insert" on public.bible_articles;
drop policy if exists "articles: insert" on public.bible_articles;
create policy "articles: insert" on public.bible_articles
  for insert to authenticated
  with check (author = auth.uid() and (status = 'pending' or bible_is_admin()));

drop policy if exists "articles: admin update" on public.bible_articles;
drop policy if exists "articles: update" on public.bible_articles;
create policy "articles: update" on public.bible_articles
  for update to authenticated
  using (bible_is_admin() or (author = auth.uid() and status = 'pending'))
  with check (bible_is_admin() or (author = auth.uid() and status = 'pending'));

drop policy if exists "articles: admin delete" on public.bible_articles;
drop policy if exists "articles: delete" on public.bible_articles;
create policy "articles: delete" on public.bible_articles
  for delete to authenticated
  using (bible_is_admin() or (author = auth.uid() and status = 'pending'));

-- Controle (alleen lezen): kolom status moet bestaan.
-- select status, count(*) from public.bible_articles group by status;
