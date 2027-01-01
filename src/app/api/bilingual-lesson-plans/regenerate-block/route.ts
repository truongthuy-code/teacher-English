import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import { regenerateBlockRequestSchema } from "@/lib/ai/bilingual-lesson/schemas";
import { regenerateBilingualBlockOnServer } from "@/lib/ai/bilingual-lesson/service";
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
      ? `demo-bilingual-block:${val}`
      : null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? `bilingual-block:${user.id}` : null;
}

export async function POST(request: Request) {
  const authKey = await resolveAuthKey();
  if (!authKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkSpeakingRateLimit(authKey, 30, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn dịch lại từng mục (${limit.limit} lần / 10 phút). Thử lại sau ${limit.retryAfterSeconds} giây.`,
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

  const parsed = regenerateBlockRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu mục cần dịch lại không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const userId = authKey.startsWith("bilingual-block:")
    ? authKey.slice(16)
    : null;

  try {
    const result = await regenerateBilingualBlockOnServer(parsed.data);
    logAiUsageEvent({
      userId,
      feature: "bilingual_lesson_plan",
      provider: result.provider,
      model: result.model,
      runtimeMode: result.runtimeMode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: parsed.data.vietnamese.length,
      outputItemsCount: 1,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể dịch lại mục này.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
