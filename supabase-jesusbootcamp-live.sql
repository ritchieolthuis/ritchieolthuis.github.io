-- Jesus Bootcamp livestream-aankondiging (YouTube-kanaal @jesusbootcamp).
-- Draait elke 5 minuten de edge function sync-jesus-bootcamp-live (zie memory/edge-functions/).
-- Opnieuw uitvoerbaar: de oude planning wordt eerst verwijderd.
-- NIET uitgevoerd: de gebruiker voert dit zelf uit (Supabase > SQL Editor > Run), na het deployen van de function.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid) from cron.job where jobname = 'sync-jesus-bootcamp-live';

select cron.schedule(
  'sync-jesus-bootcamp-live',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://vodswfyhlwvhhkqewtap.supabase.co/functions/v1/sync-jesus-bootcamp-live',
    headers := '{"content-type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- Controle (read-only): één rij met jobname sync-jesus-bootcamp-live, active = true.
-- select jobname, schedule, active from cron.job where jobname = 'sync-jesus-bootcamp-live';
