-- Resumenest Initial Schema & Row-Level Security (RLS) Migration
-- Supabase PostgreSQL
--
-- Tables:
--   1. public.profiles            - User profile & preferences (1:1 with auth.users)
--   2. public.career_breaks       - User-owned career-break entries
--   3. public.saved_explanations  - Saved, edited explanations linked to 1+ breaks
--   4. public.practice_drafts     - Saved interview practice question drafts
--
-- Security:
--   Every table enables RLS and restricts SELECT/INSERT/UPDATE/DELETE strictly
--   to rows where auth.uid() matches the owning user.

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. Helper trigger to keep updated_at current
-- =============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- 2. User Profiles
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  target_role text not null default '',
  preferred_tone text not null default 'professional'
    check (preferred_tone in ('professional', 'simple', 'confident', 'warm')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- Automatically provision an empty profile row on sign-up (no demo data)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 3. Career-Break Entries
-- =============================================================================
create table if not exists public.career_breaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 120),
  start_date date not null,
  end_date date,
  is_ongoing boolean not null default false,
  category text check (
    category is null or category in (
      'family_responsibilities',
      'health_wellbeing',
      'education_upskilling',
      'job_search',
      'relocation',
      'travel_projects',
      'caregiving',
      'other'
    )
  ),
  custom_category_label text not null default '' check (char_length(custom_category_label) <= 80),
  description text not null default '' check (char_length(description) <= 2000),
  activities_and_skills text[] not null default '{}',
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint career_breaks_date_order check (
    (is_ongoing = true and end_date is null) or
    (is_ongoing = false and end_date is not null and end_date >= start_date)
  )
);

create index if not exists idx_career_breaks_user_start
  on public.career_breaks (user_id, start_date asc);

drop trigger if exists trg_career_breaks_updated_at on public.career_breaks;
create trigger trg_career_breaks_updated_at
  before update on public.career_breaks
  for each row execute function public.handle_updated_at();

alter table public.career_breaks enable row level security;

create policy "Users can view their own career breaks"
  on public.career_breaks for select
  using (auth.uid() = user_id);

create policy "Users can insert their own career breaks"
  on public.career_breaks for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own career breaks"
  on public.career_breaks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own career breaks"
  on public.career_breaks for delete
  using (auth.uid() = user_id);

-- =============================================================================
-- 4. Saved Explanations
-- =============================================================================
create table if not exists public.saved_explanations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  career_break_ids uuid[] not null check (cardinality(career_break_ids) >= 1),
  label text not null default '' check (char_length(label) <= 140),
  format text not null check (format in ('resume_gap', 'job_application', 'interview_spoken')),
  length text not null check (length in ('concise', 'detailed')),
  tone text not null check (tone in ('professional', 'simple', 'confident', 'warm')),
  context_sentence text not null default '',
  activities_sentence text not null default '',
  readiness_sentence text not null default '',
  transition_sentence text not null default '',
  full_text text not null check (char_length(full_text) <= 6000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_saved_explanations_user_updated
  on public.saved_explanations (user_id, updated_at desc);

drop trigger if exists trg_saved_explanations_updated_at on public.saved_explanations;
create trigger trg_saved_explanations_updated_at
  before update on public.saved_explanations
  for each row execute function public.handle_updated_at();

alter table public.saved_explanations enable row level security;

create policy "Users can view their own saved explanations"
  on public.saved_explanations for select
  using (auth.uid() = user_id);

create policy "Users can insert their own saved explanations"
  on public.saved_explanations for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own saved explanations"
  on public.saved_explanations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own saved explanations"
  on public.saved_explanations for delete
  using (auth.uid() = user_id);

-- =============================================================================
-- 5. Interview Practice Drafts
-- =============================================================================
create table if not exists public.practice_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null check (char_length(question_id) <= 80),
  career_break_id uuid references public.career_breaks(id) on delete set null,
  draft_answer text not null default '' check (char_length(draft_answer) <= 6000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, question_id)
);

drop trigger if exists trg_practice_drafts_updated_at on public.practice_drafts;
create trigger trg_practice_drafts_updated_at
  before update on public.practice_drafts
  for each row execute function public.handle_updated_at();

alter table public.practice_drafts enable row level security;

create policy "Users can view their own practice drafts"
  on public.practice_drafts for select
  using (auth.uid() = user_id);

create policy "Users can insert their own practice drafts"
  on public.practice_drafts for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own practice drafts"
  on public.practice_drafts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own practice drafts"
  on public.practice_drafts for delete
  using (auth.uid() = user_id);

-- =============================================================================
-- 6. Self-service account deletion helper (SECURITY DEFINER)
-- =============================================================================
-- Allows an authenticated user to delete their own auth.users account;
-- ON DELETE CASCADE automatically deletes their profile, career_breaks,
-- saved_explanations, and practice_drafts.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = auth, public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
