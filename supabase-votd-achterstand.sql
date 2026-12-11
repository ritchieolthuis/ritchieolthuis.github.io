-- Vers van de dag: achterstand van de Samenkomst-bot (6 sept t/m 12 okt 2026).
-- Eén post per dag, in kanaal "Vers van de dag" (vers-vd-dag), als De Samenkomst (c5de1da8-...).
-- Tijd: 08:00 Nederlandse tijd op de eigen dag. Afbeelding: Supabase-opslag bible-backgrounds/votd/<datum>.jpg (openbaar, vooraf geüpload). Idempotent: een dag die al bestaat (activity_ref votd:<datum>) wordt overgeslagen.
-- Voer uit in Supabase > SQL Editor > Run. Controleer daarna met de query onderaan.

insert into bible_forum_topics (author, category_id, title, body, activity_ref, is_activity, created_at)
select
  'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid,
  '3ec281a8-543e-4108-8259-6da8100996ea'::uuid,
  v.title,
  v.body,
  'votd:' || v.datum,
  false,
  v.plaatst
from (values
  ('2026-09-06', 'Vers van de dag: 1 Korintiërs 6:19', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-06.jpg"}]}'::jsonb, '2026-09-06 08:00:00+02'::timestamptz),
  ('2026-09-07', 'Vers van de dag: 1 Korintiërs 6:20', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-07.jpg"}]}'::jsonb, '2026-09-07 08:00:00+02'::timestamptz),
  ('2026-09-08', 'Vers van de dag: 1 Korintiërs 10:13', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-08.jpg"}]}'::jsonb, '2026-09-08 08:00:00+02'::timestamptz),
  ('2026-09-09', 'Vers van de dag: 1 Korintiërs 15:57', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-09.jpg"}]}'::jsonb, '2026-09-09 08:00:00+02'::timestamptz),
  ('2026-09-10', 'Vers van de dag: 1 Korintiërs 15:58', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-10.jpg"}]}'::jsonb, '2026-09-10 08:00:00+02'::timestamptz),
  ('2026-09-11', 'Vers van de dag: 1 Korintiërs 16:13', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-11.jpg"}]}'::jsonb, '2026-09-11 08:00:00+02'::timestamptz),
  ('2026-09-12', 'Vers van de dag: 1 Korintiërs 16:14', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-12.jpg"}]}'::jsonb, '2026-09-12 08:00:00+02'::timestamptz),
  ('2026-09-13', 'Vers van de dag: 2 Korintiërs 4:17', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-13.jpg"}]}'::jsonb, '2026-09-13 08:00:00+02'::timestamptz),
  ('2026-09-14', 'Vers van de dag: 2 Korintiërs 5:7', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-14.jpg"}]}'::jsonb, '2026-09-14 08:00:00+02'::timestamptz),
  ('2026-09-15', 'Vers van de dag: 2 Korintiërs 5:17', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-15.jpg"}]}'::jsonb, '2026-09-15 08:00:00+02'::timestamptz),
  ('2026-09-16', 'Vers van de dag: 2 Korintiërs 12:9', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-16.jpg"}]}'::jsonb, '2026-09-16 08:00:00+02'::timestamptz),
  ('2026-09-17', 'Vers van de dag: 2 Korintiërs 12:10', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-17.jpg"}]}'::jsonb, '2026-09-17 08:00:00+02'::timestamptz),
  ('2026-09-18', 'Vers van de dag: 2 Korintiërs 1:3', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-18.jpg"}]}'::jsonb, '2026-09-18 08:00:00+02'::timestamptz),
  ('2026-09-19', 'Vers van de dag: 2 Korintiërs 1:4', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-19.jpg"}]}'::jsonb, '2026-09-19 08:00:00+02'::timestamptz),
  ('2026-09-20', 'Vers van de dag: 2 Korintiërs 4:6', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-20.jpg"}]}'::jsonb, '2026-09-20 08:00:00+02'::timestamptz),
  ('2026-09-21', 'Vers van de dag: 2 Korintiërs 4:7', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-21.jpg"}]}'::jsonb, '2026-09-21 08:00:00+02'::timestamptz),
  ('2026-09-22', 'Vers van de dag: 2 Korintiërs 4:8', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-22.jpg"}]}'::jsonb, '2026-09-22 08:00:00+02'::timestamptz),
  ('2026-09-23', 'Vers van de dag: 2 Korintiërs 9:8', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-23.jpg"}]}'::jsonb, '2026-09-23 08:00:00+02'::timestamptz),
  ('2026-09-24', 'Vers van de dag: Jakobus 1:2', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-24.jpg"}]}'::jsonb, '2026-09-24 08:00:00+02'::timestamptz),
  ('2026-09-25', 'Vers van de dag: Jakobus 1:3', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-25.jpg"}]}'::jsonb, '2026-09-25 08:00:00+02'::timestamptz),
  ('2026-09-26', 'Vers van de dag: Jakobus 1:5', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-26.jpg"}]}'::jsonb, '2026-09-26 08:00:00+02'::timestamptz),
  ('2026-09-27', 'Vers van de dag: Jakobus 1:17', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-27.jpg"}]}'::jsonb, '2026-09-27 08:00:00+02'::timestamptz),
  ('2026-09-28', 'Vers van de dag: Jakobus 4:7', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-28.jpg"}]}'::jsonb, '2026-09-28 08:00:00+02'::timestamptz),
  ('2026-09-29', 'Vers van de dag: Jakobus 4:8', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-29.jpg"}]}'::jsonb, '2026-09-29 08:00:00+02'::timestamptz),
  ('2026-09-30', 'Vers van de dag: Jakobus 4:10', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-09-30.jpg"}]}'::jsonb, '2026-09-30 08:00:00+02'::timestamptz),
  ('2026-10-01', 'Vers van de dag: Jakobus 5:16', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-01.jpg"}]}'::jsonb, '2026-10-01 08:00:00+02'::timestamptz),
  ('2026-10-02', 'Vers van de dag: Jakobus 1:19', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-02.jpg"}]}'::jsonb, '2026-10-02 08:00:00+02'::timestamptz),
  ('2026-10-03', 'Vers van de dag: Jakobus 1:20', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-03.jpg"}]}'::jsonb, '2026-10-03 08:00:00+02'::timestamptz),
  ('2026-10-04', 'Vers van de dag: Jakobus 1:22', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-04.jpg"}]}'::jsonb, '2026-10-04 08:00:00+02'::timestamptz),
  ('2026-10-05', 'Vers van de dag: Jakobus 1:23', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-05.jpg"}]}'::jsonb, '2026-10-05 08:00:00+02'::timestamptz),
  ('2026-10-06', 'Vers van de dag: Jakobus 2:17', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-06.jpg"}]}'::jsonb, '2026-10-06 08:00:00+02'::timestamptz),
  ('2026-10-07', 'Vers van de dag: Jakobus 3:17', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-07.jpg"}]}'::jsonb, '2026-10-07 08:00:00+02'::timestamptz),
  ('2026-10-08', 'Vers van de dag: Jakobus 3:18', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-08.jpg"}]}'::jsonb, '2026-10-08 08:00:00+02'::timestamptz),
  ('2026-10-09', 'Vers van de dag: 2 Timotheüs 1:7', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-09.jpg"}]}'::jsonb, '2026-10-09 08:00:00+02'::timestamptz),
  ('2026-10-10', 'Vers van de dag: 2 Timotheüs 2:15', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-10.jpg"}]}'::jsonb, '2026-10-10 08:00:00+02'::timestamptz),
  ('2026-10-11', 'Vers van de dag: 2 Timotheüs 3:16', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-11.jpg"}]}'::jsonb, '2026-10-11 08:00:00+02'::timestamptz),
  ('2026-10-12', 'Vers van de dag: 2 Timotheüs 3:17', '{"v":1,"nodes":[{"type":"img","url":"https://vodswfyhlwvhhkqewtap.supabase.co/storage/v1/object/public/bible-backgrounds/votd/2026-10-12.jpg"}]}'::jsonb, '2026-10-12 08:00:00+02'::timestamptz)
) as v(datum, title, body, plaatst)
where not exists (
  select 1 from bible_forum_topics t where t.activity_ref = 'votd:' || v.datum
);

-- Controle (alleen lezen): aantal vers-van-de-dag-posts van De Samenkomst per dag
select count(*) as aantal, min(created_at)::date as eerste, max(created_at)::date as laatste
from bible_forum_topics
where activity_ref like 'votd:%';
