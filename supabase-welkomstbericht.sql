-- Welkomstbericht van De Samenkomst bij de eerste keer inloggen op Bijbel Online (2026-12-05).
-- Opnieuw uitvoerbaar. Nog NIET uitgevoerd: eerst akkoord van de gebruiker.

create table if not exists public.onk_welcomed (
  user_id uuid primary key references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
alter table public.onk_welcomed enable row level security;
revoke all on public.onk_welcomed from anon, authenticated;

-- Wie Bijbel Online al langer dan 3 dagen gebruikt, krijgt niets. Wie nog nooit inlogde, krijgt het bij de eerste keer.
insert into public.onk_welcomed (user_id)
select a.id from auth.users a
left join public.bible_forum_profile f on f.user_id = a.id
where a.last_sign_in_at is not null
  and greatest(a.created_at, coalesce(f.created_at, a.created_at)) <= now() - interval '3 days'
on conflict do nothing;

create or replace function public.onk_welcome_text(p_lang text) returns text language sql immutable as $$
  select case when p_lang = 'en' then
E'Welcome to Bible Online!\n\nGreat that you created an account! A warm welcome to Bible Online, part of De Samenkomst.\n\nThe Dutch platform for Bible reading and Bible study. Discover Bible texts, compare translations and go deeper into biblical themes.\n\nFeel free to look around and discover everything. Enjoy!'
  else
E'Welkom bij Bijbel Online!\n\nWat leuk dat je een account hebt aangemaakt! Van harte welkom bij Bijbel Online, onderdeel van De Samenkomst.\n\nHet Nederlandse platform voor Bijbellezen en Bijbelstudie. Ontdek Bijbelteksten, vergelijk vertalingen en verdiep je in Bijbelse thema''s.\n\nNeem gerust een kijkje en ontdek alle mogelijkheden. Veel plezier!'
  end
$$;

-- De app roept dit aan na inloggen. Elk account krijgt het bericht hoogstens één keer.
create or replace function public.onk_send_welcome(p_lang text default 'nl') returns boolean
language plpgsql security definer set search_path = public as $$
declare
  bot uuid := 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7';
  me uuid := auth.uid();
begin
  if me is null or me = bot then return false; end if;
  insert into onk_welcomed (user_id) values (me) on conflict do nothing;
  if not found then return false; end if;
  insert into bible_forum_messages (sender_id, recipient_id, body) values (bot, me, onk_welcome_text(p_lang));
  return true;
end $$;
revoke all on function public.onk_send_welcome(text) from public, anon;
grant execute on function public.onk_send_welcome(text) to authenticated;

-- Het oude automatische welkomstbericht uit, anders krijgt een nieuw lid er twee.
drop trigger if exists trg_bible_forum_send_welcome on public.bible_profiles;

-- Eenmalige proef: ook naar Ritchie (alleen als hij dit bericht nog niet heeft).
insert into public.bible_forum_messages (sender_id, recipient_id, body)
select 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7', p.user_id, public.onk_welcome_text('nl')
from public.bible_profiles p
where lower(p.username) = 'ritchieolthuis'
  and not exists (select 1 from public.bible_forum_messages m
    where m.sender_id = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7' and m.recipient_id = p.user_id
      and m.body like 'Welkom bij Bijbel Online!%');
