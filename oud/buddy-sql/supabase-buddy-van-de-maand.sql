-- Buddy van de maand: de nummer 1 van de ranglijst van de vorige maand krijgt de badge "buddy-JJJJ-MM".
-- Eén winnaar per maand. Veilig om vaak aan te roepen: is de maand al toegekend, dan gebeurt er niets.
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
begin
  -- Alleen ingelogde bezoekers triggeren de toekenning; zonder login gebeurt er niets.
  if me is null then return; end if;

  -- Maandgrenzen in Nederlandse tijd.
  -- Rekenen op lokale tijd: anders schuift "min 1 maand" op UTC (30 sep -> 30 aug).
  this_start := date_trunc('month', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam';
  prev_start := (date_trunc('month', now() at time zone 'Europe/Amsterdam') - interval '1 month') at time zone 'Europe/Amsterdam';
  badge := 'buddy-' || to_char(prev_start at time zone 'Europe/Amsterdam', 'YYYY-MM');

  if exists (select 1 from public.bible_badges b where b.badge_key = badge) then return; end if;

  -- Eén toekenning per maand, ook als twee bezoekers tegelijk laden.
  perform pg_advisory_xact_lock(hashtext(badge));
  if exists (select 1 from public.bible_badges b where b.badge_key = badge) then return; end if;

  -- Zelfde regels als de ranglijst: leden die activiteit niet delen doen niet mee.
  -- Gelijke punten: de oudste user_id wint, zodat de uitkomst altijd hetzelfde is.
  select lb.user_id into winner
  from public.onk_leaderboard(prev_start, this_start) lb
  where lb.points > 0
  order by lb.points desc, lb.user_id
  limit 1;

  -- Niemand met punten in de vorige maand: geen badge.
  if winner is null then return; end if;

  insert into public.bible_badges (user_id, badge_key, earned_at)
  values (winner, badge, now())
  on conflict do nothing;
end
$$;

revoke all on function public.onk_award_buddy_of_month() from public, anon;
grant execute on function public.onk_award_buddy_of_month() to authenticated;
