-- Bijbelreeks: echte leesdagen per gebruiker. De app haalde eerst bible_history op met een limiet; Supabase kapt dat af op 1000 rijen,
-- waardoor oudere dagen ontbraken (dagen dit jaar 34 in plaats van 38). Deze functie geeft per gebruiker alleen de unieke dagen.
-- STATUS: op 2026-11-09 al uitgevoerd op de live database. Opnieuw uitvoerbaar. Verwijdert niets.
create or replace function public.onk_read_days(tz text default 'Europe/Amsterdam')
returns table(dag date)
language sql
stable
security invoker
set search_path to 'public'
as $function$
  select distinct (h.created_at at time zone coalesce(nullif(tz, ''), 'Europe/Amsterdam'))::date as dag
  from public.bible_history h
  where h.user_id = auth.uid() and h.action in ('chapter_read', 'verse_read')
  order by 1 desc;
$function$;
grant execute on function public.onk_read_days(text) to authenticated;
