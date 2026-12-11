-- Push-meldingen: de server leest abonnementen via een beveiligde functie (geen secret key nodig).
-- Eén keer uitvoeren in Supabase > SQL Editor > Run. Opnieuw uitvoerbaar.

create table if not exists public.bible_push_config (k text primary key, v text not null);
revoke all on public.bible_push_config from anon, authenticated;
insert into public.bible_push_config (k, v) values ('secret', 'fc3514f0dc3576383043ad989da204f58f6442f8d2ab1847')
  on conflict (k) do update set v = excluded.v;

create or replace function public.bible_push_endpoints(uid uuid, sec text)
returns table(endpoint text)
language sql stable security definer set search_path = public as $$
  select s.endpoint from public.bible_push_subscriptions s
  where s.user_id = uid and sec = (select c.v from public.bible_push_config c where c.k = 'secret');
$$;

create or replace function public.bible_push_forget(ep text, sec text)
returns void
language sql security definer set search_path = public as $$
  delete from public.bible_push_subscriptions s
  where s.endpoint = ep and sec = (select c.v from public.bible_push_config c where c.k = 'secret');
$$;

grant execute on function public.bible_push_endpoints(uuid, text) to anon, authenticated;
grant execute on function public.bible_push_forget(text, text) to anon, authenticated;
