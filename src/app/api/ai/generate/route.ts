import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";
import { aiLessonGeneratorService } from "@/lib/ai/lesson-generator-service";
import { AI_GENERATOR_GOALS } from "@/lib/ai/schemas";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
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
    sourceReference: z
      .string()
      .default("Giáo án tải lên")
      .transform((s) => s.slice(0, 240)),
    sourceText: z
      .string()
      .max(150_000)
      .default("")
      .transform((s) => s.slice(0, 24_000)),
    englishLevel: z.string().default("beginner"),
    learningGoal: z.enum(AI_GENERATOR_GOALS).default("Dạy học"),
    selectedLevels: z.array(levelEnum).min(1),
    levelCounts: z
      .object({
        CORE: z.coerce.number().int().min(1).max(25),
        EXPANSION_1: z.coerce.number().int().min(1).max(25),
        EXPANSION_2: z.coerce.number().int().min(1).max(25),
        EXPANSION_3: z.coerce.number().int().min(1).max(25),
      })
      .partial()
      .default({}),
  }),
  z.object({
    action: z.enum(["regenerate-item", "generate-more"]),
    subjectName: z.string().min(1),
    lessonTitle: z.string().min(1),
    sourceReference: z
      .string()
      .default("Giáo án tải lên")
      .transform((s) => s.slice(0, 240)),
    sourceText: z
      .string()
      .max(150_000)
      .default("")
      .transform((s) => s.slice(0, 24_000)),
    englishLevel: z.string().default("beginner"),
    learningGoal: z.enum(AI_GENERATOR_GOALS).default("Dạy học"),
    level: levelEnum,
    count: z.coerce.number().int().min(1).max(10).default(1),
    existingSentences: z.array(z.string()).default([]),
  }),
]);

async function resolveAuthorizedKey(): Promise<string | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? `ai-gen:${user.id}` : null;
  }
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding"
    ? `ai-gen-demo:${val}`
    : null;
}

export async function POST(request: Request) {
  const authKey = await resolveAuthorizedKey();
  if (!authKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkSpeakingRateLimit(authKey, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn tạo bài AI (${limit.limit} lượt / 10 phút). Thử lại sau ${limit.retryAfterSeconds} giây.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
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

  const startedAt = Date.now();
  const userId = authKey.startsWith("ai-gen:") ? authKey.slice(7) : null;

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
      logAiUsageEvent({
        userId,
        feature: "lesson_generator",
        provider: result.provider,
        model: result.model,
        runtimeMode: result.mode,
        status: "success",
        latencyMs: Date.now() - startedAt,
        inputChars: parsed.data.sourceText.length,
        outputItemsCount: result.items.length,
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
    const aiInfo = getSafeAiRuntimeInfo();
    logAiUsageEvent({
      userId,
      feature: "lesson_generator",
      provider: extra.mode === "ai" ? aiInfo.provider : "demo",
      model: extra.mode === "ai" ? aiInfo.model : "demo-illustrative",
      runtimeMode: extra.mode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.sourceText.length,
      outputItemsCount: extra.items.length,
    });
    return NextResponse.json({ ok: true, ...extra });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Đã xảy ra lỗi khi gọi AI Lesson Generator.";
    logAiUsageEvent({
      userId,
      feature: "lesson_generator",
      provider: "ai",
      model: "",
      runtimeMode: "ai",
      status: "failed",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.sourceText.length,
      errorMessage: message,
    });
    return NextResponse.json({ ok: false, error: message }, { status: 422 });
  }
}
