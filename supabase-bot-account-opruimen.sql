-- Ritchie en De Samenkomst moeten twee volledig aparte accounts zijn.
-- Door de oude gedeelde opslag in de browser staan er kopieën van Ritchie's gegevens onder De Samenkomst (bot, c5de1da8-…).
-- Gecontroleerd op 2026-11-11 (alleen lezen), tegen Ritchie (cb1aed21-…):
--   bible_highlights : 171 van de 171 markeringen van De Samenkomst staan ook bij Ritchie (kopie).
--   bible_settings   : 22 van de 29 rijen zijn exact gelijk aan Ritchie's rij (kopie). De andere 7 zijn anders en blijven staan.
--   bible-notities   : zelfde notitie-id en map-id bij allebei (kopie).
-- Niet aangeraakt: bible_history (24 rijen), bible_points (5), bible_plans (1): geen kopieën gevonden.
-- Dit verwijdert alleen rijen van De Samenkomst. Ritchie's rijen blijven staan. Opnieuw uitvoeren kan geen kwaad.

delete from public.bible_highlights
where user_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'
  and exists (
    select 1 from public.bible_highlights r
    where r.user_id = 'cb1aed21-0288-4f83-8dc8-d916408ab8c3'
      and r.highlights @> public.bible_highlights.highlights
  );

delete from public.bible_settings b
where b.user_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'
  and exists (
    select 1 from public.bible_settings r
    where r.user_id = 'cb1aed21-0288-4f83-8dc8-d916408ab8c3'
      and r.key = b.key
      and r.value::text = b.value::text
  );

delete from public.bible_settings
where key = 'bible-notities'
  and user_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';

-- Controle (alleen lezen): De Samenkomst hoort nu geen kopieën meer te hebben.
select 'bible_highlights' t, user_id::text u, count(*) n from public.bible_highlights
  where user_id in ('c5de1da8-aa8e-47ae-b51c-76d44651a9e7','cb1aed21-0288-4f83-8dc8-d916408ab8c3') group by user_id
union all
select 'bible_settings', user_id::text, count(*) from public.bible_settings
  where user_id in ('c5de1da8-aa8e-47ae-b51c-76d44651a9e7','cb1aed21-0288-4f83-8dc8-d916408ab8c3') group by user_id
order by 1, 2;
