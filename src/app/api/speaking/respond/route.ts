import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
import { speakingRespondRequestSchema } from "@/lib/ai/speaking/schemas";
import { generateSpeakingTurn } from "@/lib/ai/speaking/speaking-service";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function resolveAuthenticatedKey(): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const val = store.get(DEMO_SESSION_COOKIE)?.value;
    if (val === "authenticated" || val === "onboarding") {
      return `demo:${val}`;
    }
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? `user:${user.id}` : null;
}

export async function POST(request: Request) {
  const userKey = await resolveAuthenticatedKey();
  if (!userKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Server-side usage limit (25 turns / 10 minutes per teacher)
  const limitStatus = checkSpeakingRateLimit(userKey, 25, 10 * 60 * 1000);
  if (!limitStatus.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn ${limitStatus.limit} lượt luyện nói trong 10 phút. Vui lòng nghỉ ngắn ${limitStatus.retryAfterSeconds} giây rồi tiếp tục.`,
        retryAfterSeconds: limitStatus.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limitStatus.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = speakingRespondRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu hội thoại luyện nói không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const userId = userKey.startsWith("user:") ? userKey.slice(5) : null;

  try {
    const result = await generateSpeakingTurn(parsed.data);
    logAiUsageEvent({
      userId,
      feature: "speaking",
      provider: result.provider,
      model: result.model,
      runtimeMode: result.runtimeMode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: (parsed.data.userMessage ?? "").length,
      outputItemsCount: 1,
    });
    return NextResponse.json({
      ok: true,
      runtimeMode: result.runtimeMode,
      provider: result.provider,
      model: result.model,
      notice: result.notice,
      rateLimit: {
        remaining: limitStatus.remaining,
        limit: limitStatus.limit,
      },
      turn: result.turn,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể xử lý phản hồi luyện nói từ AI.";
    logAiUsageEvent({
      userId,
      feature: "speaking",
      provider: "ai",
      model: "",
      runtimeMode: "ai",
      status: "failed",
      latencyMs: Date.now() - startedAt,
      inputChars: (parsed.data.userMessage ?? "").length,
      errorMessage: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
