-- Push-meldingen voor De Bijbel: een melding op je telefoon bij een nieuw privébericht.
-- Eén keer uitvoeren in Supabase > SQL Editor > Run. Opnieuw uitvoerbaar.
--
-- VOOR HET RUNNEN: dezelfde geheime waarde moet ook in Vercel staan als PUSH_SECRET
-- (zie push-sleutels-LOKAAL.json, veld "pushSecret").

create extension if not exists pg_net;

create table if not exists public.bible_push_subscriptions (
  endpoint text primary key,
  user_id uuid not null,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.bible_push_subscriptions enable row level security;

drop policy if exists "eigen abonnement toevoegen" on public.bible_push_subscriptions;
create policy "eigen abonnement toevoegen" on public.bible_push_subscriptions
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "eigen abonnement lezen" on public.bible_push_subscriptions;
create policy "eigen abonnement lezen" on public.bible_push_subscriptions
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "eigen abonnement verwijderen" on public.bible_push_subscriptions;
create policy "eigen abonnement verwijderen" on public.bible_push_subscriptions
  for delete to authenticated using (user_id = auth.uid());

create or replace function public.bible_push_on_message()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.recipient_id is not null then
    perform net.http_post(
      url := 'https://deonlinebijbel.nl/api/push-notify',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', 'fc3514f0dc3576383043ad989da204f58f6442f8d2ab1847'),
      body := jsonb_build_object('recipient_id', new.recipient_id)
    );
  end if;
  return new;
end
$$;

drop trigger if exists bible_push_on_message on public.bible_forum_messages;
create trigger bible_push_on_message
  after insert on public.bible_forum_messages
  for each row execute function public.bible_push_on_message();
