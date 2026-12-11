-- One-off repair for one user whose Handelingen plan (acts-3w) hangs on day 7.
-- She read Handelingen 9 and 10, but the old app code never stored that.
-- Run in Supabase > SQL Editor. Replace <USER-ID> (both places it appears is the same id).
-- Safe to run twice: nothing is inserted if it already exists.

-- 1. Store the two chapters as read (today), so they also count for badges and history.
insert into bible_history (user_id, action, ref, label, meta)
select '<USER-ID>', 'chapter_read', v.ref, v.label, '{"version":"sv"}'::jsonb
from (values ('ACT:9', 'Handelingen 9'), ('ACT:10', 'Handelingen 10')) as v(ref, label)
where not exists (
  select 1 from bible_history h
  where h.user_id = '<USER-ID>' and h.action = 'chapter_read' and h.ref = v.ref
    and h.created_at >= (select created_at from bible_plans
                         where user_id = '<USER-ID>' and plan_key = 'acts-3w')
);

-- 2. Mark day 7 (Handelingen 9-10) as done.
insert into bible_plan_progress (user_id, plan_key, day_number)
values ('<USER-ID>', 'acts-3w', 7)
on conflict (user_id, plan_key, day_number) do nothing;

-- 3. Check (read-only)
select day_number, completed_at from bible_plan_progress
where user_id = '<USER-ID>' and plan_key = 'acts-3w' order by day_number;
