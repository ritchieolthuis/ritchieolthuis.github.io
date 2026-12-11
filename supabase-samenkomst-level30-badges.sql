-- Account De Samenkomst: level 30 en alle badges, inclusief maandbadges.
-- Zoekt het account op weergavenaam "De Samenkomst" en stopt als dat niet precies één account is.
-- Level: er worden alleen punten bijgeschreven tot het level-30-punten bereikt is; het level zelf volgt uit de punten (trigger).
-- Opnieuw uitvoerbaar: badges die er al zijn worden overgeslagen, punten worden alleen bijgevuld als er te weinig zijn.
-- Nieuwe badge-sleutels worden daarna automatisch ook aan De Samenkomst gegeven.
-- Uitvoeren in Supabase > SQL Editor > Run. Vereist: supabase-level-sync.sql (bible_points_for_level) is al uitgevoerd.

do $$
declare
  uid uuid;
  aantal int;
  nodig int;
  huidig int;
begin
  select count(*) into aantal from public.bible_forum_profile where display_name = 'De Samenkomst';
  if aantal <> 1 then
    raise exception 'Verwacht precies 1 account met naam De Samenkomst, gevonden: %', aantal;
  end if;
  select user_id into uid from public.bible_forum_profile where display_name = 'De Samenkomst';

  nodig := public.bible_points_for_level(30);
  select coalesce(sum(points),0)::int into huidig from public.bible_points where user_id = uid;
  -- event_key is verplicht (not null). Eén vaste sleutel, zodat opnieuw uitvoeren niets dubbel toevoegt.
  if huidig < nodig and not exists (
    select 1 from public.bible_points where user_id = uid and event_key = 'admin-level-30'
  ) then
    insert into public.bible_points (user_id, event_key, points)
    values (uid, 'admin-level-30', nodig - huidig);
  end if;

  -- Neem alle badge-sleutels die al in gebruik zijn over. Zo blijven ook
  -- maandbadges en later toegevoegde badgefamilies automatisch inbegrepen.
  insert into public.bible_badges (user_id, badge_key, earned_at)
  select uid, b.badge_key, now()
  from (select distinct badge_key from public.bible_badges) as b
  on conflict do nothing;

  -- Spiegel elke toekomstige badge automatisch naar dit organisatieaccount.
  -- De user_id-check voorkomt een triggerlus wanneer de spiegelrij zelf wordt ingevoegd.
  execute $fn$
    create or replace function public.onk_mirror_badge_to_samenkomst()
    returns trigger
    language plpgsql
    security definer
    set search_path = public
    as $body$
    declare
      org_id uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid;
    begin
      if new.user_id is distinct from org_id then
        insert into public.bible_badges (user_id, badge_key, earned_at, action, ref, meta)
        values (org_id, new.badge_key, coalesce(new.earned_at, now()), new.action, new.ref, new.meta)
        on conflict (user_id, badge_key) do nothing;
      end if;
      return new;
    end;
    $body$;
  $fn$;

  execute 'drop trigger if exists onk_mirror_badge_to_samenkomst on public.bible_badges';
  execute 'create trigger onk_mirror_badge_to_samenkomst after insert on public.bible_badges for each row execute function public.onk_mirror_badge_to_samenkomst()';
end
$$;

-- Controle (alleen lezen)
select p.display_name, p.level,
       (select coalesce(sum(points),0) from public.bible_points bp where bp.user_id = p.user_id) as punten,
       (select count(*) from public.bible_badges bb where bb.user_id = p.user_id) as badges
from public.bible_forum_profile p
where p.display_name = 'De Samenkomst';
