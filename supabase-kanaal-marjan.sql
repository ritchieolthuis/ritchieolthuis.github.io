-- Kanaal "Hét gesprek met Marjan" (2026-12-04). Opnieuw uitvoerbaar.
-- De bestaande berichten worden eerst zonder pushmelding klaargezet; de forumsync vult tekst en video.
alter table public.bible_forum_topics disable trigger bible_push_on_topic;
insert into public.bible_channels (id, owner_id, name, description, logo_url, banner_url, visibility, post_mode, socials)
select 'd64e15fe-109d-4af9-b254-96aacbb5166e', 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7', 'Hét gesprek met Marjan', 'Gesprekken met Marjan, van het forum van desamenkomst.nl',
  'https://desamenkomst.nl/forum/uploads/icons/cat-10-1783256495.png', 'https://desamenkomst.nl/forum/uploads/banners/catbanner-10-1785272984.webp', 'public', 'all', s.socials
from (select '[]'::jsonb as socials) s
where not exists (select 1 from public.bible_channels where name = 'Hét gesprek met Marjan');
insert into public.bible_forum_topics (category_id, author, title, body, activity_ref, is_activity, created_at, last_activity_at, channel_id)
select '7fb7b034-389b-464e-af1e-0c2eaba5929c', 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7', v.title, '{"v":1,"nodes":[]}'::jsonb, v.ref, false, v.at, v.at, c.id
from (values
('forum:231','Interview met Siggy & d1ns','2026-10-07T00:20:53+02:00'::timestamptz),
('forum:233','Evangelisatie gesprek','2026-10-01T10:19:27+02:00'::timestamptz),
('forum:217','Tik tok evangelisatie','2026-09-19T18:56:52+02:00'::timestamptz),
('forum:215','Stoute kinderen opofferen','2026-09-18T23:23:47+02:00'::timestamptz),
('forum:213','Tik tok gesprekken','2026-09-17T11:48:40+02:00'::timestamptz),
('forum:185','Pride, iedereen mag zijn, wie die wil zijn','2026-09-03T15:34:35+02:00'::timestamptz),
('forum:166','Maak in ieder geval een keuze!','2026-08-26T14:20:11+02:00'::timestamptz),
('forum:142','Pride, trots waarop?','2026-08-19T16:58:50+02:00'::timestamptz),
('forum:141','Volledige aflevering evangelisatie','2026-08-19T16:57:19+02:00'::timestamptz),
('forum:140','Afgedwaald','2026-08-19T16:56:02+02:00'::timestamptz),
('forum:100','Tja, zal het wel waar zijn dat er een God is ?','2026-07-30T23:42:11+02:00'::timestamptz),
('forum:96','Het gesprek met een lesbische Amerikaanse ex mormoon','2026-07-28T19:07:35+02:00'::timestamptz),
('forum:95','Ongelovig meisje wil Jezus gaan volgen','2026-07-28T14:49:19+02:00'::timestamptz),
('forum:94','Ieder mens is zondig','2026-07-28T14:47:09+02:00'::timestamptz)
) as v(ref, title, at)
cross join (select id from public.bible_channels where name = 'Hét gesprek met Marjan' limit 1) c
where not exists (select 1 from public.bible_forum_topics t where t.activity_ref = v.ref and t.channel_id = c.id);
alter table public.bible_forum_topics enable trigger bible_push_on_topic;
select id, (select count(*) from public.bible_forum_topics t where t.channel_id = c.id) as n from public.bible_channels c where name = 'Hét gesprek met Marjan';
