-- Ontwerpen delen zonder in te loggen.
-- Voer dit uit NADAT supabase-designs.sql en supabase-designs-sharing.sql zijn uitgevoerd.
-- Opnieuw uitvoeren is veilig.
--
-- Wie wel/niet ingelogd hoeft te zijn:
--   view          iedereen met de link kan bekijken     - maken zonder inloggen
--   edit_link     iedereen met de link kan bewerken     - maken zonder inloggen
--   edit_members  alleen ingelogde leden kunnen bewerken - maker moet ingelogd zijn
--
-- Een ontwerp dat zonder account is gemaakt heeft geen eigenaar (user_id is leeg). De maker
-- houdt de controle via een geheime sleutel die alleen in zijn eigen browser staat
-- (owner_token). De tabel blijft voor niemand direct leesbaar behalve de ingelogde eigenaar.

alter table public.bible_designs alter column user_id drop not null;
alter table public.bible_designs add column if not exists owner_token text;

-- Een ontwerp delen: maakt de rij aan, of werkt de eigen rij bij.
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
  if p_mode not in ('view', 'edit_link') and not (p_mode = 'edit_members' and uid is not null) then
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

-- De rechten van een gedeeld ontwerp wijzigen (of delen stoppen met 'off').
create or replace function public.onk_set_share_mode(p_share text, p_mode text, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  n int;
begin
  if p_share is null or p_mode not in ('off', 'view', 'edit_members', 'edit_link') then
    return false;
  end if;
  if p_mode = 'edit_members' and uid is null then
    return false;
  end if;
  update public.bible_designs
     set share_mode = p_mode,
         data = data || jsonb_build_object('shareMode', p_mode),
         updated_at = now()
   where share_id = p_share
     and ((uid is not null and user_id = uid) or (owner_token is not null and owner_token = p_token));
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

-- Bijwerken: nu ook door de anonieme maker zelf (met zijn sleutel).
drop function if exists public.onk_update_shared(text, jsonb);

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
    or (r.share_mode = 'edit_members' and auth.uid() is not null);
  if not can_edit then
    return false;
  end if;

  update public.bible_designs
     set data = p_data || jsonb_build_object('id', r.id, 'shareId', r.share_id, 'shareMode', r.share_mode),
         title = coalesce(nullif(p_data->>'title', ''), r.title),
         updated_at = now()
   where id = r.id;
  return true;
end;
$$;

revoke all on function public.onk_create_shared(uuid, text, text, text, jsonb) from public;
revoke all on function public.onk_set_share_mode(text, text, text) from public;
revoke all on function public.onk_update_shared(text, jsonb, text) from public;
grant execute on function public.onk_create_shared(uuid, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.onk_set_share_mode(text, text, text) to anon, authenticated;
grant execute on function public.onk_update_shared(text, jsonb, text) to anon, authenticated;
