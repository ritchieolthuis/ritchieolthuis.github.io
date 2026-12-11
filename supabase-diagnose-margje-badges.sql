-- Diagnose (alleen lezen, verandert niets): waarom heeft margje1983 geen buddy-badge?
-- Uitvoeren in Supabase > SQL Editor > Run. Plak de uitkomst terug in het gesprek.

-- 1. Bestaan de functies in de database?
select proname as functie
from pg_proc
where proname in ('onk_award_buddy_of_month', 'onk_member_stats', 'onk_leaderboard')
order by proname;

-- 2. Welke badges heeft margje1983 (alle buddy-badges en andere)?
select p.username, b.badge_key, b.earned_at, b.meta
from public.bible_profiles p
left join public.bible_badges b on b.user_id = p.user_id
where p.username = 'margje1983'
order by b.earned_at desc;

-- 3. Welke buddy-badges bestaan er in totaal, en wie heeft ze?
select b.badge_key, p.username, b.meta->>'color' as kleur
from public.bible_badges b
left join public.bible_profiles p on p.user_id = b.user_id
where b.badge_key like 'buddy-%'
order by b.badge_key;

-- 4. Policies op bible_badges (kan een ander lid de badges van margje1983 lezen?)
select policyname, cmd, qual
from pg_policies
where tablename = 'bible_badges';
