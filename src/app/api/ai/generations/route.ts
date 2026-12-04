import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { aiLearningItemSchema } from "@/lib/ai/schemas";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const saveGenerationSchema = z.object({
  subjectId: z.string().min(1),
  lessonId: z.string().min(1),
  documentId: z.string().optional(),
  mode: z.enum(["ai", "demo"]),
  provider: z.string().default("demo"),
  model: z.string().default("demo-illustrative"),
  englishLevel: z.string().default("beginner"),
  learningGoal: z.string().default("Dạy học"),
  analysis: z.record(z.string(), z.unknown()).default({}),
  qualityReport: z.record(z.string(), z.unknown()).default({}),
  items: z.array(aiLearningItemSchema).min(1),
  sentencePatterns: z
    .array(
      z.object({
        pattern: z.string(),
        explanation: z.string().default(""),
        level: z.enum(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]),
        example: z.string().default(""),
      })
    )
    .default([]),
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
    return NextResponse.json({ mode: "demo", generations: [] });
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
    .from("ai_generations")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ mode: "supabase", generations: data ?? [] });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Always validate learning items strictly BEFORE saving anywhere
  const parsed = saveGenerationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu bài học không vượt qua bước kiểm tra hợp lệ — không lưu vào cơ sở dữ liệu.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 422 }
    );
  }

  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      mode: "demo",
      savedCount: parsed.data.items.length,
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
  const isUuid = (val?: string) =>
    Boolean(
      val &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          val
        )
    );

  const { data: genRow, error: genError } = await supabase
    .from("ai_generations")
    .insert({
      user_id: user.id,
      subject_id: isUuid(payload.subjectId) ? payload.subjectId : null,
      lesson_id: isUuid(payload.lessonId) ? payload.lessonId : null,
      document_id: isUuid(payload.documentId) ? payload.documentId : null,
      provider: payload.provider,
      model: payload.model,
      generation_mode: payload.mode,
      english_level: payload.englishLevel,
      learning_goal: payload.learningGoal,
      analysis_summary: payload.analysis,
      quality_report: payload.qualityReport,
      status: "completed",
    })
    .select("id")
    .single();

  if (genError || !genRow) {
    return NextResponse.json(
      { error: genError?.message ?? "Không thể lưu phiên tạo AI." },
      { status: 500 }
    );
  }

  const generationId = String(genRow.id);

  // Insert learning_items + vocabulary_items
  for (let i = 0; i < payload.items.length; i++) {
    const item = payload.items[i];
    const { data: insertedItem } = await supabase
      .from("learning_items")
      .insert({
        user_id: user.id,
        generation_id: generationId,
        subject_id: isUuid(payload.subjectId) ? payload.subjectId : null,
        lesson_id: isUuid(payload.lessonId) ? payload.lessonId : null,
        document_id: isUuid(payload.documentId) ? payload.documentId : null,
        english_sentence: item.english_sentence,
        vietnamese_translation: item.vietnamese_translation,
        ipa: item.ipa,
        grammar_explanation: item.grammar_explanation,
        sentence_pattern: item.sentence_pattern,
        usage_context: item.usage_context,
        teaching_context: item.teaching_context,
        level: item.level,
        difficulty: item.difficulty,
        tags: item.tags,
        source_lesson: item.source_lesson,
        source_reference: item.source_reference,
        example: item.example,
        teacher_note: item.teacher_note,
        confidence: item.confidence,
        source_relevance: item.source_relevance,
        is_favorite: item.is_favorite,
        order_index: i,
      })
      .select("id")
      .single();

    if (insertedItem?.id && item.vocabulary.length > 0) {
      await supabase.from("vocabulary_items").insert(
        item.vocabulary.map((v) => ({
          user_id: user.id,
          learning_item_id: insertedItem.id,
          word: v.word,
          ipa: v.ipa,
          vietnamese_meaning: v.vietnamese_meaning,
          word_type: v.word_type,
          example: v.example,
        }))
      );
    }
  }

  if (payload.sentencePatterns.length > 0) {
    await supabase.from("sentence_patterns").insert(
      payload.sentencePatterns.map((p) => ({
        user_id: user.id,
        generation_id: generationId,
        lesson_id: isUuid(payload.lessonId) ? payload.lessonId : null,
        pattern: p.pattern,
        explanation: p.explanation,
        level: p.level,
        example: p.example,
      }))
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    generationId,
    savedCount: payload.items.length,
  });
}
