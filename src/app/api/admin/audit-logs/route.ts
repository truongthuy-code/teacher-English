import { NextResponse } from "next/server";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import { DEMO_ADMIN_AUDIT_LOGS } from "@/lib/admin/demo-preview-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function sanitizeSearch(raw: string): string {
  return raw.replace(/[,%()'"\\]/g, " ").trim().slice(0, 80);
}

export async function GET(request: Request) {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-audit-read",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { searchParams } = new URL(request.url);
  const targetType = searchParams.get("targetType") ?? "all";
  const action = searchParams.get("action") ?? "all";
  const q = sanitizeSearch(searchParams.get("q") ?? "");
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    50,
    Math.max(5, Number.parseInt(searchParams.get("pageSize") ?? "25", 10) || 25)
  );

  if (guard.mode === "demo") {
    let filtered = [...DEMO_ADMIN_AUDIT_LOGS];
    if (targetType !== "all") {
      filtered = filtered.filter((l) => l.targetType === targetType);
    }
    if (action !== "all") {
      filtered = filtered.filter((l) => l.action === action);
    }
    if (q) {
      const ql = q.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          l.actorEmail.toLowerCase().includes(ql) ||
          l.targetLabel.toLowerCase().includes(ql) ||
          l.reason.toLowerCase().includes(ql) ||
          l.action.toLowerCase().includes(ql)
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      logs: filtered.slice((page - 1) * pageSize, page * pageSize),
      pagination: {
        page,
        pageSize,
        total: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      },
    });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  let query = adminClient
    .from("admin_audit_logs")
    .select(
      "id, actor_id, actor_email, actor_role, action, target_type, target_id, target_label, reason, metadata, ip_address, created_at",
      { count: "exact" }
    );

  if (["user", "document", "ai", "system", "auth"].includes(targetType)) {
    query = query.eq("target_type", targetType);
  }
  if (action !== "all" && action.length <= 80) {
    query = query.eq("action", action);
  }
  if (q) {
    query = query.or(
      `actor_email.ilike.%${q}%,target_label.ilike.%${q}%,reason.ilike.%${q}%,action.ilike.%${q}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Không thể tải nhật ký kiểm toán." },
      { status: 500 }
    );
  }

  const rows = data ?? [];
  const total = count ?? rows.length;

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    logs: rows.map((row) => ({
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
    })),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
}
