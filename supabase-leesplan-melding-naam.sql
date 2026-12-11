-- Leesplan-meldingen in de gemeenschap: naam en opzet van een EIGEN plan meegeven.
-- Opnieuw uitvoerbaar. Wijzigt geen plannen en verwijdert niets.
-- Supabase > SQL Editor > plakken > Run.

create or replace function public.onk_plan_activity_fill()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  cfg jsonb;
begin
  if new.is_activity and new.activity_kind in ('plan','plan_done') and new.activity_ref like 'custom-%' then
    select config into cfg from public.bible_plans
      where user_id = new.author and plan_key = new.activity_ref;
    if cfg is not null then
      new.body := new.body || jsonb_build_object('plan_config', jsonb_strip_nulls(jsonb_build_object(
        'title', cfg->'title', 'scope', cfg->'scope', 'unit', cfg->'unit', 'pace', cfg->'pace')));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists onk_plan_activity_fill on public.bible_forum_topics;
create trigger onk_plan_activity_fill
  before insert on public.bible_forum_topics
  for each row execute function public.onk_plan_activity_fill();

-- Bestaande meldingen aanvullen.
update public.bible_forum_topics t
set body = t.body || jsonb_build_object('plan_config', jsonb_strip_nulls(jsonb_build_object(
      'title', p.config->'title', 'scope', p.config->'scope', 'unit', p.config->'unit', 'pace', p.config->'pace')))
from public.bible_plans p
where t.is_activity and t.activity_kind in ('plan','plan_done') and t.activity_ref like 'custom-%'
  and p.user_id = t.author and p.plan_key = t.activity_ref and p.config is not null
  and not (t.body ? 'plan_config');
