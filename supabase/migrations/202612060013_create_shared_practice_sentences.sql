-- Stage 13+: Shared Practice Sentences Library (Community + System Bank)
-- Allows any authenticated teacher to generate practice sentences from uploaded documents/lesson plans
-- and automatically share them into the system-wide Practice Sentences bank so other teachers
-- can study and practice them immediately without regenerating.
--
-- Security & Privacy:
-- - Protected by ENABLE + FORCE ROW LEVEL SECURITY.
-- - No user PII (email, phone) is stored; only optional display label `contributor_name`.
-- - All authenticated teachers can SELECT shared sentences.
-- - Teachers can only INSERT rows attributed to their own `auth.uid()` (`is_system_seed = false`).
-- - Teachers can only UPDATE / DELETE their own contributed rows (`created_by = auth.uid()`).
-- - `anon` has ZERO privileges.

CREATE TABLE IF NOT EXISTS public.practice_sentences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  contributor_name text NOT NULL DEFAULT 'Hệ thống',
  subject_id text NOT NULL DEFAULT 'general',
  subject_name text NOT NULL,
  lesson_title text NOT NULL DEFAULT '',
  source_file_name text NOT NULL DEFAULT '',
  level text NOT NULL CHECK (level IN ('CORE', 'EXPANSION_1', 'EXPANSION_2', 'EXPANSION_3')),
  title text NOT NULL,
  scenario text NOT NULL DEFAULT '',
  teacher_cue_vietnamese text NOT NULL,
  sample_answer_english text NOT NULL,
  phonetic_guide text NOT NULL DEFAULT '',
  key_tips jsonb NOT NULL DEFAULT '[]'::jsonb,
  estimated_seconds integer NOT NULL DEFAULT 12 CHECK (estimated_seconds BETWEEN 4 AND 120),
  normalized_hash text NOT NULL,
  is_system_seed boolean NOT NULL DEFAULT false,
  runtime_mode text NOT NULL DEFAULT 'ai' CHECK (runtime_mode IN ('ai', 'demo', 'seed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for fast filtering, ownership RLS checks, and duplicate prevention
CREATE UNIQUE INDEX IF NOT EXISTS practice_sentences_normalized_hash_uidx
  ON public.practice_sentences (normalized_hash);

CREATE INDEX IF NOT EXISTS practice_sentences_created_by_idx
  ON public.practice_sentences (created_by);

CREATE INDEX IF NOT EXISTS practice_sentences_subject_level_created_idx
  ON public.practice_sentences (subject_name, level, created_at DESC);

-- Enable & force RLS
ALTER TABLE public.practice_sentences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_sentences FORCE ROW LEVEL SECURITY;

-- Policies (using `(SELECT auth.uid())` initPlan pattern per Postgres RLS best practices)
DROP POLICY IF EXISTS "practice_sentences_select_authenticated" ON public.practice_sentences;
CREATE POLICY "practice_sentences_select_authenticated"
  ON public.practice_sentences
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "practice_sentences_insert_own" ON public.practice_sentences;
CREATE POLICY "practice_sentences_insert_own"
  ON public.practice_sentences
  FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND is_system_seed = false
  );

DROP POLICY IF EXISTS "practice_sentences_update_own" ON public.practice_sentences;
CREATE POLICY "practice_sentences_update_own"
  ON public.practice_sentences
  FOR UPDATE
  TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    AND is_system_seed = false
  )
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND is_system_seed = false
  );

DROP POLICY IF EXISTS "practice_sentences_delete_own" ON public.practice_sentences;
CREATE POLICY "practice_sentences_delete_own"
  ON public.practice_sentences
  FOR DELETE
  TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    AND is_system_seed = false
  );

-- Explicit Postgres 17 table privileges
REVOKE ALL ON TABLE public.practice_sentences FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.practice_sentences TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.practice_sentences TO service_role;

