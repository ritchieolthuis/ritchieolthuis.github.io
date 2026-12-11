-- Meldingen in de taal van de ontvanger, met de naam als korte titel (2026-12-04). Opnieuw uitvoerbaar.
alter table public.bible_push_subscriptions add column if not exists lang text;

create or replace function public.bible_push_lang(uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when coalesce(
    (select s.lang from public.bible_push_subscriptions s where s.user_id = uid and s.lang is not null order by s.created_at desc limit 1),
    (select trim(both '"' from s.value::text) from public.bible_settings s where s.user_id = uid and s.key = 'bible-locale::phone' limit 1),
    (select trim(both '"' from s.value::text) from public.bible_settings s where s.user_id = uid and s.key = 'bible-locale' limit 1),
    'nl') = 'en' then 'en' else 'nl' end;
$$;

create or replace function public.bible_push_say(rid uuid, kind text, title_nl text, body_nl text, title_en text, body_en text, url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.bible_push_lang(rid) = 'en' then
    perform public.bible_push_fire(rid, kind, case when title_en = 'Iemand' then 'Someone' else title_en end, body_en, url);
  else
    perform public.bible_push_fire(rid, kind, title_nl, body_nl, url);
  end if;
end $$;

create or replace function public.bible_push_channel_say(cid uuid, actor uuid, title text, body_nl text, body_en text, link text)
returns void language plpgsql security definer set search_path = public as $$
declare f record;
begin
  if cid is null then return; end if;
  for f in select v.user_id from public.bible_channel_followers(cid) v where v.user_id is distinct from actor loop
    perform public.bible_push_say(f.user_id, 'channel_post', title, body_nl, title, body_en, link);
  end loop;
end $$;

revoke execute on function public.bible_push_lang(uuid) from public, anon, authenticated;
revoke execute on function public.bible_push_say(uuid,text,text,text,text,text,text) from public, anon, authenticated;
revoke execute on function public.bible_push_channel_say(uuid,uuid,text,text,text,text) from public, anon, authenticated;

create or replace function public.bible_push_on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  b text := lower(coalesce(new.body, ''));
  n text;
begin
  -- Systeemberichten (volgen, buddy/vriend-verzoeken, aanmoedigen) krijgen geen melding met hun eigen tekst.
  if b like '%buddy%' or b like '%wil je volgen%' or b like '%volgt je%' or b like '%volg je terug%'
     or b like '%nodigt je uit%' or b like '%moedig je aan%' or b like '%moedigt je aan%' then
    return new;
  end if;
  if new.recipient_id is not null and new.recipient_id <> new.sender_id and coalesce(new.body, '') not like '[FWD:%' then
    n := public.bible_push_name(new.sender_id);
    perform public.bible_push_say(new.recipient_id, 'message', n, new.body, n, new.body, '/gemeenschap/#postvak');
  end if;
  return new;
end $$;

create or replace function public.bible_push_on_like() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner_id uuid; txt text; n text;
begin
  if new.target_type = 'post' then
    select p.author into owner_id from public.bible_forum_posts p where p.id::text = new.target_id::text;
    txt := '';
  elsif new.target_type = 'topic' then
    select t.author, t.title into owner_id, txt from public.bible_forum_topics t where t.id::text = new.target_id::text;
  end if;
  if owner_id is not null and owner_id <> new.user_id then
    n := public.bible_push_name(new.user_id);
    perform public.bible_push_say(owner_id, 'encourage',
      n, 'Moedigt je aan' || coalesce(': ' || nullif(txt, ''), ''),
      n, 'Encouraged you' || coalesce(': ' || nullif(txt, ''), ''), '/tijdlijn/#feed');
  end if;
  return new;
end $$;

create or replace function public.bible_push_on_badge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.badge_key like 'lezer-%' then
    perform public.bible_push_say(new.user_id, 'badge',
      'Lezer van de maand', 'Je las de meeste verzen in de vorige maand.',
      'Reader of the month', 'You read the most verses last month.', '/voortgang/#badges');
  end if;
  return new;
end $$;

create or replace function public.bible_push_friend_post(actor uuid, txt text, link text) returns void
language plpgsql security definer set search_path = public as $$
declare f record; n text := public.bible_push_name(actor);
begin
  for f in select m.follower_id from public.bible_forum_member_follows m where m.followee_id = actor and m.follower_id <> actor loop
    perform public.bible_push_say(f.follower_id, 'friend_post',
      n, coalesce('Nieuw bericht: ' || nullif(txt, ''), 'Heeft iets geplaatst'),
      n, coalesce('New post: ' || nullif(txt, ''), 'Posted something'), link);
  end loop;
end $$;

create or replace function public.bible_push_on_topic() returns trigger
language plpgsql security definer set search_path = public as $$
declare org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
begin
  if new.author is null or coalesce(new.is_activity, false) then return new; end if;
  if new.channel_id is null then
    perform public.bible_push_friend_post(new.author, new.title, '/tijdlijn/#feed');
  else
    if new.author = org then
      perform public.bible_push_friend_post(new.author, new.title, '/tijdlijn/#feed');
    end if;
    perform public.bible_push_channel_say(new.channel_id, new.author,
      coalesce((select c.name from public.bible_channels c where c.id = new.channel_id), 'De Bijbel Online'),
      coalesce('Nieuw bericht: ' || nullif(new.title, ''), 'Nieuw bericht'),
      coalesce('New post: ' || nullif(new.title, ''), 'New post'),
      '/tijdlijn/#feed');
  end if;
  return new;
end $$;

create or replace function public.bible_push_on_post() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
  cid uuid;
  n text;
begin
  if new.author is null then return new; end if;
  select t.channel_id into cid from public.bible_forum_topics t where t.id = new.topic_id;
  if cid is null then
    perform public.bible_push_friend_post(new.author, '', '/tijdlijn/#feed');
  else
    if new.author = org then
      perform public.bible_push_friend_post(new.author, '', '/tijdlijn/#feed');
    end if;
    n := public.bible_push_name(new.author);
    perform public.bible_push_channel_say(cid, new.author,
      coalesce((select c.name from public.bible_channels c where c.id = cid), 'De Bijbel Online'),
      n || ' heeft gereageerd',
      case when n = 'Iemand' then 'Someone' else n end || ' replied',
      '/tijdlijn/#feed');
  end if;
  return new;
end $$;

-- Nodig om de taal van een bestaand abonnement bij te werken (alleen het eigen abonnement).
drop policy if exists "eigen abonnement bijwerken" on public.bible_push_subscriptions;
create policy "eigen abonnement bijwerken" on public.bible_push_subscriptions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
