-- Berichten in een kanaal bewerken (2026-12-11, user): schrijver, site-eigenaren (bible_is_admin),
-- eigenaar van het kanaal en de door hem aangewezen admins. Verwijderen mocht dit al. Idempotent.
drop policy if exists onk_topics_channel_manager_update on public.bible_forum_topics;
create policy onk_topics_channel_manager_update on public.bible_forum_topics for update to authenticated
  using (channel_id is not null and public.onk_channel_manager(channel_id))
  with check (channel_id is not null and public.onk_channel_manager(channel_id));

drop policy if exists onk_posts_channel_manager_update on public.bible_forum_posts;
create policy onk_posts_channel_manager_update on public.bible_forum_posts for update to authenticated
  using (public.onk_topic_channel(topic_id) is not null and public.onk_channel_manager(public.onk_topic_channel(topic_id)))
  with check (public.onk_topic_channel(topic_id) is not null and public.onk_channel_manager(public.onk_topic_channel(topic_id)));

-- Een beheerder mag de tekst aanpassen, niet de schrijver of de plek van het bericht.
create or replace function public.onk_edit_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or auth.uid() = old.author or public.bible_is_admin() then return new; end if;
  if new.author is distinct from old.author
     or (to_jsonb(new) -> 'channel_id') is distinct from (to_jsonb(old) -> 'channel_id')
     or (to_jsonb(new) -> 'topic_id') is distinct from (to_jsonb(old) -> 'topic_id') then
    raise exception 'only the text of someone else''s post can be changed';
  end if;
  return new;
end $$;
drop trigger if exists onk_topics_edit_guard on public.bible_forum_topics;
create trigger onk_topics_edit_guard before update on public.bible_forum_topics
  for each row execute function public.onk_edit_guard();
drop trigger if exists onk_posts_edit_guard on public.bible_forum_posts;
create trigger onk_posts_edit_guard before update on public.bible_forum_posts
  for each row execute function public.onk_edit_guard();
