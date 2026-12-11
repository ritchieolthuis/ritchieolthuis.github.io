-- Gedeelde notities (delen via link: alleen lezen, of samenwerken).
-- Uitvoeren: Supabase > SQL Editor > plakken > Run. Eén keer. Opnieuw uitvoerbaar.

create table if not exists public.shared_notes (
  id          text primary key,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  title       text not null default '',
  blocks      jsonb not null default '[]'::jsonb,
  role        text not null default 'read' check (role in ('read','edit')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.shared_notes enable row level security;

-- De eigenaar beheert zijn eigen gedeelde notities.
drop policy if exists "eigenaar beheert" on public.shared_notes;
create policy "eigenaar beheert" on public.shared_notes
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Lezen via de link: alleen één notitie op id, nooit een lijst.
create or replace function public.get_shared_note(p_id text)
returns table (id text, title text, blocks jsonb, role text, updated_at timestamptz)
language sql security definer set search_path = public
as $$
  select s.id, s.title, s.blocks, s.role, s.updated_at
  from public.shared_notes s
  where s.id = p_id
$$;

-- Samenwerken: bewerken alleen als de eigenaar 'edit' heeft gekozen en je bent ingelogd.
create or replace function public.update_shared_note(p_id text, p_title text, p_blocks jsonb)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare ok boolean;
begin
  if auth.uid() is null then return false; end if;
  update public.shared_notes
     set title = p_title, blocks = p_blocks, updated_at = now()
   where id = p_id and role = 'edit';
  get diagnostics ok = row_count;
  return ok;
end $$;

revoke all on function public.get_shared_note(text) from public;
grant execute on function public.get_shared_note(text) to anon, authenticated;
revoke all on function public.update_shared_note(text, text, jsonb) from public;
grant execute on function public.update_shared_note(text, text, jsonb) to authenticated;
