-- Buddy van de maand, zonder het organisatie-account (De Samenkomst).
-- Vervangt onk_award_buddy_of_month(): de winnaar wordt de nummer 1 van de ranglijst
-- zonder het account c5de1da8-aa8e-47ae-b51c-76d44651a9e7 (De Samenkomst).
-- Opnieuw uitvoerbaar. Verwijdert geen gegevens.
-- Vereist: supabase-buddies-leaderboard.sql (functie onk_leaderboard) moet eerst zijn uitgevoerd.
-- Uitvoeren in Supabase > SQL Editor > Run.

create or replace function public.onk_award_buddy_of_month()
returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  this_start timestamptz;
  prev_start timestamptz;
  badge text;
  winner uuid;
  org_id constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
begin
  if me is null then return; end if;

  this_start := date_trunc('month', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam';
  prev_start := (date_trunc('month', now() at time zone 'Europe/Amsterdam') - interval '1 month') at time zone 'Europe/Amsterdam';
  badge := 'buddy-' || to_char(prev_start at time zone 'Europe/Amsterdam', 'YYYY-MM');

  if exists (select 1 from public.bible_badges b where b.badge_key = badge) then return; end if;

  perform pg_advisory_xact_lock(hashtext(badge));
  if exists (select 1 from public.bible_badges b where b.badge_key = badge) then return; end if;

  -- Het organisatie-account doet niet mee, ook niet als het bovenaan staat.
  select lb.user_id into winner
  from public.onk_leaderboard(prev_start, this_start) lb
  where lb.points > 0
    and lb.user_id <> org_id
  order by lb.points desc, lb.user_id
  limit 1;

  if winner is null then return; end if;

  insert into public.bible_badges (user_id, badge_key, earned_at)
  values (winner, badge, now())
  on conflict do nothing;
end
$$;

revoke all on function public.onk_award_buddy_of_month() from public, anon;
grant execute on function public.onk_award_buddy_of_month() to authenticated;
