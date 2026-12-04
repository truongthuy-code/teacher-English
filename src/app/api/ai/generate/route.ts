import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { aiLessonGeneratorService } from "@/lib/ai/lesson-generator-service";
import { AI_GENERATOR_GOALS } from "@/lib/ai/schemas";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const levelEnum = z.enum(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]);

const generateBodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
    subjectName: z.string().min(1),
    lessonTitle: z.string().min(1),
    sourceReference: z.string().default("Giáo án tải lên"),
    sourceText: z.string().default(""),
    englishLevel: z.string().default("beginner"),
    learningGoal: z.enum(AI_GENERATOR_GOALS).default("Dạy học"),
    selectedLevels: z.array(levelEnum).min(1),
    levelCounts: z
      .object({
        CORE: z.number().int().min(1).max(25),
        EXPANSION_1: z.number().int().min(1).max(25),
        EXPANSION_2: z.number().int().min(1).max(25),
        EXPANSION_3: z.number().int().min(1).max(25),
      })
      .partial()
      .default({}),
  }),
  z.object({
    action: z.enum(["regenerate-item", "generate-more"]),
    subjectName: z.string().min(1),
    lessonTitle: z.string().min(1),
    sourceReference: z.string().default("Giáo án tải lên"),
    sourceText: z.string().default(""),
    englishLevel: z.string().default("beginner"),
    learningGoal: z.enum(AI_GENERATOR_GOALS).default("Dạy học"),
    level: levelEnum,
    count: z.number().int().min(1).max(10).default(1),
    existingSentences: z.array(z.string()).default([]),
  }),
]);

async function checkAuthorized(): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return false;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  }
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding";
}

export async function POST(request: Request) {
  const authorized = await checkAuthorized();
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Payload JSON không hợp lệ." },
      { status: 400 }
    );
  }

  const parsed = generateBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu cấu hình tạo bài học không hợp lệ.",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.action === "generate") {
      const result = await aiLessonGeneratorService.generateLesson({
        subjectName: parsed.data.subjectName,
        lessonTitle: parsed.data.lessonTitle,
        sourceReference: parsed.data.sourceReference,
        sourceText: parsed.data.sourceText,
        englishLevel: parsed.data.englishLevel,
        learningGoal: parsed.data.learningGoal,
        selectedLevels: parsed.data.selectedLevels,
        levelCounts: parsed.data.levelCounts,
      });
      return NextResponse.json({ ok: true, result });
    }

    const extra = await aiLessonGeneratorService.generateMoreOrRegenerate({
      subjectName: parsed.data.subjectName,
      lessonTitle: parsed.data.lessonTitle,
      sourceReference: parsed.data.sourceReference,
      sourceText: parsed.data.sourceText,
      englishLevel: parsed.data.englishLevel,
      learningGoal: parsed.data.learningGoal,
      level: parsed.data.level,
      count: parsed.data.action === "regenerate-item" ? 1 : parsed.data.count,
      existingSentences: parsed.data.existingSentences,
    });
    return NextResponse.json({ ok: true, ...extra });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Đã xảy ra lỗi khi gọi AI Lesson Generator.";
    return NextResponse.json({ ok: false, error: message }, { status: 422 });
  }
}
