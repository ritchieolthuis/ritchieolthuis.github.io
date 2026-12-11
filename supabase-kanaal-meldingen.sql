-- Kanaalmeldingen (besluit 2026-12-02, gebruiker: "meldingen van kanalen alleen als je het kanaal volgt;
-- berichten van het account De Samenkomst altijd, ook als je het kanaal niet volgt").
--
-- Regels:
--   1. Een bericht of reactie in een kanaal geeft een melding (soort channel_post) alleen aan
--      mensen die dat kanaal volgen (bible_settings key 'channel-follows', zelfde als de app).
--   2. Een bericht van het account De Samenkomst (c5de1da8-…) geeft altijd een melding aan de
--      volgers van dat account, ook als de ontvanger het kanaal niet volgt.
--   3. Een gewoon lid dat in een kanaal plaatst, geeft geen melding meer aan zijn eigen volgers
--      (vroeger wel, via friend_post). Alleen de kanaalvolgers krijgen het.
--   4. Berichten buiten een kanaal (persoonlijke feed) blijven zoals ze waren.
--
-- Vereist: supabase-push-meldingen.sql en supabase-push-typen.sql eerder uitgevoerd.
-- Opnieuw uitvoerbaar. Eén keer Run in Supabase > SQL Editor.

-- 1. Volgers van een kanaal, uit de voorkeur die de app opslaat (JSON-lijst van kanaal-id's).
--    Werkt voor een jsonb-kolom met een JSON-lijst én met een JSON-lijst die als tekst is opgeslagen.
create or replace function public.bible_channel_followers(cid uuid)
returns table(user_id uuid)
language sql stable security definer set search_path = public as $$
  select s.user_id
  from public.bible_settings s
  where s.key = 'channel-follows'
    and (
      case when jsonb_typeof((s.value::text)::jsonb) = 'string'
        then ((s.value::text)::jsonb #>> '{}')::jsonb
        else (s.value::text)::jsonb
      end
    ) ? cid::text;
$$;

-- 2. Melding aan alle volgers van een kanaal, behalve de schrijver zelf.
create or replace function public.bible_push_channel(cid uuid, actor uuid, title text, body text, link text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  f record;
  kanaal text;
begin
  if cid is null then return; end if;
  select c.name into kanaal from public.bible_channels c where c.id = cid;
  for f in select v.user_id from public.bible_channel_followers(cid) v where v.user_id is distinct from actor loop
    perform public.bible_push_fire(f.user_id, 'channel_post', title, coalesce(body, ''), link);
  end loop;
end
$$;

-- 3. Topic (nieuw bericht). Persoonlijk: zoals voorheen. In een kanaal: alleen kanaalvolgers,
--    en het account De Samenkomst ook altijd naar zijn eigen volgers.
create or replace function public.bible_push_on_topic()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
begin
  if new.author is null or coalesce(new.is_activity, false) then return new; end if;
  if new.channel_id is null then
    perform public.bible_push_friend_post(new.author, new.title, '/tijdlijn/#feed');
  else
    if new.author = org then
      perform public.bible_push_friend_post(new.author, new.title, '/tijdlijn/#feed');
    end if;
    perform public.bible_push_channel(new.channel_id, new.author,
      coalesce(
        (select c.name from public.bible_channels c where c.id = new.channel_id),
        'Kanaal') || ': ' || coalesce(new.title, ''),
      public.bible_push_name(new.author) || ' heeft iets geplaatst',
      '/tijdlijn/#feed');
  end if;
  return new;
end
$$;

-- 4. Reactie (post). Reactie in een kanaal: alleen kanaalvolgers, behalve het account De Samenkomst
--    (altijd naar zijn eigen volgers). Reactie buiten een kanaal: zoals voorheen.
create or replace function public.bible_push_on_post()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  org constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
  cid uuid;
begin
  if new.author is null then return new; end if;
  select t.channel_id into cid from public.bible_forum_topics t where t.id = new.topic_id;
  if cid is null then
    perform public.bible_push_friend_post(new.author, '', '/tijdlijn/#feed');
  else
    if new.author = org then
      perform public.bible_push_friend_post(new.author, '', '/tijdlijn/#feed');
    end if;
    perform public.bible_push_channel(cid, new.author,
      (select c.name from public.bible_channels c where c.id = cid) || ': nieuwe reactie',
      public.bible_push_name(new.author) || ' heeft gereageerd',
      '/tijdlijn/#feed');
  end if;
  return new;
end
$$;

-- De triggers bestaan al (supabase-push-typen.sql); ze gebruiken nu de nieuwe functies hierboven.
drop trigger if exists bible_push_on_topic on public.bible_forum_topics;
create trigger bible_push_on_topic
  after insert on public.bible_forum_topics
  for each row execute function public.bible_push_on_topic();

drop trigger if exists bible_push_on_post on public.bible_forum_posts;
create trigger bible_push_on_post
  after insert on public.bible_forum_posts
  for each row execute function public.bible_push_on_post();
