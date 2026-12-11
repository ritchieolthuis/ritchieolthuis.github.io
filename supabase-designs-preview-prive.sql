-- Voorbeeld (afbeelding) van een deellink ook bij "Alleen ik".
-- Alleen de voorbeeldafbeelding wordt openbaar opvraagbaar via de link (de ontwerpdata blijft
-- achter onk_get_shared, die bij 'off' niets teruggeeft). Veilig om meerdere keren uit te voeren.
-- Uitvoeren: Supabase > SQL Editor > plakken > Run.

create or replace function public.onk_get_preview(p_share text)
returns text
language sql
security definer
stable
set search_path = public
as $$
  select data->>'preview'
  from public.bible_designs
  where share_id = p_share
    and length(p_share) between 6 and 16
  limit 1;
$$;

revoke all on function public.onk_get_preview(text) from public;
grant execute on function public.onk_get_preview(text) to anon, authenticated;
