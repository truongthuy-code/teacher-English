-- Feature Extension: Live Scenario Speaking Mode (3 / 5 / 10-minute direct AI roleplay)
-- Safely extends `speaking_sessions.mode` CHECK constraint to include 'live-scenario'.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'speaking_sessions'
  ) THEN
    ALTER TABLE public.speaking_sessions
      DROP CONSTRAINT IF EXISTS speaking_sessions_mode_check;
    ALTER TABLE public.speaking_sessions
      ADD CONSTRAINT speaking_sessions_mode_check
      CHECK (
        mode IN (
          'live-scenario',
          'practice-sentences',
          'everyday-conversation',
          'classroom-english',
          'subject-conversation',
          'teaching-practice',
          'free-conversation'
        )
      );
  END IF;
END $$;
