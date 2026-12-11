-- Push-meldingen per soort, met echte tekst.
-- Soorten: message (nieuw privébericht), encourage (iemand moedigt je aan: like op jouw bericht),
-- badge (Lezer van de maand), friend_post (iemand die je volgt plaatst iets).
-- Markeren (bible_forum_likes op een tekst) geeft bewust GEEN melding.
-- Vereist: supabase-push-meldingen.sql en supabase-push-rpc.sql eerder uitgevoerd.
-- Opnieuw uitvoerbaar. Eén keer Run in Supabase > SQL Editor.
-- Na het draaien: Vercel PUSH_SECRET moet gelijk blijven aan bible_push_config (k = 'secret').

-- 1. Voorkeuren per account. Ontbrekende soort = aan.
create table if not exists public.bible_push_prefs (
  user_id uuid primary key,
  kinds jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.bible_push_prefs enable row level security;

drop policy if exists "eigen push-voorkeur lezen" on public.bible_push_prefs;
create policy "eigen push-voorkeur lezen" on public.bible_push_prefs
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "eigen push-voorkeur toevoegen" on public.bible_push_prefs;
create policy "eigen push-voorkeur toevoegen" on public.bible_push_prefs
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "eigen push-voorkeur bijwerken" on public.bible_push_prefs;
create policy "eigen push-voorkeur bijwerken" on public.bible_push_prefs
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 2. Abonnementen met de sleutels die nodig zijn voor versleutelde melding.
drop function if exists public.bible_push_endpoints(uuid, text);
create or replace function public.bible_push_endpoints(uid uuid, sec text)
returns table(endpoint text, p256dh text, auth text)
language sql stable security definer set search_path = public as $$
  select s.endpoint, s.sub #>> '{keys,p256dh}', s.sub #>> '{keys,auth}'
  from public.bible_push_subscriptions s
  where s.user_id = uid and sec = (select c.v from public.bible_push_config c where c.k = 'secret');
$$;
grant execute on function public.bible_push_endpoints(uuid, text) to anon, authenticated;

-- 3. Naam van de afzender. Nooit een e-mailadres: met "@" wordt het "Iemand".
create or replace function public.bible_push_name(uid uuid)
returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case when p.display_name is not null and p.display_name not like '%@%' and btrim(p.display_name) <> '' then p.display_name
                 when p.username is not null and p.username not like '%@%' and btrim(p.username) <> '' then p.username
                 else null end
     from public.bible_profiles p where p.user_id = uid),
    'Iemand');
$$;

-- 4. Verstuur één melding, als de ontvanger die soort aan heeft staan en een abonnement heeft.
create or replace function public.bible_push_fire(rid uuid, kind text, title text, body text, url text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  secret text;
begin
  if rid is null then return; end if;
  if coalesce((select (p.kinds ->> kind)::boolean from public.bible_push_prefs p where p.user_id = rid), true) = false then
    return;
  end if;
  if not exists (select 1 from public.bible_push_subscriptions s where s.user_id = rid) then return; end if;
  select c.v into secret from public.bible_push_config c where c.k = 'secret';
  perform net.http_post(
    url := 'https://deonlinebijbel.nl/api/push-notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', secret),
    body := jsonb_build_object(
      'recipient_id', rid,
      'kind', kind,
      'title', title,
      'body', left(coalesce(body, ''), 140),
      'url', url)
  );
end
$$;

-- 5. Berichten: zelfde trigger als voorheen (supabase-push-meldingen.sql), nu met echte tekst.
--    [FWD:-berichten zijn interne synchronisatie en krijgen geen melding.
create or replace function public.bible_push_on_message()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  b text := lower(coalesce(new.body, ''));
begin
  -- Systeemberichten (volgen, buddy/vriend-verzoeken, aanmoedigen) krijgen geen melding met hun eigen tekst.
  if b like '%buddy%' or b like '%wil je volgen%' or b like '%volgt je%' or b like '%volg je terug%'
     or b like '%nodigt je uit%' or b like '%moedig je aan%' or b like '%moedigt je aan%' then
    return new;
  end if;
  if new.recipient_id is not null and new.recipient_id <> new.sender_id and coalesce(new.body, '') not like '[FWD:%' then
    perform public.bible_push_fire(new.recipient_id, 'message',
      public.bible_push_name(new.sender_id) || ' stuurt je een bericht',
      new.body, '/gemeenschap/#postvak');
  end if;
  return new;
end
$$;

-- 6. Aanmoedigen: een like (target 'post' of 'topic') op iets van jou. Markeren is geen like.
create or replace function public.bible_push_on_like()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  owner_id uuid;
  txt text;
begin
  if new.target_type = 'post' then
    select p.author into owner_id from public.bible_forum_posts p where p.id::text = new.target_id::text;
    txt := '';  -- body is jsonb: alleen de naam en de link in de melding
  elsif new.target_type = 'topic' then
    select t.author, t.title into owner_id, txt from public.bible_forum_topics t where t.id::text = new.target_id::text;
  end if;
  if owner_id is not null and owner_id <> new.user_id then
    perform public.bible_push_fire(owner_id, 'encourage',
      public.bible_push_name(new.user_id) || ' heeft je aangemoedigd',
      coalesce(txt, ''), '/tijdlijn/#feed');
  end if;
  return new;
end
$$;

drop trigger if exists bible_push_on_like on public.bible_forum_likes;
create trigger bible_push_on_like
  after insert on public.bible_forum_likes
  for each row execute function public.bible_push_on_like();

-- 7. Lezer van de maand: een nieuwe badge lezer-JJJJ-MM.
create or replace function public.bible_push_on_badge()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.badge_key like 'lezer-%' then
    perform public.bible_push_fire(new.user_id, 'badge',
      'Je bent Lezer van de maand',
      'Je las de meeste verzen in de vorige maand.', '/voortgang/#badges');
  end if;
  return new;
end
$$;

drop trigger if exists bible_push_on_badge on public.bible_badges;
create trigger bible_push_on_badge
  after insert on public.bible_badges
  for each row execute function public.bible_push_on_badge();

-- 8. Iemand die je volgt plaatst een nieuw bericht of reageert (topic of reactie).
create or replace function public.bible_push_friend_post(actor uuid, txt text, link text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  f record;
begin
  for f in select m.follower_id from public.bible_forum_member_follows m where m.followee_id = actor and m.follower_id <> actor loop
    perform public.bible_push_fire(f.follower_id, 'friend_post',
      public.bible_push_name(actor) || ' heeft iets geplaatst', coalesce(txt, ''), link);
  end loop;
end
$$;

create or replace function public.bible_push_on_topic()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.author is not null and coalesce(new.is_activity, false) = false then
    perform public.bible_push_friend_post(new.author, new.title, '/tijdlijn/#feed');
  end if;
  return new;
end
$$;

create or replace function public.bible_push_on_post()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- body is jsonb (opmaak): geen ruwe JSON in de melding, alleen de naam en de link.
  if new.author is not null then
    perform public.bible_push_friend_post(new.author, '', '/tijdlijn/#feed');
  end if;
  return new;
end
$$;

drop trigger if exists bible_push_on_topic on public.bible_forum_topics;
create trigger bible_push_on_topic
  after insert on public.bible_forum_topics
  for each row execute function public.bible_push_on_topic();

drop trigger if exists bible_push_on_post on public.bible_forum_posts;
create trigger bible_push_on_post
  after insert on public.bible_forum_posts
  for each row execute function public.bible_push_on_post();
