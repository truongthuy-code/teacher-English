import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAdminAuditLog } from "@/lib/admin/audit-log";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import {
  DEMO_ADMIN_AUDIT_LOGS,
  DEMO_ADMIN_USERS,
} from "@/lib/admin/demo-preview-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getPublicSiteUrl } from "@/lib/supabase/config";
import type { AccountStatus, UserRole } from "@/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const patchUserSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().min(3, "Vui lòng nhập lý do khóa tối thiểu 3 ký tự.").max(400),
  }),
  z.object({
    action: z.literal("disable"),
    reason: z.string().trim().min(3, "Vui lòng nhập lý do vô hiệu hóa tối thiểu 3 ký tự.").max(400),
  }),
  z.object({
    action: z.literal("activate"),
    reason: z.string().trim().max(400).optional(),
  }),
  z.object({
    action: z.literal("update_role"),
    role: z.enum(["teacher", "admin", "super_admin"]),
    reason: z.string().trim().min(3, "Vui lòng nhập lý do thay đổi vai trò.").max(400),
    confirmEmail: z.string().trim().optional(),
  }),
  z.object({
    action: z.literal("update_notes"),
    adminNotes: z.string().max(2000),
  }),
  z.object({
    action: z.literal("send_password_reset"),
    reason: z.string().trim().max(400).optional(),
  }),
]);

const deleteUserSchema = z.object({
  confirmEmail: z.string().trim().email("Vui lòng nhập đúng email để xác nhận xóa."),
  reason: z.string().trim().min(5, "Vui lòng nhập lý do xóa tối thiểu 5 ký tự.").max(400),
});

interface RouteContext {
  params: Promise<{ userId: string }>;
}

async function countOtherActiveSuperAdmins(
  adminClient: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  excludeUserId: string
): Promise<number> {
  const { count } = await adminClient
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin")
    .eq("account_status", "active")
    .neq("id", excludeUserId);
  return count ?? 0;
}

