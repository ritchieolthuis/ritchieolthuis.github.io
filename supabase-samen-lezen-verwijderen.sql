-- Leesgroep: de maker van de groep kan een lid of uitgenodigde verwijderen (2026-12-11).
-- Opnieuw uitvoerbaar. Een verwijderd lid krijgt status 'removed': het eigen plan en de voortgang blijven,
-- maar hij ziet de groep niet meer en kan niet zelf opnieuw meedoen. Alleen de maker kan hem weer uitnodigen.
alter table public.bible_plan_group_members drop constraint if exists bible_plan_group_members_status_check;
alter table public.bible_plan_group_members add constraint bible_plan_group_members_status_check
  check (status in ('invited','accepted','declined','removed'));

create or replace function public.onk_pg_is_owner(p_group uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bible_plan_groups g
    join public.bible_plan_group_members m on m.group_id = g.id and m.user_id = auth.uid() and m.status = 'accepted'
    where g.id = p_group and g.owner_id = auth.uid())
$$;

create or replace function public.onk_pg_remove(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.onk_pg_is_owner(p_group) then raise exception 'geen toegang'; end if;
  if p_user = auth.uid() then raise exception 'jezelf'; end if;
  update public.bible_plan_group_members set status = 'removed', responded_at = now()
   where group_id = p_group and user_id = p_user and status in ('accepted','invited','declined');
end $$;

revoke all on function public.onk_pg_is_owner(uuid), public.onk_pg_remove(uuid, uuid) from public, anon;
grant execute on function public.onk_pg_is_owner(uuid), public.onk_pg_remove(uuid, uuid) to authenticated;

-- Bestaande functies aanpassen zodat 'removed' blijft gelden (alleen de genoemde regel wijzigt).
do $do$
declare d text;
  function_name text;
begin
  -- niet zelf opnieuw meedoen via een kanaalbericht
  d := pg_get_functiondef('public.onk_pg_join(uuid,boolean)'::regprocedure);
  if position('''removed''' in d) = 0 then
    d := replace(d, 'if not public.onk_pg_open(p_group) then',
      'if exists (select 1 from public.bible_plan_group_members where group_id = p_group and user_id = me and status = ''removed'') then raise exception ''verwijderd''; end if;' || chr(10) || '  if not public.onk_pg_open(p_group) then');
    if position('''removed''' in d) = 0 then raise exception 'join niet aangepast'; end if;
    execute d;
  end if;
  -- geen Meedoen-blok op de planpagina
  d := pg_get_functiondef('public.onk_pg_for_plan(text)'::regprocedure);
  if position('''removed''' in d) = 0 then
    d := replace(d, 'coalesce(m.status, '''') <> ''accepted''', 'coalesce(m.status, '''') not in (''accepted'',''removed'')');
    if position('''removed''' in d) = 0 then raise exception 'for_plan niet aangepast'; end if;
    execute d;
  end if;
  -- alleen de maker kan een verwijderd lid weer uitnodigen
  d := pg_get_functiondef('public.onk_pg_invite(text,uuid[],text,uuid[],integer)'::regprocedure);
  if position('''removed''' in d) = 0 then
    d := replace(d, 'where public.bible_plan_group_members.status = ''declined''',
      'where public.bible_plan_group_members.status = ''declined'' or (public.bible_plan_group_members.status = ''removed'' and public.onk_pg_is_owner(gid))');
    if position('''removed''' in d) = 0 then raise exception 'invite niet aangepast'; end if;
    execute d;
  end if;
  -- verlaten wist de verwijderd-status niet
  d := pg_get_functiondef('public.onk_pg_leave(uuid)'::regprocedure);
  if position('''removed''' in d) = 0 then
    d := replace(d, 'where group_id = p_group and user_id = me;', 'where group_id = p_group and user_id = me and status <> ''removed'';');
    if position('''removed''' in d) = 0 then raise exception 'leave niet aangepast'; end if;
    execute d;
  end if;
end $do$;
