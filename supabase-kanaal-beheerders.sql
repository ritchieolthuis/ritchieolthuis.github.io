-- Kanaal: beheerders en eigenaar wisselen (2026-11-25). Idempotent.
-- Eigenaar: mag alles, ook beheerders kiezen, eigenaar overdragen en het kanaal verwijderen.
-- Beheerder: mag altijd posten, posts en reacties in het kanaal verwijderen, het kanaal bewerken,
--            subpagina's en posters beheren. Mag NIET: eigenaar wisselen, beheerders kiezen, kanaal verwijderen.
-- Leden en bezoekers: alleen wat de bestaande rechten (post_mode, posters) geven.

create table if not exists public.bible_channel_admins (
  channel_id uuid not null references public.bible_channels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);
alter table public.bible_channel_admins enable row level security;

-- Eigenaar of beheerder van dit kanaal (de site-beheerder onk_is_admin() wordt apart gecontroleerd)
create or replace function public.onk_channel_manager(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from public.bible_channels c
    where c.id = cid and (
      c.owner_id = auth.uid()
      or exists (select 1 from public.bible_channel_admins a where a.channel_id = c.id and a.user_id = auth.uid())
    )
  )
$$;

drop policy if exists onk_chadm_select on public.bible_channel_admins;
create policy onk_chadm_select on public.bible_channel_admins for select to anon, authenticated
  using (public.onk_channel_visible(channel_id));

drop policy if exists onk_chadm_insert on public.bible_channel_admins;
create policy onk_chadm_insert on public.bible_channel_admins for insert to authenticated
  with check (exists (select 1 from public.bible_channels c where c.id = channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));

drop policy if exists onk_chadm_delete on public.bible_channel_admins;
create policy onk_chadm_delete on public.bible_channel_admins for delete to authenticated
  using (exists (select 1 from public.bible_channels c where c.id = channel_id and (c.owner_id = auth.uid() or public.onk_is_admin())));

grant select on public.bible_channel_admins to anon, authenticated;
grant insert, delete on public.bible_channel_admins to authenticated;

-- Kanaal bewerken: eigenaar, beheerder of site-beheerder
drop policy if exists onk_channels_update on public.bible_channels;
create policy onk_channels_update on public.bible_channels for update to authenticated
  using (public.onk_channel_manager(id) or public.onk_is_admin())
  with check (public.onk_channel_manager(id) or public.onk_is_admin() or owner_id = auth.uid());

-- Alleen de eigenaar (of site-beheerder) mag de eigenaar wisselen
create or replace function public.onk_channel_owner_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is distinct from old.owner_id and not (old.owner_id = auth.uid() or public.onk_is_admin()) then
    raise exception 'only the owner can transfer the channel';
  end if;
  return new;
end $$;
drop trigger if exists onk_channel_owner_guard on public.bible_channels;
create trigger onk_channel_owner_guard before update on public.bible_channels
  for each row execute function public.onk_channel_owner_guard();

-- Posten: beheerders altijd
create or replace function public.onk_channel_can_post(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and public.onk_channel_visible(cid)
    and exists (
      select 1 from public.bible_channels c
      where c.id = cid and (
        c.owner_id = auth.uid()
        or public.onk_is_admin()
        or public.onk_channel_manager(c.id)
        or c.post_mode = 'all'
        or exists (select 1 from public.bible_channel_posters p where p.channel_id = c.id and p.user_id = auth.uid())
      )
    )
$$;

-- Posters beheren
drop policy if exists onk_posters_insert on public.bible_channel_posters;
create policy onk_posters_insert on public.bible_channel_posters for insert to authenticated
  with check (public.onk_channel_manager(channel_id) or public.onk_is_admin());
drop policy if exists onk_posters_delete on public.bible_channel_posters;
create policy onk_posters_delete on public.bible_channel_posters for delete to authenticated
  using (public.onk_channel_manager(channel_id) or public.onk_is_admin());

-- Subpagina's beheren
drop policy if exists onk_subpages_insert on public.bible_channel_subpages;
create policy onk_subpages_insert on public.bible_channel_subpages for insert to authenticated
  with check (public.onk_channel_manager(channel_id) or public.onk_is_admin());
drop policy if exists onk_subpages_update on public.bible_channel_subpages;
create policy onk_subpages_update on public.bible_channel_subpages for update to authenticated
  using (public.onk_channel_manager(channel_id) or public.onk_is_admin())
  with check (public.onk_channel_manager(channel_id) or public.onk_is_admin());
drop policy if exists onk_subpages_delete on public.bible_channel_subpages;
create policy onk_subpages_delete on public.bible_channel_subpages for delete to authenticated
  using (public.onk_channel_manager(channel_id) or public.onk_is_admin());

-- Posts en reacties in het kanaal verwijderen: beheerders van dat kanaal (naast de schrijver en de site-beheerder)
drop policy if exists onk_topics_channel_manager_delete on public.bible_forum_topics;
create policy onk_topics_channel_manager_delete on public.bible_forum_topics for delete to authenticated
  using (channel_id is not null and public.onk_channel_manager(channel_id));
drop policy if exists onk_posts_channel_manager_delete on public.bible_forum_posts;
create policy onk_posts_channel_manager_delete on public.bible_forum_posts for delete to authenticated
  using (public.onk_topic_channel(topic_id) is not null and public.onk_channel_manager(public.onk_topic_channel(topic_id)));

-- Controle (alleen lezen)
select tablename, policyname, cmd from pg_policies
 where schemaname='public' and tablename in ('bible_channel_admins') order by 1,3;
