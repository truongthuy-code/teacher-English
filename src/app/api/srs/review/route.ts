import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const srsStatusSchema = z.enum(["new", "learning", "review", "mastered"]);

const reviewUpsertSchema = z.object({
  schedule: z.object({
    itemType: z.enum(["sentence", "vocabulary"]),
    itemId: z.string().min(1),
    lessonId: z.string().default(""),
    subjectId: z.string().default(""),
    label: z.string().default(""),
    meaning: z.string().default(""),
    status: srsStatusSchema,
    easeFactor: z.number().min(1.3).max(4),
    intervalDays: z.number().min(0).max(3650),
    repetitions: z.number().int().min(0).max(1000),
    lapses: z.number().int().min(0).max(1000),
    difficultyRating: z.enum(["normal", "hard"]),
    nextReviewAt: z.string().min(1),
    lastReviewedAt: z.string().nullable(),
    lastOutcome: z.enum(["forgot", "hard", "remembered"]).nullable(),
  }),
  vocabularyProgress: z
    .object({
      vocabKey: z.string().min(1),
      word: z.string().min(1),
      phonetic: z.string().default(""),
      meaning: z.string().default(""),
      partOfSpeech: z.string().default(""),
      lessonId: z.string().default(""),
      subjectId: z.string().default(""),
      sentenceId: z.string().default(""),
      status: srsStatusSchema,
      reviewCount: z.number().int().min(0),
      correctCount: z.number().int().min(0),
      wrongCount: z.number().int().min(0),
      nextReviewAt: z.string().min(1),
      lastReviewedAt: z.string().nullable(),
    })
    .optional(),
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
      schedules: [],
      vocabularyProgress: [],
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

  const [schedRes, vocabRes] = await Promise.all([
    supabase.from("review_schedule").select("*").eq("user_id", user.id),
    supabase.from("vocabulary_progress").select("*").eq("user_id", user.id),
  ]);

  if (schedRes.error) {
    return NextResponse.json({ error: schedRes.error.message }, { status: 500 });
  }
  if (vocabRes.error) {
    return NextResponse.json({ error: vocabRes.error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    schedules: schedRes.data ?? [],
    vocabularyProgress: vocabRes.data ?? [],
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu lịch ôn tập SM-2 không hợp lệ.",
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
      schedule: parsed.data.schedule,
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

  const s = parsed.data.schedule;
  const { error: schedError } = await supabase.from("review_schedule").upsert(
    {
      user_id: user.id,
      item_type: s.itemType,
      item_id: s.itemId,
      lesson_id: s.lessonId,
      subject_id: s.subjectId,
      label: s.label,
      meaning: s.meaning,
      status: s.status,
      ease_factor: s.easeFactor,
      interval_days: s.intervalDays,
      repetitions: s.repetitions,
      lapses: s.lapses,
      difficulty_rating: s.difficultyRating,
      next_review_at: s.nextReviewAt,
      last_reviewed_at: s.lastReviewedAt,
      last_outcome: s.lastOutcome,
    },
    { onConflict: "user_id,item_type,item_id" }
  );

  if (schedError) {
    return NextResponse.json({ error: schedError.message }, { status: 500 });
  }

  if (parsed.data.vocabularyProgress) {
    const v = parsed.data.vocabularyProgress;
    const { error: vError } = await supabase.from("vocabulary_progress").upsert(
      {
        user_id: user.id,
        vocab_key: v.vocabKey,
        word: v.word,
        phonetic: v.phonetic,
        meaning: v.meaning,
        part_of_speech: v.partOfSpeech,
        lesson_id: v.lessonId,
        subject_id: v.subjectId,
        sentence_id: v.sentenceId,
        status: v.status,
        review_count: v.reviewCount,
        correct_count: v.correctCount,
        wrong_count: v.wrongCount,
        next_review_at: v.nextReviewAt,
        last_reviewed_at: v.lastReviewedAt,
      },
      { onConflict: "user_id,vocab_key" }
    );
    if (vError) {
      return NextResponse.json({ error: vError.message }, { status: 500 });
    }
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    schedule: s,
  });
}
