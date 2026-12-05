import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AiUsageFeature, AiUsageStatus } from "@/types";

export interface AiUsageLogInput {
  userId: string | null;
  feature: AiUsageFeature;
  provider: string;
  model: string;
  runtimeMode: "ai" | "demo";
  status: AiUsageStatus;
  latencyMs: number;
  inputChars?: number;
  outputItemsCount?: number;
  errorMessage?: string | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Non-blocking AI telemetry logger for `public.ai_usage_logs`.
 * - Strictly stores metadata/metrics ONLY (never stores teacher prompts or lesson text).
 * - Silently no-ops when `SUPABASE_SERVICE_ROLE_KEY` is absent (zero overhead in Demo mode).
 * - Never throws or delays teacher AI responses.
 */
export function logAiUsageEvent(input: AiUsageLogInput): void {
  const adminClient = createSupabaseAdminClient();
  if (!adminClient) return;

  const normalizedUserId =
    input.userId && UUID_REGEX.test(input.userId) ? input.userId : null;

  void (async () => {
    try {
      await adminClient.from("ai_usage_logs").insert({
        user_id: normalizedUserId,
        feature: input.feature,
        provider: input.provider.slice(0, 60),
        model: input.model.slice(0, 100),
        runtime_mode: input.runtimeMode,
        status: input.status,
        latency_ms: Math.max(0, Math.round(input.latencyMs)),
        input_chars: Math.max(0, Math.round(input.inputChars ?? 0)),
        output_items_count: Math.max(0, Math.round(input.outputItemsCount ?? 0)),
        error_message: input.errorMessage
          ? input.errorMessage.slice(0, 400)
          : null,
      });
    } catch {
      // Telemetry must never break teacher workflows
    }
  })();
}
