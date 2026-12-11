-- Herstel: de badge van vorige maand wordt de nieuwe badge "Lezer van de maand", zonder nieuwe aankondiging.
-- Opnieuw uitvoerbaar. Verwijdert alleen de zojuist automatisch toegekende "lezer-" badge van vorige maand en de aankondiging daarvan.
-- Uitvoeren in Supabase > SQL Editor > Run (na supabase-leesmaand.sql).

-- 1. De automatisch toegekende lezer-badges die nog niet door een buddy-badge zijn vervangen weghalen.
delete from public.bible_badges lz
 where lz.badge_key like 'lezer-%'
   and exists (select 1 from public.bible_badges bd where bd.badge_key = replace(lz.badge_key, 'lezer-', 'buddy-'));

-- 2. Aankondigingen in de feed van die automatische toekenning verwijderen.
delete from public.bible_forum_topics t
 where t.is_activity
   and (t.body->>'kind') = 'badge'
   and (t.body->>'badge_key') like 'lezer-%'
   and exists (select 1 from public.bible_badges bd where bd.badge_key = replace(t.body->>'badge_key', 'lezer-', 'buddy-'));

-- 3. Bestaande buddy-badges (van vorige maanden) omzetten naar lezer-badges, met dezelfde winnaar en datum.
update public.bible_badges set badge_key = replace(badge_key, 'buddy-', 'lezer-') where badge_key like 'buddy-%';

-- 4. De oude aankondigingen in de feed meenemen.
update public.bible_forum_topics
   set body = jsonb_set(body, '{badge_key}', to_jsonb(replace(body->>'badge_key', 'buddy-', 'lezer-')))
 where is_activity and (body->>'kind') = 'badge' and (body->>'badge_key') like 'buddy-%';
