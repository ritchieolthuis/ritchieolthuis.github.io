-- Knop "Ophalen" in Bewerk kanaal (2026-12-11). Functie: ../supabase-functions/kanaal-import.
-- Gratis: Edge Function (500.000 aanroepen per maand), de ronde hieronder doet er 2.880.
create table if not exists public.bible_feed_sources (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.bible_channels(id) on delete cascade,
  link text not null,
  feed_url text not null,
  kind text not null,
  subpage_id uuid references public.bible_channel_subpages(id) on delete set null,
  author_id uuid not null references auth.users(id) on delete cascade,
  seen jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  checked_at timestamptz,
  error text,
  unique (channel_id, link)
);
alter table public.bible_feed_sources enable row level security;  -- geen policies: alleen de functie

create table if not exists public.bible_import_secret (token text primary key);
alter table public.bible_import_secret enable row level security;
insert into public.bible_import_secret (token)
select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
where not exists (select 1 from public.bible_import_secret);

-- Oude berichten die in een keer worden opgehaald geven geen meldingen.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.bible_push_on_topic()'::regprocedure);
  if position('interval ''1 day''' in d) = 0 then
    execute replace(d, 'coalesce(new.is_activity, false) then',
      'coalesce(new.is_activity, false) or new.created_at < now() - interval ''1 day'' then');
  end if;
end $$;

-- Andere links dan YouTube: elke 15 minuten nieuwe berichten (alleen als er bronnen zijn).
create or replace function public.feed_sync_tick(p_key text) returns void
language plpgsql security definer set search_path = public, net as $$
begin
  if not exists (select 1 from public.bible_feed_sources) then return; end if;
  perform net.http_post(
    url := 'https://vodswfyhlwvhhkqewtap.supabase.co/functions/v1/kanaal-import',
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || p_key,
      'x-cron-secret', (select token from public.bible_import_secret limit 1)),
    body := '{"action":"sync"}'::jsonb, timeout_milliseconds := 60000);
end $$;
revoke all on function public.feed_sync_tick(text) from public, anon, authenticated;
-- Ronde elke 15 minuten: cron.schedule('kanaal-feed-sync','3-59/15 * * * *', select public.feed_sync_tick('<publieke anon-sleutel>'))
