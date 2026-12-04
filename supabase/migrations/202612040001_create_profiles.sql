-- Teacher English AI — Stage 3 Migration
-- Creates `public.profiles` linked 1-to-1 with `auth.users` with strict Row Level Security (RLS).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  full_name text not null default '',
  education_level text not null default 'THPT',
  school_name text not null default '',
  country text not null default 'Việt Nam',
  subjects text[] not null default '{}',
  english_level text not null default 'beginner'
    check (english_level in ('beginner', 'A1', 'A2', 'B1', 'B2', 'C1', 'unknown')),
  learning_goals text[] not null default '{}',
  daily_study_minutes integer not null default 15
    check (daily_study_minutes in (5, 10, 15, 20, 30)),
  ui_language text not null default 'vi'
    check (ui_language in ('vi', 'bilingual', 'en')),
  preferred_voice text not null default 'en-US'
    check (preferred_voice in ('en-US', 'en-GB', 'en-AU')),
  preferred_speech_rate numeric(3, 2) not null default 0.90
    check (preferred_speech_rate >= 0.50 and preferred_speech_rate <= 1.25),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.profiles is 'Teacher learning profiles linked 1-to-1 with Supabase auth.users.';

create index if not exists idx_profiles_onboarding_completed
  on public.profiles (onboarding_completed);

-- Auto-update updated_at timestamp on every update
create or replace function public.handle_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists on_profiles_updated on public.profiles;
create trigger on_profiles_updated
  before update on public.profiles
  for each row
  execute function public.handle_profiles_updated_at();

-- Automatically provision an empty profile row when a new user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, full_name, onboarding_completed)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'full_name', coalesce(new.raw_user_meta_data ->> 'display_name', '')),
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- =============================================================================
-- Row Level Security (RLS)
-- Strictly isolates every user's profile so cross-user access is impossible.
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
