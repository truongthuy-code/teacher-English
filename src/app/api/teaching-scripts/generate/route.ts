import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
import { generateScriptRequestSchema } from "@/lib/ai/teaching-script/schemas";
import { generateTeachingScriptOnServer } from "@/lib/ai/teaching-script/script-service";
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
      ? `demo-script:${val}`
      : null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? `script:${user.id}` : null;
}

export async function POST(request: Request) {
  const authKey = await resolveAuthKey();
  if (!authKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkSpeakingRateLimit(authKey, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn tạo kịch bản (${limit.limit} lần / 10 phút). Thử lại sau ${limit.retryAfterSeconds} giây.`,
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

  const parsed = generateScriptRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu thiết lập tạo kịch bản không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const userId = authKey.startsWith("script:") ? authKey.slice(7) : null;

  try {
    const output = await generateTeachingScriptOnServer(parsed.data);
    logAiUsageEvent({
      userId,
      feature: "teaching_script",
      provider: output.provider,
      model: output.model,
      runtimeMode: output.runtimeMode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: (parsed.data.sourceText ?? "").length,
      outputItemsCount: output.lines.length,
    });
    return NextResponse.json({
      ok: true,
      ...output,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể tạo kịch bản giảng dạy.";
    logAiUsageEvent({
      userId,
      feature: "teaching_script",
      provider: "ai",
      model: "",
      runtimeMode: "ai",
      status: "failed",
      latencyMs: Date.now() - startedAt,
      inputChars: (parsed.data.sourceText ?? "").length,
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
