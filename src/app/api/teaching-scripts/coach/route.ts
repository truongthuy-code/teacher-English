import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
import { coachRequestSchema } from "@/lib/ai/teaching-script/schemas";
import { runTeachingCoachOnServer } from "@/lib/ai/teaching-script/script-service";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function resolveAuthKey(): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const val = store.get(DEMO_SESSION_COOKIE)?.value;
    return val === "authenticated" || val === "onboarding"
      ? `demo-coach:${val}`
      : null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? `coach:${user.id}` : null;
}

export async function POST(request: Request) {
  const authKey = await resolveAuthKey();
  if (!authKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkSpeakingRateLimit(authKey, 25, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn AI Teaching Coach (${limit.limit} lượt / 10 phút). Thử lại sau ${limit.retryAfterSeconds} giây.`,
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

  const parsed = coachRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu thực hành giảng dạy không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const userId = authKey.startsWith("coach:") ? authKey.slice(6) : null;

  try {
    const result = await runTeachingCoachOnServer(parsed.data);
    logAiUsageEvent({
      userId,
      feature: "teaching_coach",
      provider: result.provider,
      model: result.model,
      runtimeMode: result.runtimeMode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.transcript.length,
      outputItemsCount: 1,
    });
    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể nhận xét phần tập giảng.";
    logAiUsageEvent({
      userId,
      feature: "teaching_coach",
      provider: "ai",
      model: "",
      runtimeMode: "ai",
      status: "failed",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.transcript.length,
      errorMessage: message,
    });
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}
