-- De Samenkomst (bot) kreeg een kopie van Ritchie's notities in zijn eigen bible_settings-rij.
-- Bewijs (2026-11-11): zelfde note-id en map-id in de rij van c5de1da8 (bot) en cb1aed21 (Ritchie).
-- Dit verwijdert alleen de rij van De Samenkomst. Ritchie's rij blijft staan. Opnieuw uitvoeren kan geen kwaad.
delete from public.bible_settings
where key = 'bible-notities'
  and user_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';

-- Controle (read-only): hoort alleen nog de rij van Ritchie te tonen.
select user_id, jsonb_array_length(coalesce(value::jsonb->'notes','[]'::jsonb)) as notes
from public.bible_settings where key = 'bible-notities';
