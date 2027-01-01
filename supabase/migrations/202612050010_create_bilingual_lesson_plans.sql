-- Feature Extension: Bilingual Lesson Plan Converter (Giáo án song ngữ)
-- Stores teacher-owned bilingual lesson plans converted from DOCX, PDF, PPTX, or TXT lesson plans.
-- Strict user isolation via RLS; does not modify any existing teacher table policies.

CREATE TABLE IF NOT EXISTS public.bilingual_lesson_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_plan_id TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL DEFAULT '',
  subject_name TEXT NOT NULL DEFAULT '',
  grade_level TEXT NOT NULL DEFAULT '',
  lesson_id TEXT,
  lesson_title TEXT,
  document_id TEXT,
  source_file_name TEXT NOT NULL DEFAULT '',
  source_file_type TEXT NOT NULL DEFAULT 'DOCX',
  layout_mode TEXT NOT NULL DEFAULT 'two_column'
    CHECK (layout_mode IN ('two_column', 'interleaved')),
  english_level TEXT NOT NULL DEFAULT 'natural'
    CHECK (english_level IN ('basic', 'natural', 'academic')),
  include_glossary BOOLEAN NOT NULL DEFAULT TRUE,
  include_classroom_cues BOOLEAN NOT NULL DEFAULT TRUE,
  blocks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  glossary_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  runtime_mode TEXT NOT NULL DEFAULT 'demo' CHECK (runtime_mode IN ('ai', 'demo')),
  provider TEXT NOT NULL DEFAULT 'demo',
  model TEXT NOT NULL DEFAULT 'demo-bilingual-converter',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT bilingual_lesson_plans_user_client_unique UNIQUE (user_id, client_plan_id)
);

CREATE INDEX IF NOT EXISTS idx_bilingual_lesson_plans_user_updated
  ON public.bilingual_lesson_plans (user_id, updated_at DESC);

ALTER TABLE public.bilingual_lesson_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bilingual_lesson_plans FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own bilingual_lesson_plans" ON public.bilingual_lesson_plans;
CREATE POLICY "Users manage own bilingual_lesson_plans"
  ON public.bilingual_lesson_plans
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Extend ai_usage_logs feature CHECK constraint safely if the table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'ai_usage_logs'
  ) THEN
    ALTER TABLE public.ai_usage_logs
      DROP CONSTRAINT IF EXISTS ai_usage_logs_feature_check;
    ALTER TABLE public.ai_usage_logs
      ADD CONSTRAINT ai_usage_logs_feature_check
      CHECK (
        feature IN (
          'lesson_generator',
          'speaking',
          'teaching_script',
          'teaching_coach',
          'bilingual_lesson_plan'
        )
      );
  END IF;
END $$;
