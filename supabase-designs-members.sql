-- Kiezen welke ingelogde leden een gedeeld ontwerp mogen bewerken.
-- Voer dit uit NADAT de twee eerdere bestanden zijn uitgevoerd
-- (supabase-designs.sql, supabase-designs-sharing.sql, supabase-designs-anon-sharing.sql).
-- Opnieuw uitvoeren is veilig.
--
-- edit_users: leeg (null) = alle ingelogde leden mogen bewerken,
--             een lijst    = alleen die leden (een lege lijst = niemand behalve de eigenaar).

alter table public.bible_designs add column if not exists edit_users uuid[];

-- Een ontwerp ophalen via de korte code.
create or replace function public.onk_get_shared(p_share text)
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

  select * into r from public.bible_designs
   where share_id = p_share
     and (share_mode <> 'off' or user_id = auth.uid());
  if not found then
    return null;
  end if;

  own := auth.uid() is not null and r.user_id = auth.uid();
  can_edit := own
    or r.share_mode = 'edit_link'
    or (r.share_mode = 'edit_members' and auth.uid() is not null
        and (r.edit_users is null or auth.uid() = any (r.edit_users)));

  return jsonb_build_object(
    'data', (r.data - 'editUsers') || jsonb_build_object('id', r.id, 'shareId', r.share_id, 'shareMode', r.share_mode),
    'mode', r.share_mode,
    'can_edit', can_edit,
    'is_owner', own
  );
end;
$$;

-- Een gedeeld ontwerp bijwerken (alleen als de rechten dat toelaten).
create or replace function public.onk_update_shared(p_share text, p_data jsonb, p_token text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.bible_designs;
  can_edit boolean;
begin
  if p_share is null or p_data is null then
    return false;
  end if;
  if octet_length(p_data::text) > 900000 then
    raise exception 'design too large';
  end if;

  select * into r from public.bible_designs where share_id = p_share;
  if not found then
    return false;
  end if;

  can_edit := (auth.uid() is not null and r.user_id = auth.uid())
    or (p_token is not null and r.owner_token is not null and r.owner_token = p_token)
    or (r.share_mode = 'edit_link')
    or (r.share_mode = 'edit_members' and auth.uid() is not null
        and (r.edit_users is null or auth.uid() = any (r.edit_users)));
  if not can_edit then
    return false;
  end if;

  -- de ledenlijst en de rechten blijven altijd die van de eigenaar
  update public.bible_designs
     set data = (p_data - 'editUsers') || jsonb_build_object('id', r.id, 'shareId', r.share_id, 'shareMode', r.share_mode)
                || case when r.edit_users is null then '{}'::jsonb
                        else jsonb_build_object('editUsers', to_jsonb(r.edit_users)) end,
         title = coalesce(nullif(p_data->>'title', ''), r.title),
         updated_at = now()
   where id = r.id;
  return true;
end;
$$;

revoke all on function public.onk_get_shared(text) from public;
revoke all on function public.onk_update_shared(text, jsonb, text) from public;
grant execute on function public.onk_get_shared(text) to anon, authenticated;
grant execute on function public.onk_update_shared(text, jsonb, text) to anon, authenticated;
