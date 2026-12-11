-- Social links per channel (list of URLs, icon is detected in the app). Safe to run again.
alter table public.bible_channels add column if not exists socials jsonb not null default '[]'::jsonb;
