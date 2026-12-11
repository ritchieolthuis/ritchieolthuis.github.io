-- Geplande berichten: schrijf nu, plaats later (kanalen en Berichten). Opnieuw uitvoerbaar.
create table if not exists public.bible_forum_scheduled (
  id uuid primary key default gen_random_uuid(),
  author uuid not null,
  created_by uuid not null default auth.uid(),
  category_id uuid,
  channel_id uuid,
  subpage_id uuid,
  title text not null default '',
  body jsonb not null default '{}'::jsonb,
  publish_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists bible_forum_scheduled_due on public.bible_forum_scheduled (publish_at);
alter table public.bible_forum_scheduled enable row level security;

drop policy if exists "sched: own select" on public.bible_forum_scheduled;
create policy "sched: own select" on public.bible_forum_scheduled for select to authenticated
  using (created_by = auth.uid());
drop policy if exists "sched: own insert" on public.bible_forum_scheduled;
create policy "sched: own insert" on public.bible_forum_scheduled for insert to authenticated
  with check (created_by = auth.uid()
    and (author = auth.uid() or (bible_is_admin() and author = 'c5de1da8-aa8e-47ae-b51c-76d44651a9e7'::uuid))
    and (channel_id is null or onk_channel_can_post(channel_id)));
drop policy if exists "sched: own update" on public.bible_forum_scheduled;
create policy "sched: own update" on public.bible_forum_scheduled for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "sched: own delete" on public.bible_forum_scheduled;
create policy "sched: own delete" on public.bible_forum_scheduled for delete to authenticated
  using (created_by = auth.uid());
revoke all on public.bible_forum_scheduled from anon;

create or replace function public.onk_publish_scheduled() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select * from public.bible_forum_scheduled where publish_at <= now() order by publish_at limit 50 for update skip locked loop
    begin
      insert into public.bible_forum_topics(author, category_id, channel_id, subpage_id, title, body)
      values (r.author, r.category_id, r.channel_id, r.subpage_id, r.title, r.body);
      delete from public.bible_forum_scheduled where id = r.id;
      n := n + 1;
    exception when others then
      -- kanaal weg of iets anders stuk: bericht niet eindeloos opnieuw proberen
      delete from public.bible_forum_scheduled where id = r.id;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.onk_publish_scheduled() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'onk-publish-scheduled';
select cron.schedule('onk-publish-scheduled', '* * * * *', $$select public.onk_publish_scheduled()$$);
