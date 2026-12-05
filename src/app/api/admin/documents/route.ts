import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAdminAuditLog } from "@/lib/admin/audit-log";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import { DEMO_ADMIN_DOCUMENTS } from "@/lib/admin/demo-preview-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const deleteDocSchema = z.object({
  documentId: z.string().regex(UUID_REGEX, "Mã tài liệu không hợp lệ."),
  reason: z.string().trim().min(5, "Vui lòng nhập lý do xóa tối thiểu 5 ký tự.").max(400),
});

export async function GET(request: Request) {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-docs-read",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { searchParams } = new URL(request.url);
  const fileType = searchParams.get("fileType") ?? "all";
  const status = searchParams.get("status") ?? "all";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    50,
    Math.max(5, Number.parseInt(searchParams.get("pageSize") ?? "20", 10) || 20)
  );

  if (guard.mode === "demo") {
    let filtered = [...DEMO_ADMIN_DOCUMENTS];
    if (fileType !== "all") {
      filtered = filtered.filter((d) => d.fileType === fileType);
    }
    if (status !== "all") {
      filtered = filtered.filter((d) => d.processingStatus === status);
    }
    const totalBytes = DEMO_ADMIN_DOCUMENTS.reduce((s, d) => s + d.fileSize, 0);
    const byType: Record<string, number> = {};
    for (const d of DEMO_ADMIN_DOCUMENTS) {
      byType[d.fileType] = (byType[d.fileType] ?? 0) + 1;
    }

    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      summary: {
        totalDocuments: DEMO_ADMIN_DOCUMENTS.length,
        failedDocuments: DEMO_ADMIN_DOCUMENTS.filter(
          (d) => d.processingStatus === "failed"
        ).length,
        totalStorageBytes: totalBytes,
        byType,
      },
      documents: filtered.slice((page - 1) * pageSize, page * pageSize),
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

  // Strictly metadata columns — NEVER selects `extracted_text` or `summary`
  let query = adminClient
    .from("documents")
    .select(
      "id, user_id, file_name, file_type, file_size, processing_status, error_message, created_at",
      { count: "exact" }
    );

  if (
    ["PDF", "DOCX", "PPTX", "TXT", "JPG", "PNG", "WEBP"].includes(fileType)
  ) {
    query = query.eq("file_type", fileType);
  }
  if (["uploaded", "processing", "completed", "failed"].includes(status)) {
    query = query.eq("processing_status", status);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const [pagedRes, allSummaryRes] = await Promise.all([
    query.order("created_at", { ascending: false }).range(from, to),
    adminClient.from("documents").select("file_type, file_size, processing_status"),
  ]);

  if (pagedRes.error) {
    return NextResponse.json(
      { error: "Không thể tải metadata tài liệu." },
      { status: 500 }
    );
  }

  const rows = pagedRes.data ?? [];
  const ownerIds = Array.from(new Set(rows.map((r) => String(r.user_id))));
  const emailByUser = new Map<string, string>();
  if (ownerIds.length > 0) {
    const { data: owners } = await adminClient
      .from("profiles")
      .select("id, email")
      .in("id", ownerIds);
    for (const o of owners ?? []) {
      emailByUser.set(String(o.id), String(o.email ?? ""));
    }
  }

  const allDocs = allSummaryRes.data ?? [];
  let totalStorageBytes = 0;
  let failedDocuments = 0;
  const byType: Record<string, number> = {};
  for (const d of allDocs) {
    totalStorageBytes += Number(d.file_size ?? 0);
    if (d.processing_status === "failed") failedDocuments += 1;
    const t = String(d.file_type ?? "OTHER");
    byType[t] = (byType[t] ?? 0) + 1;
  }

  const total = pagedRes.count ?? rows.length;

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    summary: {
      totalDocuments: allDocs.length,
      failedDocuments,
      totalStorageBytes,
      byType,
    },
    documents: rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      userEmail: emailByUser.get(String(r.user_id)) ?? "",
      fileName: String(r.file_name ?? ""),
      fileType: String(r.file_type ?? ""),
      fileSize: Number(r.file_size ?? 0),
      processingStatus: String(r.processing_status ?? "uploaded"),
      errorMessage: r.error_message ? String(r.error_message) : null,
      createdAt: String(r.created_at ?? ""),
    })),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
}

export async function DELETE(request: Request) {
  const guard = await requireSuperAdmin({
    requireWritable: true,
    requireServiceRole: true,
    request,
    rateLimitBucket: "admin-docs-delete",
    maxRequestsPer5Min: 20,
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON không hợp lệ." }, { status: 400 });
  }

  const parsed = deleteDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Thông tin xóa tài liệu không hợp lệ.",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data: doc, error: findErr } = await adminClient
    .from("documents")
    .select("id, user_id, file_name, storage_path, file_size")
    .eq("id", parsed.data.documentId)
    .maybeSingle();

  if (findErr || !doc) {
    return NextResponse.json({ error: "Không tìm thấy tài liệu." }, { status: 404 });
  }

  if (doc.storage_path) {
    await adminClient.storage
      .from("teacher-documents")
      .remove([String(doc.storage_path)]);
  }

  const { error: deleteErr } = await adminClient
    .from("documents")
    .delete()
    .eq("id", parsed.data.documentId);

  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 500 });
  }

  await recordAdminAuditLog({
    actorId: guard.actor.id,
    actorEmail: guard.actor.email,
    actorRole: guard.actor.role,
    action: "document.delete",
    targetType: "document",
    targetId: String(doc.id),
    targetLabel: String(doc.file_name ?? ""),
    reason: parsed.data.reason,
    metadata: {
      ownerUserId: String(doc.user_id),
      fileSize: Number(doc.file_size ?? 0),
    },
    request,
  });

  return NextResponse.json({ ok: true, deletedDocumentId: doc.id });
}
