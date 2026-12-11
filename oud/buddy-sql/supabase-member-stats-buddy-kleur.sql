-- Profiel van andere leden: badges en de willekeurige kleur van de buddy-badges zichtbaar maken.
-- Oorzaak: de app kent de buddy-badges van een lid alleen als de bezoeker ze zelf heeft. De RPC bible_forum_member_stats
-- stuurde de kleur (meta) niet mee. Deze versie geeft meta terug; de app gebruikt die kleur om de badge te tekenen.
-- Opnieuw uitvoerbaar. Verwijdert geen gegevens. Uitvoeren in Supabase > SQL Editor > Run.

drop function if exists public.bible_forum_member_stats(uuid);

create function public.bible_forum_member_stats(target uuid)
returns table(badge_key text, earned_at timestamptz, meta jsonb, points integer, level integer)
language sql stable security definer set search_path to 'public'
as $function$
  select b.badge_key, b.earned_at, b.meta,
         (select coalesce(sum(p.points), 0)::int from public.bible_points p where p.user_id = target) as points,
         public.bible_level_from_points(
           (select coalesce(sum(p.points), 0)::int from public.bible_points p where p.user_id = target)) as level
  from public.bible_badges b
  where b.user_id = target
  union all
  select null::text, null::timestamptz, null::jsonb,
         (select coalesce(sum(p.points), 0)::int from public.bible_points p where p.user_id = target),
         public.bible_level_from_points(
           (select coalesce(sum(p.points), 0)::int from public.bible_points p where p.user_id = target))
  where not exists (select 1 from public.bible_badges where user_id = target);
$function$;

grant execute on function public.bible_forum_member_stats(uuid) to anon, authenticated;
