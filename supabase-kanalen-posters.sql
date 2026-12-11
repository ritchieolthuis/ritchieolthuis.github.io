-- Kanalen: wie mag posten (besluit 2026-11-20). Idempotent.
-- post_mode 'all'      = iedereen die het kanaal ziet mag posten (standaard bij openbaar)
-- post_mode 'selected' = alleen de eigenaar en de leden in bible_channel_posters (standaard bij privé en vrienden)
-- De eigenaar (en beheerder) mag altijd posten.

alter table public.bible_channels add column if not exists post_mode text not null default 'selected';
alter table public.bible_channels drop constraint if exists bible_channels_post_mode_check;
alter table public.bible_channels add constraint bible_channels_post_mode_check check (post_mode in ('all','selected'));

-- Bestaande kanalen: openbaar = iedereen, de rest = alleen geselecteerd
update public.bible_channels set post_mode = case when visibility = 'public' then 'all' else 'selected' end;

create table if not exists public.bible_channel_posters (
  channel_id uuid not null references public.bible_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);
alter table public.bible_channel_posters enable row level security;

-- Posten-recht: eigenaar/beheerder, of ingelogd + het kanaal zien + (iedereen of op de lijst)
create or replace function public.onk_channel_can_post(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and public.onk_channel_visible(cid)
    and exists (
      select 1 from public.bible_channels c
      where c.id = cid and (
        c.owner_id = auth.uid()
        or public.onk_is_admin()
        or c.post_mode = 'all'
        or exists (select 1 from public.bible_channel_posters p where p.channel_id = c.id and p.user_id = auth.uid())
      )
    )
$$;

-- Rechten op de lijst
drop policy if exists onk_posters_select on public.bible_channel_posters;
create policy onk_posters_select on public.bible_channel_posters for select to anon, authenticated
  using (public.onk_channel_visible(channel_id));

drop policy if exists onk_posters_insert on public.bible_channel_posters;
create policy onk_posters_insert on public.bible_channel_posters for insert to authenticated
  with check (exists (select 1 from public.bible_channels c where c.id = channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));

drop policy if exists onk_posters_delete on public.bible_channel_posters;
create policy onk_posters_delete on public.bible_channel_posters for delete to authenticated
  using (exists (select 1 from public.bible_channels c where c.id = channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));
