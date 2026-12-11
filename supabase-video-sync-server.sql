-- Nieuwe video's en forumberichten automatisch in de Gemeenschap-kanalen, volledig op de server
-- (pg_cron + pg_net, gratis, geen Mac nodig). Uitgevoerd op 2026-12-11. Opnieuw uitvoerbaar.
--   1. Herstelt yt_sync_tick (live herkennen): '.{0,700}' mag niet in Postgres (maximaal 255),
--      daardoor faalde elke ronde voor alle YouTube-bronnen.
--   2. Gewone uploads via de gratis RSS-feed van YouTube (geen sleutel), elke 10 minuten.
--   3. Forum van De Samenkomst (De Samenkomst, Melvin, Het gesprek met Marjan), elke 10 minuten,
--      via de bestaande functie forum_ingest. Vervangt de Mac als noodzaak (die mag blijven draaien).

do $$
declare d text;
begin
  d := pg_get_functiondef('public.yt_sync_tick()'::regprocedure);
  if position('.{0,700}' in d) > 0 then
    execute replace(d, '.{0,700}', '.{0,255}.{0,255}.{0,190}');
  end if;
end $$;

alter table public.bible_yt_sources add column if not exists yt_channel_id text;
alter table public.bible_yt_sources add column if not exists uploads_since timestamptz;  -- leeg = alleen live
alter table public.bible_yt_sources add column if not exists upload_subpage_id uuid;
alter table public.bible_yt_sources add column if not exists shorts boolean not null default false;

update public.bible_yt_sources set yt_channel_id = 'UCk1XIYQnB7Ejogl8HEPM8dQ',
  uploads_since = coalesce(uploads_since, '2026-11-05'),
  subpage_id = 'dec3e220-fa33-4203-9209-42b006022c6a',        -- Playlist
  upload_subpage_id = 'dec3e220-fa33-4203-9209-42b006022c6a'
where handle = 'theremnant316';
update public.bible_yt_sources set yt_channel_id = 'UCXkdh41EMw8a0Z3Cc_8Rtyg',
  uploads_since = coalesce(uploads_since, '2026-12-07')
where handle = 'jesusbootcamp';

-- Een video wordt maar een keer geplaatst: ook als het bericht later wordt verwijderd.
create table if not exists public.bible_yt_seen (
  video_id text primary key,
  seen_at timestamptz not null default now()
);
alter table public.bible_yt_seen enable row level security;  -- geen policies: alleen de functies

create unique index if not exists bible_forum_topics_sync_uniek
  on public.bible_forum_topics (channel_id, activity_ref)
  where activity_ref ~ '^(forum|yt-stream|jb-stream):';

create or replace function public.yt_feed_fetch() returns void
language plpgsql security definer set search_path = public, net as $$
declare s record; rid bigint;
begin
  for s in select * from public.bible_yt_sources where uploads_since is not null and yt_channel_id is not null loop
    rid := net.http_get(url := 'https://www.youtube.com/feeds/videos.xml?channel_id=' || s.yt_channel_id,
                        timeout_milliseconds := 15000);
    insert into public.bible_jb_sync (kind, req_id, updated_at) values ('feed:' || s.handle, rid, now())
    on conflict (kind) do update set req_id = excluded.req_id, updated_at = now();
  end loop;
end $$;

create or replace function public.yt_feed_read() returns void
language plpgsql security definer set search_path = public, net as $$
declare
  cat_id    constant uuid := '7fb7b034-389b-464e-af1e-0c2eaba5929c';
  author_id constant uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
  s record; e record; xml text;
