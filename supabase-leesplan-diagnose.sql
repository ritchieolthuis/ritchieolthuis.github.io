-- Read-only diagnosis: why a reading plan day does not complete (Handelingen day 7).
-- Run in Supabase > SQL Editor. Replace the user id below. Returns only counts and dates.
-- Nothing is changed.

-- 1. The plan row: reads before start_date or the day of created_at are ignored by the app.
select plan_key, start_date, created_at
from bible_plans
where user_id = '<USER-ID>' and plan_key = 'acts-3w';

-- 2. Finished days
select day_number, completed_at
from bible_plan_progress
where user_id = '<USER-ID>' and plan_key = 'acts-3w'
order by day_number;

-- 3. Reads per chapter (ACT 9, 10, 11)
select split_part(ref, ':', 2) as chapter, action, count(*) as n,
       min(created_at) as first_read, max(created_at) as last_read
from bible_history
where user_id = '<USER-ID>' and action in ('chapter_read', 'verse_read')
  and ref like 'ACT:%'
  and split_part(ref, ':', 2) in ('9', '10', '11')
group by 1, 2
order by 1, 2;

-- 4. Total reads since the plan start (the old app code only saw the first 1000 rows)
select count(*) as rows_since_plan_start
from bible_history
where user_id = '<USER-ID>' and action in ('chapter_read', 'verse_read')
  and created_at >= (select created_at from bible_plans
                     where user_id = '<USER-ID>' and plan_key = 'acts-3w');
