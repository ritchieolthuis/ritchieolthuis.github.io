-- Niveau op het forumprofiel klopt niet met de punten (bijvoorbeeld "Level 1" bij 8.313 punten).
-- Oorzaak: de functie bible_forum_resync_level() bestaat, maar hangt aan geen enkele trigger. Het niveau
-- in bible_forum_profile.level werd daardoor nooit bijgewerkt na de eerste keer.
-- Dit script: (1) hangt de functie aan bible_points, (2) zet het niveau van elk nieuw profiel meteen goed,
-- (3) herberekent het niveau van alle bestaande profielen. Opnieuw uitvoerbaar. Verwijdert geen gegevens.
-- STATUS: op 2026-11-09 al uitgevoerd op de live database (controle gaf 0 fout, jouw niveau = 6).

drop trigger if exists bible_points_resync_level on public.bible_points;
create trigger bible_points_resync_level
after insert or update of points, user_id or delete on public.bible_points
for each row execute function public.bible_forum_resync_level();

create or replace function public.bible_forum_profile_set_level()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  new.level := public.bible_level_from_points(
    (select coalesce(sum(p.points), 0)::int from public.bible_points p where p.user_id = new.user_id));
  return new;
end;
$function$;

drop trigger if exists bible_forum_profile_level_on_insert on public.bible_forum_profile;
create trigger bible_forum_profile_level_on_insert
before insert on public.bible_forum_profile
for each row execute function public.bible_forum_profile_set_level();

update public.bible_forum_profile p
set level = public.bible_level_from_points(
  (select coalesce(sum(bp.points), 0)::int from public.bible_points bp where bp.user_id = p.user_id));

-- (4) De drempels in de database (500, 1250, 2250 ...) weken af van de app (1000, 2205, 3625, 5270, 7150, 9275 ...).
-- De app is leidend: dezelfde formule als in bible.js (functie US/Uu). Daarna zijn de niveaus opnieuw berekend.
create or replace function public.bible_points_for_level(n integer)
returns integer
language plpgsql
immutable
as $function$
declare total integer := 0; i integer;
begin
  for i in 1..(n-1) loop
    if i < 30 then
      total := total + 1000 + 200 * (i - 1) + 5 * (i - 1) * (i - 1);
    else
      total := total + 11000 + 1000 * (i - 30);
    end if;
  end loop;
  return total;
end;
$function$;

update public.bible_forum_profile p
set level = public.bible_level_from_points(
  (select coalesce(sum(bp.points), 0)::int from public.bible_points bp where bp.user_id = p.user_id));

-- Controle: moet 0 geven.
select count(*) as nog_fout
from public.bible_forum_profile p
where p.level is distinct from public.bible_level_from_points(
  (select coalesce(sum(bp.points), 0)::int from public.bible_points bp where bp.user_id = p.user_id));
