-- Volgorde van kanalen (besluit 2026-12-05). Veilig opnieuw uit te voeren.
-- Alleen het account De Samenkomst kan de volgorde wijzigen; iedereen ziet die volgorde.
alter table public.bible_channels add column if not exists position integer;

create or replace function public.onk_set_channel_order(ids uuid[]) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is distinct from 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid then
    raise exception 'niet toegestaan' using errcode = '42501';
  end if;
  update public.bible_channels c set position = o.i
    from unnest(ids) with ordinality as o(id, i) where c.id = o.id;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.onk_set_channel_order(uuid[]) from public, anon;
grant execute on function public.onk_set_channel_order(uuid[]) to authenticated;
