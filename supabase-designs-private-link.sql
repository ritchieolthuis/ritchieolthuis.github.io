-- "Alleen ik" geeft ook een link: die werkt alleen voor de maker.
-- Voer dit uit NADAT de eerdere bestanden zijn uitgevoerd. Opnieuw uitvoeren is veilig.
--
-- De maker is: de ingelogde eigenaar, of wie zonder account deelde en de geheime sleutel
-- (owner_token) in zijn eigen browser heeft. Voor iedereen anders geeft een privé-link niets terug.

-- 1. Ophalen: ook voor de maker zonder account, via zijn sleutel.
drop function if exists public.onk_get_shared(text);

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
    'is_owner', own
  );
end;
$$;

-- 2. Aanmaken zonder account mag nu ook met 'off' (alleen ik).
create or replace function public.onk_create_shared(
  p_id uuid, p_share text, p_mode text, p_token text, p_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.bible_designs;
  uid uuid := auth.uid();
begin
  if p_id is null or p_data is null or p_share is null or p_token is null then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  if p_share !~ '^[A-Za-z0-9]{6,16}$' or length(p_token) < 16 or length(p_token) > 64 then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  if p_mode not in ('off', 'view', 'edit_link') and not (p_mode = 'edit_members' and uid is not null) then
    return jsonb_build_object('ok', false, 'error', 'mode');
  end if;
  if octet_length(p_data::text) > 900000 or not (p_data ? 'items') then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  select * into r from public.bible_designs where id = p_id;
  if found then
    if not ((uid is not null and r.user_id = uid) or (r.owner_token is not null and r.owner_token = p_token)) then
      return jsonb_build_object('ok', false, 'error', 'denied');
    end if;
    update public.bible_designs
       set share_id = p_share, share_mode = p_mode,
           data = p_data || jsonb_build_object('id', r.id, 'shareId', p_share, 'shareMode', p_mode),
           title = coalesce(nullif(p_data->>'title', ''), r.title),
           updated_at = now()
     where id = r.id;
  else
    insert into public.bible_designs (id, user_id, title, data, share_id, share_mode, owner_token)
    values (p_id, uid, coalesce(nullif(p_data->>'title', ''), ''),
            p_data || jsonb_build_object('id', p_id, 'shareId', p_share, 'shareMode', p_mode),
            p_share, p_mode, p_token);
  end if;
  return jsonb_build_object('ok', true, 'share_id', p_share);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'error', 'taken');
end;
$$;

revoke all on function public.onk_get_shared(text, text) from public;
revoke all on function public.onk_create_shared(uuid, text, text, text, jsonb) from public;
grant execute on function public.onk_get_shared(text, text) to anon, authenticated;
grant execute on function public.onk_create_shared(uuid, text, text, text, jsonb) to anon, authenticated;
