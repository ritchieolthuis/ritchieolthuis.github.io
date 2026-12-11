-- Opruimen en afronden van het delen van ontwerpen.
-- Voer dit uit NADAT de eerdere supabase-designs-*.sql bestanden zijn uitgevoerd.
-- Opnieuw uitvoeren is veilig.

-- 1. Ophalen: de eigenaar krijgt ook de lijst met leden die mogen bewerken terug.
create or replace function public.onk_get_shared(p_share text, p_token text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.bible_designs;
  own boolean;
  can_edit boolean;
begin
  if p_share is null or length(p_share) < 6 or length(p_share) > 16 then
    return null;
  end if;

  select * into r from public.bible_designs where share_id = p_share;
  if not found then
    return null;
  end if;

  own := (auth.uid() is not null and r.user_id = auth.uid())
      or (p_token is not null and r.owner_token is not null and r.owner_token = p_token);

  if r.share_mode = 'off' and not own then
    return null;
  end if;

  can_edit := own
    or r.share_mode = 'edit_link'
    or (r.share_mode = 'edit_members' and auth.uid() is not null
        and (r.edit_users is null or auth.uid() = any (r.edit_users)));

  return jsonb_build_object(
    'data', (r.data - 'editUsers') || jsonb_build_object('id', r.id, 'shareId', r.share_id, 'shareMode', r.share_mode),
    'mode', r.share_mode,
    'can_edit', can_edit,
    'is_owner', own,
    'edit_users', case when own then to_jsonb(r.edit_users) else null end
  );
end;
$$;

-- 2. Een gedeeld ontwerp echt verwijderen (ook als je het zonder account hebt gemaakt).
create or replace function public.onk_delete_shared(p_share text, p_token text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  n int;
begin
  if p_share is null then
    return false;
  end if;
  delete from public.bible_designs
   where share_id = p_share
     and ((uid is not null and user_id = uid)
          or (p_token is not null and owner_token is not null and owner_token = p_token));
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

-- 3. Een ontwerp dat zonder account is gemaakt overnemen zodra je bent ingelogd.
create or replace function public.onk_claim_design(p_id uuid, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  if auth.uid() is null or p_id is null or p_token is null then
    return false;
  end if;
  update public.bible_designs
     set user_id = auth.uid()
   where id = p_id and user_id is null
     and owner_token is not null and owner_token = p_token;
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

revoke all on function public.onk_get_shared(text, text) from public;
revoke all on function public.onk_delete_shared(text, text) from public;
revoke all on function public.onk_claim_design(uuid, text) from public;
grant execute on function public.onk_get_shared(text, text) to anon, authenticated;
grant execute on function public.onk_delete_shared(text, text) to anon, authenticated;
grant execute on function public.onk_claim_design(uuid, text) to authenticated;
