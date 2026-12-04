import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const quizTypeSchema = z.enum([
  "multiple_choice",
  "fill_blank",
  "sentence_ordering",
  "translation",
  "listening",
  "vocabulary_matching",
]);

const quizAnswerSchema = z.object({
  questionId: z.string().min(1),
  questionType: quizTypeSchema,
  sourceSentenceId: z.string().default(""),
  lessonId: z.string().default(""),
  promptVietnamese: z.string().min(1),
  promptEnglish: z.string().optional(),
  userAnswer: z.string(),
  correctAnswer: z.string().min(1),
  isCorrect: z.boolean(),
  scorePercent: z.number().int().min(0).max(100),
  explanation: z.string().default(""),
});

const quizAttemptPayloadSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string().min(1),
  subjectName: z.string().default(""),
  lessonId: z.string().min(1),
  lessonTitle: z.string().default(""),
  level: z.string().default("all"),
  questionTypes: z.array(quizTypeSchema).min(1),
  totalQuestions: z.number().int().min(1).max(50),
  correctCount: z.number().int().min(0).max(50),
  wrongCount: z.number().int().min(0).max(50),
  scorePercent: z.number().int().min(0).max(100),
  durationSeconds: z.number().int().min(0).max(36000),
  completedAt: z.string().min(1),
  answers: z.array(quizAnswerSchema).min(1),
  recommendations: z.array(z.string()).default([]),
});

async function isDemoAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding";
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      mode: "demo",
      attempts: [],
      note: "Lịch sử làm bài kiểm tra đang lưu cục bộ trên trình duyệt (Chế độ Demo an toàn).",
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", user.id)
    .order("completed_at", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    attempts: data ?? [],
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = quizAttemptPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu kết quả kiểm tra không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      mode: "demo",
      savedAttemptId: parsed.data.id,
      savedQuestions: parsed.data.answers.length,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = parsed.data;
  const { data: attemptRow, error: attemptError } = await supabase
    .from("quiz_attempts")
    .insert({
      user_id: user.id,
      client_attempt_id: payload.id,
      subject_id: payload.subjectId,
      subject_name: payload.subjectName,
      lesson_id: payload.lessonId,
      lesson_title: payload.lessonTitle,
      level: payload.level,
      question_types: payload.questionTypes,
      total_questions: payload.totalQuestions,
      correct_count: payload.correctCount,
      wrong_count: payload.wrongCount,
      score_percent: payload.scorePercent,
      duration_seconds: payload.durationSeconds,
      recommendations: payload.recommendations,
      completed_at: payload.completedAt,
    })
    .select("id")
    .single();

  if (attemptError || !attemptRow) {
    return NextResponse.json(
      { error: attemptError?.message ?? "Failed to save quiz_attempts" },
      { status: 500 }
    );
  }

  const questionRows = payload.answers.map((ans, index) => ({
    attempt_id: attemptRow.id,
    user_id: user.id,
    question_index: index,
    question_type: ans.questionType,
    source_sentence_id: ans.sourceSentenceId,
    lesson_id: ans.lessonId,
    level: payload.level === "all" ? "CORE" : payload.level,
    prompt_vi: ans.promptVietnamese,
    prompt_en: ans.promptEnglish ?? null,
    correct_answer: ans.correctAnswer,
    explanation: ans.explanation,
  }));

  const { data: insertedQuestions, error: qError } = await supabase
    .from("quiz_questions")
    .insert(questionRows)
    .select("id, question_index");

  if (qError) {
    return NextResponse.json({ error: qError.message }, { status: 500 });
  }

  if (insertedQuestions && insertedQuestions.length > 0) {
    const qIdByIndex = new Map<number, string>(
      insertedQuestions.map((row) => [row.question_index as number, row.id as string])
    );

    const answerRows = payload.answers
      .map((ans, index) => {
        const qId = qIdByIndex.get(index);
        if (!qId) return null;
        return {
          attempt_id: attemptRow.id,
          question_id: qId,
          user_id: user.id,
          source_sentence_id: ans.sourceSentenceId,
          user_answer: ans.userAnswer,
          is_correct: ans.isCorrect,
          score_percent: ans.scorePercent,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (answerRows.length > 0) {
      const { error: aError } = await supabase
        .from("quiz_answers")
        .insert(answerRows);
      if (aError) {
        return NextResponse.json({ error: aError.message }, { status: 500 });
      }
    }
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    savedAttemptId: attemptRow.id,
    savedQuestions: payload.answers.length,
  });
}
