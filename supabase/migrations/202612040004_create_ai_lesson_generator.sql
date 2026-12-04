-- Teacher English AI — Stage 6 Migration
-- AI Lesson Generator tables: ai_generations, learning_items, vocabulary_items, sentence_patterns
-- Strictly isolated per authenticated user via Row Level Security (RLS).

create table if not exists public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  lesson_id uuid references public.lessons (id) on delete set null,
  document_id uuid references public.documents (id) on delete set null,
  provider text not null default 'demo',
  model text not null default 'demo-illustrative',
  generation_mode text not null default 'demo'
    check (generation_mode in ('ai', 'demo')),
  english_level text not null default 'beginner',
  learning_goal text not null default 'Dạy học',
  requested_counts jsonb not null default '{}'::jsonb,
  analysis_summary jsonb not null default '{}'::jsonb,
  quality_report jsonb not null default '{}'::jsonb,
  status text not null default 'completed'
    check (status in ('completed', 'failed')),
  error_message text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_generations_user_created
  on public.ai_generations (user_id, created_at desc);
create index if not exists idx_ai_generations_user_lesson
  on public.ai_generations (user_id, lesson_id);

create table if not exists public.learning_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  generation_id uuid references public.ai_generations (id) on delete set null,
  subject_id uuid references public.subjects (id) on delete set null,
  lesson_id uuid references public.lessons (id) on delete cascade,
  document_id uuid references public.documents (id) on delete set null,
  english_sentence text not null,
  vietnamese_translation text not null,
  ipa text not null default '',
  grammar_explanation text not null default '',
  sentence_pattern text not null default '',
  usage_context text not null default '',
  teaching_context text not null default '',
  level text not null default 'CORE'
    check (level in ('CORE', 'EXPANSION_1', 'EXPANSION_2', 'EXPANSION_3')),
  difficulty text not null default 'easy'
    check (difficulty in ('easy', 'medium', 'challenging')),
  tags text[] not null default '{}',
  source_lesson text not null default '',
  source_reference text not null default '',
  example text not null default '',
  teacher_note text not null default '',
  confidence numeric(3, 2) not null default 0.90
    check (confidence >= 0 and confidence <= 1),
  source_relevance numeric(3, 2) not null default 0.90
    check (source_relevance >= 0 and source_relevance <= 1),
  is_favorite boolean not null default false,
  is_learned boolean not null default false,
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_learning_items_user_lesson_level
  on public.learning_items (user_id, lesson_id, level, order_index);

drop trigger if exists on_learning_items_updated on public.learning_items;
create trigger on_learning_items_updated
  before update on public.learning_items
  for each row execute function public.set_updated_at_timestamp();

create table if not exists public.vocabulary_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  learning_item_id uuid not null references public.learning_items (id) on delete cascade,
  word text not null,
  ipa text not null default '',
  vietnamese_meaning text not null,
  word_type text not null default 'noun',
  example text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_vocabulary_items_user_item
  on public.vocabulary_items (user_id, learning_item_id);

create table if not exists public.sentence_patterns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  generation_id uuid references public.ai_generations (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete cascade,
  pattern text not null,
  explanation text not null default '',
  level text not null default 'CORE'
    check (level in ('CORE', 'EXPANSION_1', 'EXPANSION_2', 'EXPANSION_3')),
  example text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_sentence_patterns_user_lesson
  on public.sentence_patterns (user_id, lesson_id);

-- =============================================================================
-- Row Level Security (RLS) on all AI Lesson Generator tables
-- =============================================================================
alter table public.ai_generations enable row level security;
alter table public.ai_generations force row level security;
drop policy if exists "Users manage own ai_generations" on public.ai_generations;
create policy "Users manage own ai_generations"
  on public.ai_generations for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.learning_items enable row level security;
alter table public.learning_items force row level security;
drop policy if exists "Users manage own learning_items" on public.learning_items;
create policy "Users manage own learning_items"
  on public.learning_items for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.vocabulary_items enable row level security;
alter table public.vocabulary_items force row level security;
drop policy if exists "Users manage own vocabulary_items" on public.vocabulary_items;
create policy "Users manage own vocabulary_items"
  on public.vocabulary_items for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.sentence_patterns enable row level security;
alter table public.sentence_patterns force row level security;
drop policy if exists "Users manage own sentence_patterns" on public.sentence_patterns;
create policy "Users manage own sentence_patterns"
  on public.sentence_patterns for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
