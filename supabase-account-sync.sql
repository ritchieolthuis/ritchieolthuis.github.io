-- Account sync for De Bijbel: favorites, highlights, notes, history, settings, plans, badges.
-- Run once in the Supabase SQL Editor for project vodswfyhlwvhhkqewtap.
-- Safe to run again: it only adds what is missing. It does not delete rows and does not
-- replace existing policies.
-- If a unique index fails with "could not create unique index", there are duplicate rows.
-- Send me the error and I will write a cleanup for those rows. Nothing is deleted here.

-- 1. Tables (created only when missing)

create table if not exists public.bible_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  ref text not null,
  label text,
  created_at timestamptz not null default now()
);

create table if not exists public.bible_highlights (
  user_id uuid primary key references auth.users(id) on delete cascade,
  highlights jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.bible_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ref text not null,
  label text,
  body text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bible_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  ref text,
  label text,
  meta jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.bible_settings (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table if not exists public.bible_plan_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_key text not null,
  day_number int not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, plan_key, day_number)
);

create table if not exists public.bible_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_key text not null,
  config jsonb,
  start_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.bible_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_key text not null,
  action text,
  ref text,
  meta jsonb,
  earned_at timestamptz not null default now()
);

-- 2. Columns the app expects, added only when missing

alter table public.bible_favorites add column if not exists label text;
alter table public.bible_notes add column if not exists label text;
alter table public.bible_notes add column if not exists body text;
alter table public.bible_notes add column if not exists updated_at timestamptz not null default now();
alter table public.bible_history add column if not exists label text;
alter table public.bible_history add column if not exists meta jsonb;
alter table public.bible_history add column if not exists ref text;
alter table public.bible_plans add column if not exists config jsonb;
alter table public.bible_plans add column if not exists start_date date;
alter table public.bible_badges add column if not exists action text;
alter table public.bible_badges add column if not exists ref text;
alter table public.bible_badges add column if not exists meta jsonb;

-- 3. Unique keys the app uses for upsert (onConflict). Created only when missing.

create unique index if not exists bible_favorites_user_kind_ref_key on public.bible_favorites (user_id, kind, ref);
create unique index if not exists bible_highlights_user_key on public.bible_highlights (user_id);
create unique index if not exists bible_notes_user_ref_key on public.bible_notes (user_id, ref);
create unique index if not exists bible_settings_user_key_key on public.bible_settings (user_id, key);
create unique index if not exists bible_plan_progress_user_plan_day_key on public.bible_plan_progress (user_id, plan_key, day_number);
create unique index if not exists bible_plans_user_plan_key on public.bible_plans (user_id, plan_key);
create unique index if not exists bible_badges_user_badge_key on public.bible_badges (user_id, badge_key);

-- 4. Row level security: each person sees and writes only their own rows

alter table public.bible_favorites enable row level security;
alter table public.bible_highlights enable row level security;
alter table public.bible_notes enable row level security;
alter table public.bible_history enable row level security;
alter table public.bible_settings enable row level security;
alter table public.bible_plan_progress enable row level security;
alter table public.bible_plans enable row level security;
alter table public.bible_badges enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'bible_favorites', 'bible_highlights', 'bible_notes', 'bible_history',
    'bible_settings', 'bible_plan_progress', 'bible_plans', 'bible_badges'
  ]
  loop
    if not exists (
      select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'own rows'
    ) then
      execute format(
        'create policy "own rows" on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
        t
      );
    end if;
  end loop;
end $$;

-- 5. Check (read-only): run these after the script. They show counts only.

select 'bible_favorites' as tabel, count(*) as rijen from public.bible_favorites
union all select 'bible_highlights', count(*) from public.bible_highlights
union all select 'bible_notes', count(*) from public.bible_notes
union all select 'bible_history', count(*) from public.bible_history
union all select 'bible_settings', count(*) from public.bible_settings
union all select 'bible_plan_progress', count(*) from public.bible_plan_progress
union all select 'bible_plans', count(*) from public.bible_plans
union all select 'bible_badges', count(*) from public.bible_badges;

select tablename, policyname from pg_policies
where schemaname = 'public' and policyname = 'own rows'
order by tablename;