-- Seed the 4 built-in starter sentences (idempotent via normalized_hash)
INSERT INTO public.practice_sentences (
  created_by,
  contributor_name,
  subject_id,
  subject_name,
  lesson_title,
  source_file_name,
  level,
  title,
  scenario,
  teacher_cue_vietnamese,
  sample_answer_english,
  phonetic_guide,
  key_tips,
  estimated_seconds,
  normalized_hash,
  is_system_seed,
  runtime_mode
)
VALUES
  (
    NULL,
    'Hệ thống',
    'sub-informatics',
    'Tin học',
    'Vòng lặp trong Python',
    '',
    'CORE',
    'Mở đầu bài học về vòng lặp Python',
    'Bạn bước vào phòng máy và giới thiệu chủ đề tiết học cho học sinh lớp 10.',
    'Chào lớp, hôm nay chúng ta sẽ học về vòng lặp trong Python. Các em hãy mở máy tính nhé.',
    'Good morning, class. Today we learn about loops in Python. Please turn on your computers.',
    '/ɡʊd ˈmɔːrnɪŋ klæs. təˈdeɪ wiː lɜːrn əˈbaʊt luːps ɪn ˈpaɪθɒn. pliːz tɜːrn ɒn jʊr kəmˈpjuːtərz/',
    '["Đọc chậm, ngắt nhịp rõ sau mỗi dấu chấm.","Chú ý âm cuối /s/ trong ''loops'' và ''computers''.","Nhấn nhẹ vào từ khóa ''loops'' và ''Python''."]'::jsonb,
    12,
    'good morning class today we learn about loops in python please turn on your computers',
    true,
    'seed'
  ),
  (
    NULL,
    'Hệ thống',
    'sub-math',
    'Toán',
    'Hàm số bậc hai và đồ thị Parabol',
    '',
    'EXPANSION_1',
    'Giải thích đỉnh Parabol trên bảng',
    'Bạn vừa vẽ xong đồ thị hàm số bậc hai và chỉ vào điểm thấp nhất của đường cong.',
    'Các em hãy nhìn lên bảng. Đường cong này là một parabol và đây là đỉnh của nó.',
    'Please look at the board. This curve is a parabola, and this point is its vertex.',
    '/pliːz lʊk æt ðə bɔːrd. ðɪs kɜːrv ɪz ə pəˈræbələ, ænd ðɪs pɔɪnt ɪz ɪts ˈvɜːrteks/',
    '["Từ ''parabola'' nhấn trọng âm vào âm tiết thứ hai: pa-RA-bo-la.","Phát âm rõ ''vertex'' (/ˈvɜːrteks/) ở cuối câu."]'::jsonb,
    14,
    'please look at the board this curve is a parabola and this point is its vertex',
    true,
    'seed'
  ),
  (
    NULL,
    'Hệ thống',
    'sub-physics',
    'Vật lí',
    'Lực ma sát và quán tính',
    '',
    'EXPANSION_2',
    'Giải thích thí nghiệm lực và quán tính',
    'Bạn hướng dẫn học sinh quan sát xe trượt dừng lại do ma sát trên mặt bàn.',
    'Khi không có lực đẩy nữa, vật chậm dần rồi dừng lại vì lực ma sát.',
    'When there is no more pushing force, the object slows down and stops because of friction.',
    '/wen ðer ɪz noʊ mɔːr ˈpʊʃɪŋ fɔːrs, ði ˈɒbdʒekt sloʊz daʊn ænd stɒps bɪˈkɒz əv ˈfrɪkʃən/',
    '["Nối nhẹ ''slows down'' và ngắt hơi trước ''because of friction''.","Đọc rõ từ ''friction'' (/ˈfrɪkʃən/ - ma sát)."]'::jsonb,
    16,
    'when there is no more pushing force the object slows down and stops because of friction',
    true,
    'seed'
  ),
  (
    NULL,
    'Hệ thống',
    'sub-informatics',
    'Tin học',
    'Cấu trúc lặp nâng cao trong lập trình',
    '',
    'EXPANSION_3',
    'Trình bày tóm tắt tiết học chuyên đề',
    'Bạn phát biểu tổng kết một tiết dạy minh họa với đồng nghiệp quốc tế.',
    'Qua bài tập thực hành hôm nay, học sinh hiểu cách chọn cấu trúc lặp phù hợp để mã nguồn rõ ràng hơn.',
    'Through today''s hands-on practice, students understand how to choose an appropriate loop structure to keep their code clear and efficient.',
    '/θruː təˈdeɪz hændz ɒn ˈpræktɪs, ˈstuːdənts ˌʌndərˈstænd haʊ tuː tʃuːz ən əˈproʊpriət luːp ˈstrʌktʃər/',
    '["Giữ tốc độ ổn định, nhấn vào ''hands-on practice'' và ''clear and efficient''.","Ngắt nhịp nhẹ sau dấu phẩy để lấy hơi tự nhiên."]'::jsonb,
    20,
    'through today s hands on practice students understand how to choose an appropriate loop structure to keep their code clear and efficient',
    true,
    'seed'
  )
ON CONFLICT (normalized_hash) DO NOTHING;