export async function GET(_request: Request, context: RouteContext) {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-user-detail",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { userId } = await context.params;

  if (guard.mode === "demo") {
    const found = DEMO_ADMIN_USERS.find((u) => u.id === userId);
    if (!found) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản mẫu." }, { status: 404 });
    }
    const relatedLogs = DEMO_ADMIN_AUDIT_LOGS.filter(
      (l) => l.targetId === userId || l.actorId === userId
    );
    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      user: {
        ...found,
        storageBytesUsed: found.stats.documentsCount * 1_850_000,
        quizAttemptsCount: found.stats.lessonsCount,
        speakingSessionsCount: Math.max(1, Math.floor(found.stats.lessonsCount / 2)),
        teachingScriptsCount: Math.max(1, Math.floor(found.stats.documentsCount / 2)),
      },
      recentAuditLogs: relatedLogs,
    });
  }

  if (!UUID_REGEX.test(userId)) {
    return NextResponse.json({ error: "Mã người dùng không hợp lệ." }, { status: 400 });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data: profile, error } = await adminClient
    .from("profiles")
    .select(
      "id, email, display_name, full_name, school_name, education_level, english_level, role, account_status, is_protected_root, onboarding_completed, suspended_at, suspended_reason, admin_notes, last_active_at, created_at"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !profile) {
    return NextResponse.json({ error: "Không tìm thấy tài khoản." }, { status: 404 });
  }

  // Strictly metadata & aggregate counts — NEVER leaks teacher private documents/notes/chats
  const [
    authRes,
    subjectsRes,
    lessonsRes,
    docsRes,
    aiGenRes,
    learnedRes,
    quizRes,
    speakingRes,
    scriptsRes,
    auditRes,
  ] = await Promise.all([
    adminClient.auth.admin.getUserById(userId),
    adminClient.from("subjects").select("id", { count: "exact", head: true }).eq("user_id", userId),
    adminClient.from("lessons").select("id", { count: "exact", head: true }).eq("user_id", userId),
    adminClient.from("documents").select("file_size").eq("user_id", userId),
    adminClient.from("ai_generations").select("id", { count: "exact", head: true }).eq("user_id", userId),
    adminClient
      .from("sentence_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "known"),
    adminClient.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("user_id", userId),
    adminClient.from("speaking_sessions").select("id", { count: "exact", head: true }).eq("user_id", userId),
    adminClient.from("teaching_scripts").select("id", { count: "exact", head: true }).eq("user_id", userId),
    adminClient
      .from("admin_audit_logs")
      .select("id, actor_id, actor_email, actor_role, action, target_type, target_id, target_label, reason, metadata, ip_address, created_at")
      .eq("target_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const docs = docsRes.data ?? [];
  const storageBytesUsed = docs.reduce((sum, d) => sum + Number(d.file_size ?? 0), 0);
  const authUser = authRes.data?.user;

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    user: {
      id: String(profile.id),
      email: String(profile.email ?? authUser?.email ?? ""),
      displayName: String(profile.display_name || profile.full_name || "Giáo viên"),
      fullName: String(profile.full_name || profile.display_name || "Giáo viên"),
      schoolName: String(profile.school_name ?? ""),
      educationLevel: String(profile.education_level ?? "THPT"),
      englishLevel: String(profile.english_level ?? "beginner"),
      role: (profile.role ?? "teacher") as UserRole,
      accountStatus: (profile.account_status ?? "active") as AccountStatus,
      isProtectedRoot: Boolean(profile.is_protected_root),
      onboardingCompleted: Boolean(profile.onboarding_completed),
      emailVerified: Boolean(authUser?.email_confirmed_at),
      suspendedAt: profile.suspended_at ? String(profile.suspended_at) : null,
      suspendedReason: String(profile.suspended_reason ?? ""),
      adminNotes: String(profile.admin_notes ?? ""),
      lastActiveAt: profile.last_active_at ? String(profile.last_active_at) : null,
      lastSignInAt: authUser?.last_sign_in_at ?? null,
      createdAt: String(profile.created_at ?? ""),
      storageBytesUsed,
      quizAttemptsCount: quizRes.count ?? 0,
      speakingSessionsCount: speakingRes.count ?? 0,
      teachingScriptsCount: scriptsRes.count ?? 0,
      stats: {
        subjectsCount: subjectsRes.count ?? 0,
        lessonsCount: lessonsRes.count ?? 0,
        documentsCount: docs.length,
        aiGenerationsCount: aiGenRes.count ?? 0,
        learnedSentencesCount: learnedRes.count ?? 0,
      },
    },
    recentAuditLogs: (auditRes.data ?? []).map((row) => ({
      id: String(row.id),
      actorId: row.actor_id ? String(row.actor_id) : null,
      actorEmail: String(row.actor_email ?? ""),
      actorRole: String(row.actor_role ?? "super_admin"),
      action: String(row.action ?? ""),
      targetType: String(row.target_type ?? "user"),
      targetId: row.target_id ? String(row.target_id) : null,
      targetLabel: String(row.target_label ?? ""),
      reason: String(row.reason ?? ""),
      metadata: (row.metadata as Record<string, unknown>) ?? {},
      ipAddress: String(row.ip_address ?? ""),
      createdAt: String(row.created_at ?? ""),
    })),
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const guard = await requireSuperAdmin({
    requireWritable: true,
    requireServiceRole: true,
    request,
    rateLimitBucket: "admin-users-write",
    maxRequestsPer5Min: 30,
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { userId } = await context.params;
  if (!UUID_REGEX.test(userId)) {
    return NextResponse.json({ error: "Mã người dùng không hợp lệ." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON không hợp lệ." }, { status: 400 });
  }

  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu thao tác không hợp lệ.",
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

  const { data: target, error: targetError } = await adminClient
    .from("profiles")
    .select("id, email, role, account_status, is_protected_root")
    .eq("id", userId)
    .maybeSingle();

  if (targetError || !target) {
    return NextResponse.json({ error: "Không tìm thấy tài khoản mục tiêu." }, { status: 404 });
  }

  const targetEmail = String(target.email ?? "");
  const targetRole = (target.role ?? "teacher") as UserRole;
  const targetStatus = (target.account_status ?? "active") as AccountStatus;
  const isRoot = Boolean(target.is_protected_root);
  const isSelf = guard.actor.id === userId;
  const payload = parsed.data;

  // 1. Suspend / Disable
  if (payload.action === "suspend" || payload.action === "disable") {
    if (isSelf) {
      return NextResponse.json(
        { error: "Không thể tự khóa hoặc tự vô hiệu hóa chính tài khoản Super Admin của bạn." },
        { status: 409 }
      );
    }
    if (isRoot) {
      return NextResponse.json(
        { error: "Tài khoản Super Admin gốc (is_protected_root) được bảo vệ, không thể khóa qua API." },
        { status: 403 }
      );
    }
    if (targetRole === "super_admin" && targetStatus === "active") {
      const remaining = await countOtherActiveSuperAdmins(adminClient, userId);
      if (remaining === 0) {
        return NextResponse.json(
          { error: "Không thể khóa tài khoản Super Admin đang hoạt động cuối cùng của hệ thống." },
          { status: 409 }
        );
      }
    }

    const nextStatus: AccountStatus =
      payload.action === "suspend" ? "suspended" : "disabled";

    const { error: updateErr } = await adminClient
      .from("profiles")
      .update({
        account_status: nextStatus,
        suspended_at: new Date().toISOString(),
        suspended_reason: payload.reason,
        suspended_by: guard.actor.id,
      })
      .eq("id", userId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // Block future sign-ins at Supabase Auth level without deleting any teacher data
    await adminClient.auth.admin.updateUserById(userId, {
      ban_duration: "876000h",
    });

    await recordAdminAuditLog({
      actorId: guard.actor.id,
      actorEmail: guard.actor.email,
      actorRole: guard.actor.role,
      action: payload.action === "suspend" ? "user.suspend" : "user.disable",
      targetType: "user",
      targetId: userId,
      targetLabel: targetEmail,
      reason: payload.reason,
      metadata: { previousStatus: targetStatus, newStatus: nextStatus },
      request,
    });

    return NextResponse.json({ ok: true, accountStatus: nextStatus });
  }

  // 2. Activate / Reactivate
  if (payload.action === "activate") {
    const { error: updateErr } = await adminClient
      .from("profiles")
      .update({
        account_status: "active",
        suspended_at: null,
        suspended_reason: "",
        suspended_by: null,
      })
      .eq("id", userId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await adminClient.auth.admin.updateUserById(userId, {
      ban_duration: "none",
    });

    await recordAdminAuditLog({
      actorId: guard.actor.id,
      actorEmail: guard.actor.email,
      actorRole: guard.actor.role,
      action: "user.activate",
      targetType: "user",
      targetId: userId,
      targetLabel: targetEmail,
      reason: payload.reason || "Mở khóa lại tài khoản",
      metadata: { previousStatus: targetStatus, newStatus: "active" },
      request,
    });

    return NextResponse.json({ ok: true, accountStatus: "active" });
  }

  // 3. Update Role
  if (payload.action === "update_role") {
    if (isSelf) {
      return NextResponse.json(
        { error: "Không thể tự thay đổi vai trò của chính bạn để tránh tự khóa quyền quản trị." },
        { status: 409 }
      );
    }
    if (isRoot) {
      return NextResponse.json(
        { error: "Không thể thay đổi vai trò của tài khoản Super Admin gốc (is_protected_root)." },
        { status: 403 }
      );
    }
    if (
      payload.role === "super_admin" &&
      (!payload.confirmEmail ||
        payload.confirmEmail.toLowerCase() !== targetEmail.toLowerCase())
    ) {
      return NextResponse.json(
        { error: "Cấp quyền Super Admin yêu cầu nhập chính xác email của tài khoản mục tiêu để xác nhận." },
        { status: 400 }
      );
    }
    if (
      targetRole === "super_admin" &&
      payload.role !== "super_admin" &&
      targetStatus === "active"
    ) {
      const remaining = await countOtherActiveSuperAdmins(adminClient, userId);
      if (remaining === 0) {
        return NextResponse.json(
          { error: "Không thể hạ quyền tài khoản Super Admin đang hoạt động cuối cùng." },
          { status: 409 }
        );
      }
    }

    const { error: updateErr } = await adminClient
      .from("profiles")
      .update({ role: payload.role })
      .eq("id", userId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await recordAdminAuditLog({
      actorId: guard.actor.id,
      actorEmail: guard.actor.email,
      actorRole: guard.actor.role,
      action: "user.role_change",
      targetType: "user",
      targetId: userId,
      targetLabel: targetEmail,
      reason: payload.reason,
      metadata: { previousRole: targetRole, newRole: payload.role },
      request,
    });

    return NextResponse.json({ ok: true, role: payload.role });
  }

  // 4. Update Internal Admin Notes
  if (payload.action === "update_notes") {
    const { error: updateErr } = await adminClient
      .from("profiles")
      .update({ admin_notes: payload.adminNotes })
      .eq("id", userId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await recordAdminAuditLog({
      actorId: guard.actor.id,
      actorEmail: guard.actor.email,
      actorRole: guard.actor.role,
      action: "user.notes_update",
      targetType: "user",
      targetId: userId,
      targetLabel: targetEmail,
      reason: "Cập nhật ghi chú quản trị nội bộ",
      metadata: { noteLength: payload.adminNotes.length },
      request,
    });

    return NextResponse.json({ ok: true });
  }

  // 5. Send Password Reset Email (never leaks recovery token into API response)
  if (payload.action === "send_password_reset") {
    if (!targetEmail) {
      return NextResponse.json(
        { error: "Tài khoản không có email hợp lệ để đặt lại mật khẩu." },
        { status: 400 }
      );
    }

    const siteUrl = getPublicSiteUrl();
    const { error: resetErr } = await adminClient.auth.resetPasswordForEmail(
      targetEmail,
      { redirectTo: `${siteUrl}/auth/callback?next=/reset-password` }
    );

    if (resetErr) {
      return NextResponse.json(
        { error: resetErr.message || "Không thể gửi email đặt lại mật khẩu." },
        { status: 500 }
      );
    }

    await recordAdminAuditLog({
      actorId: guard.actor.id,
      actorEmail: guard.actor.email,
      actorRole: guard.actor.role,
      action: "user.password_reset_sent",
      targetType: "user",
      targetId: userId,
      targetLabel: targetEmail,
      reason: payload.reason || "Quản trị viên gửi email đặt lại mật khẩu",
      request,
    });

    return NextResponse.json({
      ok: true,
      message: "Đã gửi liên kết đặt lại mật khẩu tới hộp thư của tài khoản.",
    });
  }

  return NextResponse.json({ error: "Thao tác không được hỗ trợ." }, { status: 400 });
}

export async function DELETE(request: Request, context: RouteContext) {
  const guard = await requireSuperAdmin({
    requireWritable: true,
    requireServiceRole: true,
    request,
    rateLimitBucket: "admin-users-delete",
    maxRequestsPer5Min: 10,
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { userId } = await context.params;
  if (!UUID_REGEX.test(userId)) {
    return NextResponse.json({ error: "Mã người dùng không hợp lệ." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON không hợp lệ." }, { status: 400 });
  }

  const parsed = deleteUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Xóa vĩnh viễn yêu cầu xác nhận đúng email và nhập lý do (tối thiểu 5 ký tự).",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  if (guard.actor.id === userId) {
    return NextResponse.json(
      { error: "Không thể tự xóa chính tài khoản Super Admin của bạn." },
      { status: 409 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data: target, error: targetErr } = await adminClient
    .from("profiles")
    .select("id, email, role, account_status, is_protected_root")
    .eq("id", userId)
    .maybeSingle();

  if (targetErr || !target) {
    return NextResponse.json({ error: "Không tìm thấy tài khoản cần xóa." }, { status: 404 });
  }

  const targetEmail = String(target.email ?? "");
  if (parsed.data.confirmEmail.toLowerCase() !== targetEmail.toLowerCase()) {
    return NextResponse.json(
      { error: "Email xác nhận không khớp với tài khoản mục tiêu." },
      { status: 400 }
    );
  }

  if (Boolean(target.is_protected_root)) {
    return NextResponse.json(
      { error: "Tài khoản Super Admin gốc (is_protected_root) không thể bị xóa qua API." },
      { status: 403 }
    );
  }

  if (target.role === "super_admin" && target.account_status === "active") {
    const remaining = await countOtherActiveSuperAdmins(adminClient, userId);
    if (remaining === 0) {
      return NextResponse.json(
        { error: "Không thể xóa tài khoản Super Admin đang hoạt động cuối cùng." },
        { status: 409 }
      );
    }
  }

  // Best-effort cleanup of user's Storage objects in `teacher-documents/<userId>/`
  const { data: userDocs } = await adminClient
    .from("documents")
    .select("storage_path")
    .eq("user_id", userId);

  const storagePaths = (userDocs ?? [])
    .map((d) => String(d.storage_path ?? "").trim())
    .filter(Boolean);

  if (storagePaths.length > 0) {
    await adminClient.storage.from("teacher-documents").remove(storagePaths);
  }

  // Delete auth user (cascades cleanly across all 20 teacher tables; blocked by DB trigger if root/last super_admin)
  const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId);
  if (deleteErr) {
    return NextResponse.json(
      { error: deleteErr.message || "Không thể xóa tài khoản." },
      { status: 500 }
    );
  }

  await recordAdminAuditLog({
    actorId: guard.actor.id,
    actorEmail: guard.actor.email,
    actorRole: guard.actor.role,
    action: "user.delete",
    targetType: "user",
    targetId: userId,
    targetLabel: targetEmail,
    reason: parsed.data.reason,
    metadata: {
      deletedRole: target.role,
      removedStorageFiles: storagePaths.length,
    },
    request,
  });

  return NextResponse.json({
    ok: true,
    deletedUserId: userId,
    removedStorageFiles: storagePaths.length,
  });
}
