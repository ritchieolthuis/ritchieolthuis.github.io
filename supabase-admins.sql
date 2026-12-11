-- Admins: Ritchie, Rachel, Jesus Bootcamp en De Samenkomst. Geen badge, alleen het recht.
-- Opnieuw uitvoerbaar. Eerst stap 1 (controle), dan stap 2.
-- Uitvoeren in Supabase > SQL Editor > Run.

-- 1. Controle: welke leden horen bij deze namen? Moet precies 4 rijen geven (naam en gebruikersnaam, geen e-mail).
select user_id, username, display_name, is_admin
  from public.bible_profiles
 where username ilike any (array['ritchie%','rachel%','%jesusbootcamp%','%jesus%bootcamp%','desamenkomst'])
    or display_name ilike any (array['ritchie%','rachel%','%jesus bootcamp%','de samenkomst']);

-- 2. Admin maken. Alleen uitvoeren als stap 1 precies deze vier leden toont; pas anders de lijst aan.
update public.bible_profiles
   set is_admin = true
 where username ilike any (array['ritchie%','rachel%','%jesusbootcamp%','%jesus%bootcamp%','desamenkomst'])
    or display_name ilike any (array['ritchie%','rachel%','%jesus bootcamp%','de samenkomst']);
