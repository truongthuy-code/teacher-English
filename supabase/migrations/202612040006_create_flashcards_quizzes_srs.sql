-- Stage 8: Flashcards, Quizzes & Spaced Repetition (SM-2)
-- Tables:
--   1. public.quiz_attempts
--   2. public.quiz_questions
--   3. public.quiz_answers
--   4. public.review_schedule
--   5. public.vocabulary_progress

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_attempt_id TEXT,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL DEFAULT '',
  lesson_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT 'all',
  question_types JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_questions INTEGER NOT NULL CHECK (total_questions > 0),
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  wrong_count INTEGER NOT NULL DEFAULT 0 CHECK (wrong_count >= 0),
  score_percent INTEGER NOT NULL DEFAULT 0 CHECK (score_percent BETWEEN 0 AND 100),
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_completed
  ON public.quiz_attempts (user_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL CHECK (question_index >= 0),
  question_type TEXT NOT NULL
    CHECK (question_type IN (
      'multiple_choice',
      'fill_blank',
      'sentence_ordering',
      'translation',
      'listening',
      'vocabulary_matching'
    )),
  source_sentence_id TEXT NOT NULL DEFAULT '',
  lesson_id TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT 'CORE',
  prompt_vi TEXT NOT NULL,
  prompt_en TEXT,
  correct_answer TEXT NOT NULL,
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_attempt
  ON public.quiz_questions (attempt_id, question_index);

CREATE TABLE IF NOT EXISTS public.quiz_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_sentence_id TEXT NOT NULL DEFAULT '',
  user_answer TEXT NOT NULL DEFAULT '',
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  score_percent INTEGER NOT NULL DEFAULT 0 CHECK (score_percent BETWEEN 0 AND 100),
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt
  ON public.quiz_answers (attempt_id);

CREATE INDEX IF NOT EXISTS idx_quiz_answers_user_wrong
  ON public.quiz_answers (user_id, is_correct, answered_at DESC);

CREATE TABLE IF NOT EXISTS public.review_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('sentence', 'vocabulary')),
  item_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL DEFAULT '',
  meaning TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'learning', 'review', 'mastered')),
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50 CHECK (ease_factor >= 1.30),
  interval_days NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
  repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
  lapses INTEGER NOT NULL DEFAULT 0 CHECK (lapses >= 0),
  difficulty_rating TEXT NOT NULL DEFAULT 'normal'
    CHECK (difficulty_rating IN ('normal', 'hard')),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ,
  last_outcome TEXT CHECK (last_outcome IS NULL OR last_outcome IN ('forgot', 'hard', 'remembered')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT review_schedule_user_item_unique UNIQUE (user_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS idx_review_schedule_user_due
  ON public.review_schedule (user_id, next_review_at);

CREATE INDEX IF NOT EXISTS idx_review_schedule_user_status
  ON public.review_schedule (user_id, status);

CREATE TABLE IF NOT EXISTS public.vocabulary_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vocab_key TEXT NOT NULL,
  word TEXT NOT NULL,
  phonetic TEXT NOT NULL DEFAULT '',
  meaning TEXT NOT NULL DEFAULT '',
  part_of_speech TEXT NOT NULL DEFAULT '',
  lesson_id TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL DEFAULT '',
  sentence_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'learning', 'review', 'mastered')),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  wrong_count INTEGER NOT NULL DEFAULT 0 CHECK (wrong_count >= 0),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT vocabulary_progress_user_key_unique UNIQUE (user_id, vocab_key)
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_progress_user_due
  ON public.vocabulary_progress (user_id, next_review_at);

CREATE OR REPLACE FUNCTION public.update_stage8_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_review_schedule_updated_at ON public.review_schedule;
CREATE TRIGGER trg_review_schedule_updated_at
  BEFORE UPDATE ON public.review_schedule
  FOR EACH ROW
  EXECUTE FUNCTION public.update_stage8_updated_at();

DROP TRIGGER IF EXISTS trg_vocabulary_progress_updated_at ON public.vocabulary_progress;
CREATE TRIGGER trg_vocabulary_progress_updated_at
  BEFORE UPDATE ON public.vocabulary_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.update_stage8_updated_at();

-- Strict Row Level Security on all 5 tables
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.review_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_schedule FORCE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_progress FORCE ROW LEVEL SECURITY;

-- Policies for quiz_attempts
DROP POLICY IF EXISTS "Users manage own quiz_attempts" ON public.quiz_attempts;
CREATE POLICY "Users manage own quiz_attempts"
  ON public.quiz_attempts
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policies for quiz_questions
DROP POLICY IF EXISTS "Users manage own quiz_questions" ON public.quiz_questions;
CREATE POLICY "Users manage own quiz_questions"
  ON public.quiz_questions
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policies for quiz_answers
DROP POLICY IF EXISTS "Users manage own quiz_answers" ON public.quiz_answers;
CREATE POLICY "Users manage own quiz_answers"
  ON public.quiz_answers
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policies for review_schedule
DROP POLICY IF EXISTS "Users manage own review_schedule" ON public.review_schedule;
CREATE POLICY "Users manage own review_schedule"
  ON public.review_schedule
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policies for vocabulary_progress
DROP POLICY IF EXISTS "Users manage own vocabulary_progress" ON public.vocabulary_progress;
CREATE POLICY "Users manage own vocabulary_progress"
  ON public.vocabulary_progress
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
