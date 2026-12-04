-- Stage 7: Learning Room Sentence Progress Persistence
-- Tracks per-sentence status (new / learning / known / review_due),
-- study count, correct answer count, accumulated study time (seconds),
-- favorite flag, and personal teacher notes per user.

CREATE TABLE IF NOT EXISTS public.sentence_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  sentence_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'learning', 'known', 'review_due')),
  study_count INTEGER NOT NULL DEFAULT 0 CHECK (study_count >= 0),
  correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  study_time_seconds INTEGER NOT NULL DEFAULT 0 CHECK (study_time_seconds >= 0),
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  personal_note TEXT NOT NULL DEFAULT '',
  last_studied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sentence_progress_user_sentence_unique UNIQUE (user_id, sentence_id)
);

CREATE INDEX IF NOT EXISTS idx_sentence_progress_user_lesson
  ON public.sentence_progress (user_id, lesson_id);

CREATE INDEX IF NOT EXISTS idx_sentence_progress_user_status
  ON public.sentence_progress (user_id, status);

CREATE OR REPLACE FUNCTION public.update_sentence_progress_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sentence_progress_updated_at ON public.sentence_progress;
CREATE TRIGGER trg_sentence_progress_updated_at
  BEFORE UPDATE ON public.sentence_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.update_sentence_progress_updated_at();

ALTER TABLE public.sentence_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sentence_progress FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own sentence progress" ON public.sentence_progress;
CREATE POLICY "Users can view own sentence progress"
  ON public.sentence_progress
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own sentence progress" ON public.sentence_progress;
CREATE POLICY "Users can insert own sentence progress"
  ON public.sentence_progress
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own sentence progress" ON public.sentence_progress;
CREATE POLICY "Users can update own sentence progress"
  ON public.sentence_progress
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own sentence progress" ON public.sentence_progress;
CREATE POLICY "Users can delete own sentence progress"
  ON public.sentence_progress
  FOR DELETE
  USING (auth.uid() = user_id);
