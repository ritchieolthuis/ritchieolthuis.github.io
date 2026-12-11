-- Buddy van de maand: elke maandwinnaar krijgt zijn eigen badge met de maand erin, en een willekeurige kleur.
-- 1. De toekenning zet de kleur (gold, slate of copper) willekeurig vast in bible_badges.meta, zodat hij niet meer per maand vast ligt.
-- 2. Bestaande buddy-badges zonder kleur krijgen alsnog een willekeurige kleur.
-- Opnieuw uitvoerbaar. Verwijdert geen badges. Uitvoeren in Supabase > SQL Editor > Run.
-- Vereist: supabase-buddy-van-de-maand.sql en supabase-buddies-leaderboard.sql (onk_leaderboard) zijn al uitgevoerd.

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
  if me is null then return; end if;

  this_start := date_trunc('month', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam';
  prev_start := (date_trunc('month', now() at time zone 'Europe/Amsterdam') - interval '1 month') at time zone 'Europe/Amsterdam';
  badge := 'buddy-' || to_char(prev_start at time zone 'Europe/Amsterdam', 'YYYY-MM');

  if exists (select 1 from public.bible_badges b where b.badge_key = badge) then return; end if;

  perform pg_advisory_xact_lock(hashtext(badge));
  if exists (select 1 from public.bible_badges b where b.badge_key = badge) then return; end if;

  select lb.user_id into winner
  from public.onk_leaderboard(prev_start, this_start) lb
  where lb.points > 0
  order by lb.points desc, lb.user_id
  limit 1;

  if winner is null then return; end if;

  insert into public.bible_badges (user_id, badge_key, earned_at, meta)
  values (winner, badge, now(),
          jsonb_build_object('color', (array['gold','slate','copper'])[1 + floor(random() * 3)::int]))
  on conflict do nothing;
end
$$;

revoke all on function public.onk_award_buddy_of_month() from public, anon;
grant execute on function public.onk_award_buddy_of_month() to authenticated;

-- Bestaande buddy-badges zonder kleur: willekeurige kleur erbij.
update public.bible_badges b
set meta = coalesce(b.meta, '{}'::jsonb) || jsonb_build_object('color', (array['gold','slate','copper'])[1 + floor(random() * 3)::int])
where b.badge_key like 'buddy-%'
  and (b.meta is null or not (b.meta ? 'color'));

-- Controle (alleen lezen): elke maand met een buddy-badge, en de kleur.
select badge_key, meta->>'color' as kleur from public.bible_badges where badge_key like 'buddy-%' order by badge_key;
