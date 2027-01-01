-- Grant explicit table-level DML privileges to `authenticated` on the 21 teacher tables
-- (Required on newer Supabase Postgres 17 projects where "Grant API access to new tables automatically" is unchecked by default).
-- All 21 tables remain strictly protected by FORCE ROW LEVEL SECURITY (`auth.uid() = user_id / id`).
-- The 3 server-only admin tables (`admin_audit_logs`, `system_settings`, `ai_usage_logs`) remain strictly REVOKED from `anon` and `authenticated`.

GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.subjects,
  public.courses,
  public.topics,
  public.lessons,
  public.lesson_documents,
  public.documents,
  public.ai_generations,
  public.learning_items,
  public.vocabulary_items,
  public.sentence_patterns,
  public.sentence_progress,
  public.quiz_attempts,
  public.quiz_questions,
  public.quiz_answers,
  public.review_schedule,
  public.vocabulary_progress,
  public.speaking_sessions,
  public.speaking_messages,
  public.teaching_scripts,
  public.bilingual_lesson_plans
TO authenticated;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;

-- Re-assert strict isolation on the 3 server-only admin tables
REVOKE ALL ON TABLE public.admin_audit_logs FROM anon, authenticated;
REVOKE ALL ON TABLE public.system_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.ai_usage_logs FROM anon, authenticated;
