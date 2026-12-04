-- Teacher English AI — Stage 4 Migration
-- Curriculum tables: subjects, courses, topics, lessons, lesson_documents
-- All tables are scoped to `auth.users(id)` and protected with strict Row Level Security (RLS).

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null default '',
  name text not null,
  english_name text not null default '',
  icon_key text not null default 'book',
  category text not null default 'khac'
    check (category in ('khoa-hoc-tu-nhien', 'khoa-hoc-xa-hoi', 'cong-nghe', 'ngon-ngu', 'khac')),
  education_level text not null default 'THPT',
  description text not null default '',
  current_level text not null default 'CORE'
    check (current_level in ('CORE', 'EXPANSION_1', 'EXPANSION_2', 'EXPANSION_3')),
  is_selected boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_subjects_user_id on public.subjects (user_id);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  title text not null,
  description text not null default '',
  grade_level text not null default '',
  order_index integer not null default 0,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_courses_user_subject on public.courses (user_id, subject_id, order_index);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  title text not null,
  description text not null default '',
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_topics_user_course on public.topics (user_id, course_id, order_index);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  course_id uuid references public.courses (id) on delete set null,
  topic_id uuid references public.topics (id) on delete set null,
  title text not null,
  english_title text not null default '',
  description text not null default '',
  objectives text[] not null default '{}',
  content text not null default '',
  keywords text[] not null default '{}',
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed')),
  recommended_level text not null default 'CORE'
    check (recommended_level in ('CORE', 'EXPANSION_1', 'EXPANSION_2', 'EXPANSION_3')),
  estimated_minutes integer not null default 10,
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_lessons_user_topic on public.lessons (user_id, topic_id, order_index);
create index if not exists idx_lessons_user_subject on public.lessons (user_id, subject_id);

create table if not exists public.lesson_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  document_id text not null,
  document_title text not null default '',
  file_type text not null default 'DOCX',
  created_at timestamptz not null default timezone('utc', now()),
  unique (lesson_id, document_id)
);

create index if not exists idx_lesson_documents_user_lesson on public.lesson_documents (user_id, lesson_id);

-- Shared updated_at trigger function
create or replace function public.set_updated_at_timestamp()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists on_subjects_updated on public.subjects;
create trigger on_subjects_updated
  before update on public.subjects
  for each row execute function public.set_updated_at_timestamp();

drop trigger if exists on_courses_updated on public.courses;
create trigger on_courses_updated
  before update on public.courses
  for each row execute function public.set_updated_at_timestamp();

drop trigger if exists on_topics_updated on public.topics;
create trigger on_topics_updated
  before update on public.topics
  for each row execute function public.set_updated_at_timestamp();

drop trigger if exists on_lessons_updated on public.lessons;
create trigger on_lessons_updated
  before update on public.lessons
  for each row execute function public.set_updated_at_timestamp();

-- =============================================================================
-- Row Level Security (RLS) on all curriculum tables
-- Every teacher can only read/write/delete rows where auth.uid() = user_id.
-- =============================================================================
alter table public.subjects enable row level security;
alter table public.subjects force row level security;
drop policy if exists "Users manage own subjects" on public.subjects;
create policy "Users manage own subjects"
  on public.subjects for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.courses enable row level security;
alter table public.courses force row level security;
drop policy if exists "Users manage own courses" on public.courses;
create policy "Users manage own courses"
  on public.courses for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.topics enable row level security;
alter table public.topics force row level security;
drop policy if exists "Users manage own topics" on public.topics;
create policy "Users manage own topics"
  on public.topics for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.lessons enable row level security;
alter table public.lessons force row level security;
drop policy if exists "Users manage own lessons" on public.lessons;
create policy "Users manage own lessons"
  on public.lessons for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.lesson_documents enable row level security;
alter table public.lesson_documents force row level security;
drop policy if exists "Users manage own lesson_documents" on public.lesson_documents;
create policy "Users manage own lesson_documents"
  on public.lesson_documents for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
