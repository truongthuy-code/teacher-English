import { NextResponse } from "next/server";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import { buildDemoOverview } from "@/lib/admin/demo-preview-data";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";
import {
  createSupabaseAdminClient,
  getSupabaseAdminStatus,
} from "@/lib/supabase/admin";

function buildLast14DayDates(): string[] {
  const days: string[] = [];
  const now = new Date();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export async function GET() {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-overview",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const aiInfo = getSafeAiRuntimeInfo();
  const dbStatus = getSupabaseAdminStatus();

  if (guard.mode === "demo") {
    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      actor: guard.actor,
      environment: {
        authMode: "demo",
        supabaseConfigured: dbStatus.supabaseConfigured,
        serviceRoleConfigured: dbStatus.serviceRoleConfigured,
        aiConfigured: aiInfo.configured,
        aiProvider: aiInfo.provider,
        aiModel: aiInfo.model,
      },
      overview: buildDemoOverview(),
    });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const nowMs = Date.now();
  const cutoff7d = new Date(nowMs - 7 * 24 * 60 * 60 * 1000).toISOString();
  const cutoff30d = new Date(nowMs - 30 * 24 * 60 * 60 * 1000).toISOString();
  const cutoff14d = new Date(nowMs - 14 * 24 * 60 * 60 * 1000).toISOString();

  // Strictly aggregate metadata & counts — NEVER reads private teacher text/notes/transcripts
  const [
    profilesRes,
    subjectsCountRes,
    lessonsCountRes,
    documentsRes,
    aiGenRes,
    speakingCountRes,
    scriptsCountRes,
    aiLogsRes,
    auditLogsRes,
  ] = await Promise.all([
    adminClient
      .from("profiles")
      .select("role, account_status, onboarding_completed, created_at"),
    adminClient.from("subjects").select("id", { count: "exact", head: true }),
    adminClient.from("lessons").select("id", { count: "exact", head: true }),
    adminClient.from("documents").select("file_size, processing_status"),
    adminClient.from("ai_generations").select("status"),
    adminClient.from("speaking_sessions").select("id", { count: "exact", head: true }),
    adminClient.from("teaching_scripts").select("id", { count: "exact", head: true }),
    adminClient
      .from("ai_usage_logs")
      .select("status")
      .gte("created_at", cutoff14d),
    adminClient
      .from("admin_audit_logs")
      .select("id, actor_id, actor_email, actor_role, action, target_type, target_id, target_label, reason, metadata, ip_address, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (profilesRes.error) {
    return NextResponse.json(
      { error: "Không thể tải tổng quan tài khoản từ cơ sở dữ liệu." },
      { status: 500 }
    );
  }

  const profiles = profilesRes.data ?? [];
  const docs = documentsRes.data ?? [];
  const aiGens = aiGenRes.data ?? [];
  const aiLogs = aiLogsRes.data ?? [];

  const signupMap = new Map<string, number>();
  const last14Days = buildLast14DayDates();
  for (const day of last14Days) {
    signupMap.set(day, 0);
  }

  let active = 0;
  let suspended = 0;
  let disabled = 0;
  let onboarded = 0;
  let superAdmins = 0;
  let admins = 0;
  let teachers = 0;
  let newLast7Days = 0;
  let newLast30Days = 0;

  for (const row of profiles) {
    const status = (row.account_status ?? "active") as string;
    const role = (row.role ?? "teacher") as string;
    const createdAt = String(row.created_at ?? "");

    if (status === "active") active += 1;
    else if (status === "suspended") suspended += 1;
    else if (status === "disabled") disabled += 1;

    if (row.onboarding_completed) onboarded += 1;

    if (role === "super_admin") superAdmins += 1;
    else if (role === "admin") admins += 1;
    else teachers += 1;

    if (createdAt >= cutoff7d) newLast7Days += 1;
    if (createdAt >= cutoff30d) newLast30Days += 1;

    const dayKey = createdAt.slice(0, 10);
    if (signupMap.has(dayKey)) {
      signupMap.set(dayKey, (signupMap.get(dayKey) ?? 0) + 1);
    }
  }

  let totalStorageBytes = 0;
  let failedDocuments = 0;
  for (const doc of docs) {
    totalStorageBytes += Number(doc.file_size ?? 0);
    if (doc.processing_status === "failed") failedDocuments += 1;
  }

  const failedGenerations = aiGens.filter((g) => g.status === "failed").length;
  const failedUsageLogsLast14d = aiLogs.filter((l) => l.status === "failed").length;

  const recentAuditLogs = (auditLogsRes.data ?? []).map((row) => ({
    id: String(row.id),
    actorId: row.actor_id ? String(row.actor_id) : null,
    actorEmail: String(row.actor_email ?? ""),
    actorRole: String(row.actor_role ?? "super_admin"),
    action: String(row.action ?? ""),
    targetType: String(row.target_type ?? "system"),
    targetId: row.target_id ? String(row.target_id) : null,
    targetLabel: String(row.target_label ?? ""),
    reason: String(row.reason ?? ""),
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    ipAddress: String(row.ip_address ?? ""),
    createdAt: String(row.created_at ?? ""),
  }));

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    actor: guard.actor,
    environment: {
      authMode: "supabase",
      supabaseConfigured: dbStatus.supabaseConfigured,
      serviceRoleConfigured: dbStatus.serviceRoleConfigured,
      aiConfigured: aiInfo.configured,
      aiProvider: aiInfo.provider,
      aiModel: aiInfo.model,
    },
    overview: {
      users: {
        total: profiles.length,
        active,
        suspended,
        disabled,
        onboarded,
        superAdmins,
        admins,
        teachers,
        newLast7Days,
        newLast30Days,
      },
      content: {
        totalSubjects: subjectsCountRes.count ?? 0,
        totalLessons: lessonsCountRes.count ?? 0,
        totalDocuments: docs.length,
        failedDocuments,
        totalStorageBytes,
      },
      ai: {
        totalGenerations: aiGens.length,
        failedGenerations,
        totalSpeakingSessions: speakingCountRes.count ?? 0,
        totalTeachingScripts: scriptsCountRes.count ?? 0,
        usageLogsLast14d: aiLogs.length,
        failedUsageLogsLast14d,
      },
      dailySignups14d: last14Days.map((date) => ({
        date,
        count: signupMap.get(date) ?? 0,
      })),
      recentAuditLogs,
    },
  });
}
