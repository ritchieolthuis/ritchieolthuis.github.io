-- Zet eigenaar van het kanaal 'Jesus Bootcamp' op het account 'jesusbootcamp' i.p.v. Ritchie.
-- Eén keer uitvoeren in Supabase > SQL Editor > Run (opnieuw uitvoerbaar / idempotent).

-- 1. Controle: toon het kanaal en de eigenaar vóór de wijziging
select c.id, c.name, c.owner_id, p.username, p.display_name
  from public.bible_channels c
  left join public.bible_profiles p on p.user_id = c.owner_id
 where lower(c.name) = 'jesus bootcamp';

-- 2. Update de eigenaar naar het Jesus Bootcamp account
update public.bible_channels
   set owner_id = (
     select user_id from public.bible_profiles
      where username ilike '%jesusbootcamp%'
         or display_name ilike '%jesus bootcamp%'
      limit 1
   )
 where lower(name) = 'jesus bootcamp';

-- 3. Controle na de wijziging: moet nu tonen eigenaar = jesusbootcamp
select c.id, c.name, c.owner_id, p.username, p.display_name
  from public.bible_channels c
  left join public.bible_profiles p on p.user_id = c.owner_id
 where lower(c.name) = 'jesus bootcamp';
