-- Ontwerpen delen via een korte link, met rechten.
-- Voer dit uit NADAT supabase-designs.sql is uitgevoerd. Opnieuw uitvoeren is veilig.
--
-- Rechten per ontwerp (share_mode):
--   off           alleen de eigenaar
--   view          iedereen met de link kan bekijken (en er een eigen kopie van maken)
--   edit_members  ingelogde leden kunnen bewerken, anderen alleen bekijken
--   edit_link     iedereen met de link kan bewerken
--
-- De tabel zelf blijft alleen voor de eigenaar leesbaar (RLS). Anderen komen er uitsluitend
-- bij via de twee functies hieronder, en alleen met de korte code uit de link.

alter table public.bible_designs add column if not exists share_id text;
alter table public.bible_designs add column if not exists share_mode text not null default 'off';

alter table public.bible_designs drop constraint if exists bible_designs_share_mode_check;
alter table public.bible_designs
  add constraint bible_designs_share_mode_check check (share_mode in ('off', 'view', 'edit_members', 'edit_link'));

create unique index if not exists bible_designs_share_id_key on public.bible_designs (share_id) where share_id is not null;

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
    or (r.share_mode = 'edit_members' and auth.uid() is not null);

  return jsonb_build_object(
    'data', r.data || jsonb_build_object('id', r.id, 'shareId', r.share_id, 'shareMode', r.share_mode),
    'mode', r.share_mode,
    'can_edit', can_edit,
    'is_owner', own
  );
end;
$$;

-- Een gedeeld ontwerp bijwerken (alleen als de rechten dat toelaten).
create or replace function public.onk_update_shared(p_share text, p_data jsonb)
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

  select * into r from public.bible_designs where share_id = p_share and share_mode <> 'off';
  if not found then
    return false;
  end if;

  can_edit := (auth.uid() is not null and r.user_id = auth.uid())
    or r.share_mode = 'edit_link'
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

revoke all on function public.onk_get_shared(text) from public;
revoke all on function public.onk_update_shared(text, jsonb) from public;
grant execute on function public.onk_get_shared(text) to anon, authenticated;
grant execute on function public.onk_update_shared(text, jsonb) to anon, authenticated;
