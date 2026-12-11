-- Populaire zoekopdrachten van alle bezoekers (anoniem).
-- Uitvoeren: Supabase > SQL Editor > plakken > Run. Veilig om opnieuw uit te voeren.
--
-- Privacy:
--  * Er wordt alleen de zoekterm, de taal, een willekeurige apparaat-code en de dag opgeslagen.
--    Geen account, geen e-mail, geen IP. De apparaat-code staat alleen in de browser van het apparaat
--    (localStorage "onk-visitor") en is niet gekoppeld aan een account.
--  * Een term telt per apparaat maximaal 1 keer per dag, en een apparaat telt maximaal 30 termen per dag.
--  * Een term verschijnt pas in "Populaire zoekopdrachten" als minstens 3 verschillende apparaten hem
--    de afgelopen 30 dagen gezocht hebben (aanpassen: getal 3 in onk_popular_searches).
--  * Termen met @, een link, of 6 of meer cijfers achter elkaar worden niet opgeslagen.
--  * Rijen ouder dan 90 dagen worden vanzelf opgeruimd.
--  * De tabel zelf is niet leesbaar of schrijfbaar voor bezoekers (RLS aan, geen policies);
--    alleen de twee functies hieronder.

create table if not exists public.onk_search_log (
  id         bigserial primary key,
  term       text not null,
  lang       text not null check (lang in ('nl', 'en')),
  visitor    text not null,
  day        date not null default current_date,
  created_at timestamptz not null default now(),
  unique (term, lang, visitor, day)
);

alter table public.onk_search_log enable row level security;
revoke all on public.onk_search_log from anon, authenticated;
create index if not exists onk_search_log_lang_day_idx on public.onk_search_log (lang, day);

create or replace function public.onk_log_search(p_term text, p_lang text, p_visitor text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t text;
begin
  t := lower(btrim(regexp_replace(coalesce(p_term, ''), '\s+', ' ', 'g')));
  if p_lang is null or p_lang not in ('nl', 'en') then return; end if;
  if length(t) < 2 or length(t) > 40 then return; end if;
  if t ~ '[@/\\<>=]' or t ~ 'https?:' or t ~ 'www\.' then return; end if;
  if t ~ '[0-9]{6,}' then return; end if;
  if p_visitor is null or length(p_visitor) < 8 or length(p_visitor) > 64 then return; end if;
  if (select count(*) from public.onk_search_log where visitor = p_visitor and day = current_date) >= 30 then
    return;
  end if;
  insert into public.onk_search_log (term, lang, visitor)
  values (t, p_lang, p_visitor)
  on conflict (term, lang, visitor, day) do nothing;
  if random() < 0.01 then
    delete from public.onk_search_log where day < current_date - 90;
  end if;
end;
$$;

drop function if exists public.onk_popular_searches(text, integer, integer);
create function public.onk_popular_searches(p_lang text, p_limit integer default 5, p_days integer default 30)
returns table (q text, n bigint)
language sql
stable
security definer
set search_path = public
as $$
  select l.term as q, count(distinct l.visitor) as n
  from public.onk_search_log l
  where l.lang = p_lang
    and l.day >= current_date - least(greatest(coalesce(p_days, 30), 1), 90)
  group by l.term
  having count(distinct l.visitor) >= 3
  order by count(distinct l.visitor) desc, max(l.created_at) desc
  limit least(greatest(coalesce(p_limit, 5), 1), 10);
$$;

revoke all on function public.onk_log_search(text, text, text) from public;
revoke all on function public.onk_popular_searches(text, integer, integer) from public;
grant execute on function public.onk_log_search(text, text, text) to anon, authenticated;
grant execute on function public.onk_popular_searches(text, integer, integer) to anon, authenticated;

-- Controle (read-only), na het uitvoeren:
--   select proname from pg_proc where proname in ('onk_log_search', 'onk_popular_searches');
--   select count(*) from public.onk_search_log;
