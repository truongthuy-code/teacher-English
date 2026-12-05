-- Stage 10: AI English Teaching Script Generator
-- Stores saved teacher English teaching scripts (12 sections + optional Slide Mode)

CREATE TABLE IF NOT EXISTS public.teaching_scripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_script_id TEXT NOT NULL,
  title TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL DEFAULT '',
  lesson_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL DEFAULT '',
  document_id TEXT,
  document_title TEXT,
  document_file_type TEXT,
  teacher_english_level TEXT NOT NULL DEFAULT 'beginner',
  script_level TEXT NOT NULL DEFAULT 'LEVEL_2'
    CHECK (script_level IN ('LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4')),
  has_slide_mode BOOLEAN NOT NULL DEFAULT FALSE,
  slides_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  lines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  runtime_mode TEXT NOT NULL DEFAULT 'demo' CHECK (runtime_mode IN ('ai', 'demo')),
  provider TEXT NOT NULL DEFAULT 'demo',
  model TEXT NOT NULL DEFAULT 'demo-teaching-script-generator',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT teaching_scripts_user_client_unique UNIQUE (user_id, client_script_id)
);

CREATE INDEX IF NOT EXISTS idx_teaching_scripts_user_updated
  ON public.teaching_scripts (user_id, updated_at DESC);

ALTER TABLE public.teaching_scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teaching_scripts FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own teaching_scripts" ON public.teaching_scripts;
CREATE POLICY "Users manage own teaching_scripts"
  ON public.teaching_scripts
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
