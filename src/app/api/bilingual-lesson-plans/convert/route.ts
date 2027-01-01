import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import { convertBilingualPlanRequestSchema } from "@/lib/ai/bilingual-lesson/schemas";
import { convertLessonPlanToBilingualOnServer } from "@/lib/ai/bilingual-lesson/service";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

async function resolveAuthKey(): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const val = store.get(DEMO_SESSION_COOKIE)?.value;
    return val === "authenticated" || val === "onboarding"
      ? `demo-bilingual:${val}`
      : null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? `bilingual:${user.id}` : null;
}

export async function POST(request: Request) {
  const authKey = await resolveAuthKey();
  if (!authKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkSpeakingRateLimit(authKey, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn chuyển đổi giáo án song ngữ (${limit.limit} lần / 10 phút). Thử lại sau ${limit.retryAfterSeconds} giây.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = convertBilingualPlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu chuyển đổi giáo án song ngữ không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const userId = authKey.startsWith("bilingual:") ? authKey.slice(10) : null;

  try {
    const output = await convertLessonPlanToBilingualOnServer(parsed.data);
    logAiUsageEvent({
      userId,
      feature: "bilingual_lesson_plan",
      provider: output.provider,
      model: output.model,
      runtimeMode: output.runtimeMode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.sourceText.length,
      outputItemsCount: output.blocks.length,
    });
    return NextResponse.json({ ok: true, ...output });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể chuyển đổi giáo án sang song ngữ.";
    logAiUsageEvent({
      userId,
      feature: "bilingual_lesson_plan",
      provider: "ai",
      model: "",
      runtimeMode: "ai",
      status: "failed",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.sourceText.length,
      errorMessage: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