begin
  for s in select * from public.bible_yt_sources where uploads_since is not null loop
    xml := null;
    select r.content into xml from public.bible_jb_sync j join net._http_response r on r.id = j.req_id
    where j.kind = 'feed:' || s.handle and r.status_code = 200;
    continue when xml is null;
    for e in
      select substring(x from '<yt:videoId>([A-Za-z0-9_-]{11})<') as vid,
             substring(x from '<published>([^<]*)<')::timestamptz as pub,
             strpos(x, '/shorts/') > 0 as short,
             replace(replace(replace(replace(replace(coalesce(substring(x from '<title>([^<]*)<'), ''),
               '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&') as title
      from regexp_split_to_table(xml, '<entry>') with ordinality as t(x, i)
      where i > 1
      order by 2
    loop
      continue when e.vid is null or e.pub is null or e.pub < s.uploads_since or (e.short and not s.shorts);
      continue when exists (select 1 from public.bible_yt_seen where video_id = e.vid);
      -- Al in het kanaal (als stream, live-melding of forumbericht met dezelfde video)? Dan niet nog een keer.
      if not exists (select 1 from public.bible_forum_topics b where b.channel_id = s.channel_id
                     and (strpos(coalesce(b.activity_ref, ''), e.vid) > 0 or strpos(b.body::text, e.vid) > 0)) then
        insert into public.bible_forum_topics
          (category_id, author, title, body, activity_ref, is_activity, channel_id, subpage_id, created_at, last_activity_at)
        values (cat_id, author_id, coalesce(nullif(e.title, ''), 'Video'),
          jsonb_build_object('v', 1, 'nodes', jsonb_build_array(jsonb_build_object('type', 'embed', 'provider', 'youtube', 'id', e.vid))),
          s.prefix || '-stream:' || e.vid, false, s.channel_id,
          case when e.title ilike '%live stream%' then s.subpage_id else s.upload_subpage_id end,
          least(e.pub, now()), least(e.pub, now()));
      end if;
      insert into public.bible_yt_seen (video_id) values (e.vid) on conflict do nothing;
    end loop;
  end loop;
end $$;

create or replace function public.forum_sync_fetch() returns void
language plpgsql security definer set search_path = public, net as $$
declare
  h constant jsonb := jsonb_build_object('accept', 'application/json', 'user-agent',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36');
  rid bigint; k text;
begin
  foreach k in array array['topics', 'categories'] loop
    rid := net.http_get(url := 'https://desamenkomst.nl/forum/api/' || k || '.php', headers := h, timeout_milliseconds := 30000);
    insert into public.bible_jb_sync (kind, req_id, updated_at) values ('forum:' || k, rid, now())
    on conflict (kind) do update set req_id = excluded.req_id, updated_at = now();
  end loop;
end $$;

create or replace function public.forum_sync_read() returns void
language plpgsql security definer set search_path = public, net as $$
declare
  sam    constant uuid := 'e6e71292-5881-4783-b328-7439bfeef275';
  jb     constant uuid := '37ab583d-de01-4a55-8b36-681d2076636a';
  marjan constant uuid := 'd64e15fe-109d-4af9-b254-96aacbb5166e';
  topics jsonb; cats jsonb; marjan_cats text[]; items jsonb; tok text;
begin
  select r.content::jsonb -> 'topics' into topics from public.bible_jb_sync j join net._http_response r on r.id = j.req_id
  where j.kind = 'forum:topics' and r.status_code = 200;
  select r.content::jsonb -> 'categories' into cats from public.bible_jb_sync j join net._http_response r on r.id = j.req_id
  where j.kind = 'forum:categories' and r.status_code = 200;
  if topics is null or cats is null then return; end if;
  -- '10' = forumcategorie Het gesprek met Marjan, plus de subcategorieen.
  select array_agg(c ->> 'id') || array['10'] into marjan_cats from jsonb_array_elements(cats) c where c ->> 'parent_id' = '10';
  marjan_cats := coalesce(marjan_cats, array['10']);

  with t as (select x from jsonb_array_elements(topics) x),
  node as (
    select x ->> 'id' as id, coalesce(x ->> 'title', '') as title, x ->> 'cat' as cat, x ->> 'author_name' as who,
           x ->> 'lastReplyAt' as at,
           jsonb_build_object('type', 'forumhtml', 'html', coalesce(x ->> 'bodyHtml', ''),
             'by', coalesce(x ->> 'lastReplyBy', ''), 'at', coalesce(x ->> 'lastReplyAt', ''))
           || case when coalesce(x ->> 'image', '') <> '' then jsonb_build_object('image', x -> 'image') else '{}'::jsonb end
           || case when coalesce(x -> 'video' ->> 'src', '') <> '' then jsonb_build_object('video', x -> 'video' -> 'src') else '{}'::jsonb end as node
    from t),
  doel as (
    select id, title, at, node, sam as ch from node where who = 'De Samenkomst' and title not ilike '%live stream%'
    union all
    select id, title, at, node, jb from node where who = 'Melvin Jesus Bootcamp' and title not ilike '%live stream%'
    union all
    select id, title, at, node, marjan from node where cat = any (marjan_cats)),
  anders as (  -- alleen nieuwe of gewijzigde berichten
    select * from doel d where not exists (
      select 1 from public.bible_forum_topics b where b.channel_id = d.ch and b.activity_ref = 'forum:' || d.id
        and b.title = d.title and b.body = jsonb_build_object('v', 1, 'nodes', jsonb_build_array(d.node))))
  select jsonb_agg(jsonb_build_object('id', id, 'title', title,
           'ts', (at::timestamp at time zone 'Europe/Amsterdam'),
           'ch', jsonb_build_array(ch), 'nodes', jsonb_build_array(node)))
  into items from anders;

  if items is null then return; end if;
  select token into tok from public.bible_forum_ingest limit 1;
  perform public.forum_ingest(tok, items);
end $$;

revoke all on function public.yt_feed_fetch(), public.yt_feed_read(), public.forum_sync_fetch(), public.forum_sync_read()
  from public, anon, authenticated;

select cron.schedule('yt-feed-fetch',    '6-59/10 * * * *', 'select public.yt_feed_fetch();');
select cron.schedule('yt-feed-read',     '7-59/10 * * * *', 'select public.yt_feed_read();');
select cron.schedule('forum-sync-fetch', '8-59/10 * * * *', 'select public.forum_sync_fetch();');
select cron.schedule('forum-sync-read',  '9-59/10 * * * *', 'select public.forum_sync_read();');
