-- Verwijdert de verkeerd toegekende badge "buddy-2026-08".
-- Oorzaak: de oude versie van onk_award_buddy_of_month rekende de vorige maand op UTC (30 sep -> 30 aug).
-- De juiste badge voor september 2026 wordt door de gecorrigeerde functie toegekend bij het volgende laden.
-- Opnieuw uitvoerbaar: draait hij twee keer, dan verwijdert hij niets extra.
-- Uitvoeren in Supabase > SQL Editor > Run.

delete from public.bible_badges
where badge_key = 'buddy-2026-08';
