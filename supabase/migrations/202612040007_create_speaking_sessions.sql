-- Stage 9: AI Speaking & AI Teaching Practice Sessions
-- Tables:
--   1. public.speaking_sessions
--   2. public.speaking_messages

CREATE TABLE IF NOT EXISTS public.speaking_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_session_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN (
    'practice-sentences',
    'everyday-conversation',
    'classroom-english',
    'subject-conversation',
    'teaching-practice',
    'free-conversation'
  )),
  title TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'beginner',
  subject_id TEXT,
  subject_name TEXT,
  lesson_id TEXT,
  lesson_title TEXT,
  teaching_task TEXT,
  runtime_mode TEXT NOT NULL DEFAULT 'demo' CHECK (runtime_mode IN ('ai', 'demo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT speaking_sessions_user_client_unique UNIQUE (user_id, client_session_id)
);

CREATE INDEX IF NOT EXISTS idx_speaking_sessions_user_updated
  ON public.speaking_sessions (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.speaking_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.speaking_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message_index INTEGER NOT NULL CHECK (message_index >= 0),
  role TEXT NOT NULL CHECK (role IN ('ai', 'user')),
  speaker_label TEXT NOT NULL DEFAULT '',
  message_text TEXT NOT NULL,
  vietnamese_helper TEXT,
  input_method TEXT CHECK (input_method IS NULL OR input_method IN ('voice', 'text')),
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  feedback_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_speaking_messages_session_order
  ON public.speaking_messages (session_id, message_index);

ALTER TABLE public.speaking_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_sessions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speaking_messages FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own speaking_sessions" ON public.speaking_sessions;
CREATE POLICY "Users manage own speaking_sessions"
  ON public.speaking_sessions
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own speaking_messages" ON public.speaking_messages;
CREATE POLICY "Users manage own speaking_messages"
  ON public.speaking_messages
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
