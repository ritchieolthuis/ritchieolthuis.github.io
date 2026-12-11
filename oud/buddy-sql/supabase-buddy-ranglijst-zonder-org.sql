-- Buddy-ranglijst zonder het organisatie-account (De Samenkomst).
-- Vervangt onk_leaderboard(since, until_ts): zelfde berekening als voorheen, alleen het
-- account c5de1da8-aa8e-47ae-b51c-76d44651a9e7 (De Samenkomst) telt niet mee.
-- Opnieuw uitvoerbaar. Verwijdert geen gegevens.
-- Uitvoeren in Supabase > SQL Editor > Run.

create or replace function public.onk_leaderboard(since timestamp with time zone, until_ts timestamp with time zone default null::timestamp with time zone)
returns table(user_id uuid, points integer)
language plpgsql
stable security definer
set search_path to 'public'
as $function$
#variable_conflict use_column
declare
  org_id constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'bible_points' and column_name = 'created_at') then
    return query
      select bp.user_id, sum(bp.points)::integer
      from public.bible_points bp
      where bp.created_at >= since and (until_ts is null or bp.created_at < until_ts)
        and bp.user_id <> org_id
        and coalesce((select fp.share_activity from public.bible_forum_profile fp where fp.user_id = bp.user_id), true)
      group by bp.user_id;
  else
    return query
      select bh.user_id,
             (count(distinct split_part(bh.ref, ':', 1) || ':' || split_part(bh.ref, ':', 2)) * 10
              + count(distinct (bh.created_at at time zone 'Europe/Amsterdam')::date) * 5)::integer
      from public.bible_history bh
      where bh.action in ('chapter_read', 'verse_read') and bh.created_at >= since
        and (until_ts is null or bh.created_at < until_ts)
        and bh.user_id <> org_id
        and coalesce((select fp.share_activity from public.bible_forum_profile fp where fp.user_id = bh.user_id), true)
      group by bh.user_id;
  end if;
end
$function$;
