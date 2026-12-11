-- Leesreeks (bliksemschicht) diagnose. ALLEEN LEZEN: wijzigt niets. Geen e-mailadressen, alleen verkorte gebruikers-id's.
-- Vraag: waarom krijgt een tweede gebruiker (Rachel) geen leesdagen, terwijl het bij Ritchie wel werkt?
-- De app-code is voor iedereen gelijk (zie bible.js: onk-bijbelreeks + de leescode met qi('chapter_read',...)).
-- Draai blok 1 t/m 4 in de Supabase SQL-editor en stuur de uitkomst terug.

-- 1. Wie heeft de laatste 30 dagen leesregels (en hoeveel unieke dagen)? Rachel ontbreekt of staat op 0 = er wordt niets opgeslagen.
select left(h.user_id::text, 8) as gebruiker,
       count(*) filter (where h.action in ('chapter_read','verse_read')) as leesregels,
       count(distinct (h.created_at at time zone 'Europe/Amsterdam')::date) filter (where h.action in ('chapter_read','verse_read')) as leesdagen,
       count(*) as alle_regels,
       max(h.created_at) as laatste_regel
from public.bible_history h
where h.created_at > now() - interval '30 days'
group by 1 order by leesdagen desc;

-- 2. Rechten op bible_history: verwacht policy "own rows" (alle acties, auth.uid() = user_id) en row level security aan.
select tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname='public' and tablename='bible_history';
select relname, relrowsecurity from pg_class where relname='bible_history';

-- 3. Triggers of constraints op bible_history die inserts van sommige gebruikers kunnen blokkeren.
select tgname, pg_get_triggerdef(oid) from pg_trigger where tgrelid='public.bible_history'::regclass and not tgisinternal;
select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid='public.bible_history'::regclass;

-- 4. De functie die de app aanroept en wie hem mag uitvoeren (verwacht: security invoker, execute voor authenticated).
select p.proname, p.prosecdef as security_definer, pg_get_function_arguments(p.oid) as args,
       has_function_privilege('authenticated','public.onk_read_days(text)','execute') as authenticated_mag_uitvoeren
from pg_proc p where p.proname='onk_read_days' and p.pronamespace='public'::regnamespace;
