-- Een uitnodiging verdwijnt niet meer als de uitnodiger zijn plan stopt of opnieuw begint (record van de migratie die al is uitgevoerd).
create or replace function public.onk_pg_on_plan_delete() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  delete from public.bible_plan_group_members m using public.bible_plan_groups g
   where m.group_id = g.id and g.plan_key = old.plan_key and m.user_id = old.user_id
     and not exists (select 1 from public.bible_plan_group_members i where i.group_id = g.id and i.status = 'invited');
  delete from public.bible_plan_groups g where g.plan_key = old.plan_key
    and not exists (select 1 from public.bible_plan_group_members m where m.group_id = g.id and m.status in ('accepted','invited'));
  return old;
end $f$;
