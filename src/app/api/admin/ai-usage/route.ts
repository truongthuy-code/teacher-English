import { NextResponse } from "next/server";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import { DEMO_ADMIN_AI_LOGS } from "@/lib/admin/demo-preview-data";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-ai-usage",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { searchParams } = new URL(request.url);
  const days = Math.min(90, Math.max(1, Number.parseInt(searchParams.get("days") ?? "14", 10) || 14));
  const aiInfo = getSafeAiRuntimeInfo();

  if (guard.mode === "demo") {
    const avgLatency =
      DEMO_ADMIN_AI_LOGS.length > 0
        ? Math.round(
            DEMO_ADMIN_AI_LOGS.reduce((s, l) => s + l.latencyMs, 0) /
              DEMO_ADMIN_AI_LOGS.length
          )
        : 0;

    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      days,
      runtime: aiInfo,
      summary: {
        totalCalls: DEMO_ADMIN_AI_LOGS.length,
        successCalls: DEMO_ADMIN_AI_LOGS.filter((l) => l.status === "success").length,
        failedCalls: DEMO_ADMIN_AI_LOGS.filter((l) => l.status === "failed").length,
        rateLimitedCalls: DEMO_ADMIN_AI_LOGS.filter((l) => l.status === "rate_limited").length,
        avgLatencyMs: avgLatency,
        byFeature: {
          lesson_generator: 1,
          speaking: 1,
          teaching_script: 1,
          teaching_coach: 0,
        },
        byMode: {
          ai: 0,
          demo: DEMO_ADMIN_AI_LOGS.length,
        },
      },
      recentLogs: DEMO_ADMIN_AI_LOGS,
      recentErrors: [],
    });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const [logsRes, errorsRes] = await Promise.all([
    adminClient
      .from("ai_usage_logs")
      .select(
        "id, user_id, feature, provider, model, runtime_mode, status, latency_ms, input_chars, output_items_count, error_message, created_at"
      )
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .limit(200),
    adminClient
      .from("ai_usage_logs")
      .select(
        "id, user_id, feature, provider, model, runtime_mode, status, latency_ms, error_message, created_at"
      )
      .eq("status", "failed")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  if (logsRes.error) {
    return NextResponse.json(
      { error: "Không thể tải dữ liệu giám sát AI." },
      { status: 500 }
    );
  }

  const logs = logsRes.data ?? [];
  const byFeature: Record<string, number> = {
    lesson_generator: 0,
    speaking: 0,
    teaching_script: 0,
    teaching_coach: 0,
  };
  const byMode: Record<string, number> = { ai: 0, demo: 0 };

  let successCalls = 0;
  let failedCalls = 0;
  let rateLimitedCalls = 0;
  let totalLatency = 0;

  for (const row of logs) {
    const status = String(row.status ?? "success");
    if (status === "success") successCalls += 1;
    else if (status === "failed") failedCalls += 1;
    else if (status === "rate_limited") rateLimitedCalls += 1;

    const feature = String(row.feature ?? "");
    if (feature in byFeature) {
      byFeature[feature] += 1;
    }

    const rMode = row.runtime_mode === "ai" ? "ai" : "demo";
    byMode[rMode] += 1;

    totalLatency += Number(row.latency_ms ?? 0);
  }

  const mapRow = (row: Record<string, unknown>) => ({
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : null,
    feature: String(row.feature ?? "lesson_generator"),
    provider: String(row.provider ?? "demo"),
    model: String(row.model ?? ""),
    runtimeMode: row.runtime_mode === "ai" ? "ai" : "demo",
    status: String(row.status ?? "success"),
    latencyMs: Number(row.latency_ms ?? 0),
    inputChars: Number(row.input_chars ?? 0),
    outputItemsCount: Number(row.output_items_count ?? 0),
    errorMessage: row.error_message ? String(row.error_message) : null,
    createdAt: String(row.created_at ?? ""),
  });

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    days,
    runtime: aiInfo,
    summary: {
      totalCalls: logs.length,
      successCalls,
      failedCalls,
      rateLimitedCalls,
      avgLatencyMs: logs.length > 0 ? Math.round(totalLatency / logs.length) : 0,
      byFeature,
      byMode,
    },
    recentLogs: logs.slice(0, 50).map((r) => mapRow(r as Record<string, unknown>)),
    recentErrors: (errorsRes.data ?? []).map((r) => mapRow(r as Record<string, unknown>)),
  });
}
