import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAdminAuditLog } from "@/lib/admin/audit-log";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import { DEMO_ADMIN_USERS } from "@/lib/admin/demo-preview-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getPublicSiteUrl } from "@/lib/supabase/config";
import type { AccountStatus, AdminUserSummary, UserRole } from "@/types";

const createUserSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").max(200),
  displayName: z.string().trim().min(2, "Tên hiển thị tối thiểu 2 ký tự.").max(120),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự.").max(72).optional(),
  role: z.enum(["teacher", "admin", "super_admin"]).default("teacher"),
  educationLevel: z.string().trim().max(60).optional(),
  schoolName: z.string().trim().max(160).optional(),
  reason: z.string().trim().max(400).optional(),
});

function sanitizeSearchTerm(raw: string): string {
  // Remove PostgREST filter punctuation to prevent filter syntax manipulation
  return raw.replace(/[,%()'"\\]/g, " ").trim().slice(0, 80);
}

export async function GET(request: Request) {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-users-read",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  const { searchParams } = new URL(request.url);
  const queryText = sanitizeSearchTerm(searchParams.get("q") ?? "");
  const roleFilter = searchParams.get("role") ?? "all";
  const statusFilter = searchParams.get("status") ?? "all";
  const onboardingFilter = searchParams.get("onboarding") ?? "all";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    50,
    Math.max(5, Number.parseInt(searchParams.get("pageSize") ?? "20", 10) || 20)
  );

  if (guard.mode === "demo") {
    let filtered = [...DEMO_ADMIN_USERS];
    if (queryText) {
      const qLower = queryText.toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.email.toLowerCase().includes(qLower) ||
          u.displayName.toLowerCase().includes(qLower) ||
          u.fullName.toLowerCase().includes(qLower) ||
          u.schoolName.toLowerCase().includes(qLower)
      );
    }
    if (roleFilter !== "all") {
      filtered = filtered.filter((u) => u.role === roleFilter);
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((u) => u.accountStatus === statusFilter);
    }
    if (onboardingFilter === "completed") {
      filtered = filtered.filter((u) => u.onboardingCompleted);
    } else if (onboardingFilter === "pending") {
      filtered = filtered.filter((u) => !u.onboardingCompleted);
    }

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      users: paged,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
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

  let dbQuery = adminClient
    .from("profiles")
    .select(
      "id, email, display_name, full_name, school_name, education_level, english_level, role, account_status, is_protected_root, onboarding_completed, suspended_at, suspended_reason, admin_notes, last_active_at, created_at",
      { count: "exact" }
    );

  if (queryText) {
    dbQuery = dbQuery.or(
      `email.ilike.%${queryText}%,display_name.ilike.%${queryText}%,full_name.ilike.%${queryText}%,school_name.ilike.%${queryText}%`
    );
  }
  if (roleFilter === "teacher" || roleFilter === "admin" || roleFilter === "super_admin") {
    dbQuery = dbQuery.eq("role", roleFilter);
  }
  if (statusFilter === "active" || statusFilter === "suspended" || statusFilter === "disabled") {
    dbQuery = dbQuery.eq("account_status", statusFilter);
  }
  if (onboardingFilter === "completed") {
    dbQuery = dbQuery.eq("onboarding_completed", true);
  } else if (onboardingFilter === "pending") {
    dbQuery = dbQuery.eq("onboarding_completed", false);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: rows, error, count } = await dbQuery
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Không thể tải danh sách tài khoản." },
      { status: 500 }
    );
  }

  const profileRows = rows ?? [];
  const userIds = profileRows.map((r) => String(r.id));

  // Fetch strictly aggregate counts for users on this page (never private teacher content)
  const subjectsCount = new Map<string, number>();
  const lessonsCount = new Map<string, number>();
  const docsCount = new Map<string, number>();
  const aiGenCount = new Map<string, number>();
  const learnedCount = new Map<string, number>();
  const authMetaMap = new Map<string, { emailVerified: boolean; lastSignInAt: string | null }>();

  if (userIds.length > 0) {
    const [subRes, lesRes, docRes, aiRes, progRes, ...authUserResults] = await Promise.all([
      adminClient.from("subjects").select("user_id").in("user_id", userIds),
      adminClient.from("lessons").select("user_id").in("user_id", userIds),
      adminClient.from("documents").select("user_id").in("user_id", userIds),
      adminClient.from("ai_generations").select("user_id").in("user_id", userIds),
      adminClient
        .from("sentence_progress")
        .select("user_id")
        .in("user_id", userIds)
        .eq("status", "known"),
      ...userIds.map((uid) => adminClient.auth.admin.getUserById(uid)),
    ]);

    for (const r of subRes.data ?? []) {
      const uid = String(r.user_id);
      subjectsCount.set(uid, (subjectsCount.get(uid) ?? 0) + 1);
    }
    for (const r of lesRes.data ?? []) {
      const uid = String(r.user_id);
      lessonsCount.set(uid, (lessonsCount.get(uid) ?? 0) + 1);
    }
    for (const r of docRes.data ?? []) {
      const uid = String(r.user_id);
      docsCount.set(uid, (docsCount.get(uid) ?? 0) + 1);
    }
    for (const r of aiRes.data ?? []) {
      const uid = String(r.user_id);
      aiGenCount.set(uid, (aiGenCount.get(uid) ?? 0) + 1);
    }
    for (const r of progRes.data ?? []) {
      const uid = String(r.user_id);
      learnedCount.set(uid, (learnedCount.get(uid) ?? 0) + 1);
    }

    for (const authRes of authUserResults) {
      const u = authRes.data?.user;
      if (u) {
        authMetaMap.set(u.id, {
          emailVerified: Boolean(u.email_confirmed_at),
          lastSignInAt: u.last_sign_in_at ?? null,
        });
      }
    }
  }

  const users: AdminUserSummary[] = profileRows.map((row) => {
    const id = String(row.id);
    const authMeta = authMetaMap.get(id);
    return {
      id,
      email: String(row.email ?? ""),
      displayName: String(row.display_name || row.full_name || "Giáo viên"),
      fullName: String(row.full_name || row.display_name || "Giáo viên"),
      schoolName: String(row.school_name ?? ""),
      educationLevel: String(row.education_level ?? "THPT"),
      englishLevel: String(row.english_level ?? "beginner"),
      role: (row.role ?? "teacher") as UserRole,
      accountStatus: (row.account_status ?? "active") as AccountStatus,
      isProtectedRoot: Boolean(row.is_protected_root),
      onboardingCompleted: Boolean(row.onboarding_completed),
      emailVerified: authMeta?.emailVerified ?? false,
      suspendedAt: row.suspended_at ? String(row.suspended_at) : null,
      suspendedReason: String(row.suspended_reason ?? ""),
      adminNotes: String(row.admin_notes ?? ""),
      lastActiveAt: row.last_active_at ? String(row.last_active_at) : null,
      lastSignInAt: authMeta?.lastSignInAt ?? null,
      createdAt: String(row.created_at ?? ""),
      stats: {
        subjectsCount: subjectsCount.get(id) ?? 0,
        lessonsCount: lessonsCount.get(id) ?? 0,
        documentsCount: docsCount.get(id) ?? 0,
        aiGenerationsCount: aiGenCount.get(id) ?? 0,
        learnedSentencesCount: learnedCount.get(id) ?? 0,
      },
    };
  });

  const total = count ?? users.length;

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    users,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
}

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON không hợp lệ." }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu tạo tài khoản không hợp lệ.",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.role === "super_admin" && (!input.reason || input.reason.length < 5)) {
    return NextResponse.json(
      { error: "Tạo tài khoản với vai trò Super Admin bắt buộc phải nhập lý do (tối thiểu 5 ký tự)." },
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

  const normalizedEmail = input.email.toLowerCase();
  const isInvite = !input.password;

  let createdUserId: string | null = null;
  if (isInvite) {
    const siteUrl = getPublicSiteUrl();
    const { data, error } = await adminClient.auth.admin.inviteUserByEmail(
      normalizedEmail,
      {
        redirectTo: `${siteUrl}/auth/callback`,
        data: {
          display_name: input.displayName,
          full_name: input.displayName,
        },
      }
    );
    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Không thể gửi lời mời tạo tài khoản." },
        { status: 400 }
      );
    }
    createdUserId = data.user.id;
  } else {
    const { data, error } = await adminClient.auth.admin.createUser({
      email: normalizedEmail,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        display_name: input.displayName,
        full_name: input.displayName,
      },
    });
    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Không thể tạo tài khoản mới." },
        { status: 400 }
      );
    }
    createdUserId = data.user.id;
  }

  // Upsert profile with explicit governance fields (NEVER sets is_protected_root via API)
  const { error: profileError } = await adminClient.from("profiles").upsert(
    {
      id: createdUserId,
      email: normalizedEmail,
      display_name: input.displayName,
      full_name: input.displayName,
      education_level: input.educationLevel || "THPT",
      school_name: input.schoolName || "",
      role: input.role,
      account_status: "active",
      is_protected_root: false,
      onboarding_completed: input.role === "super_admin",
    },
    { onConflict: "id" }
  );

  if (profileError) {
    return NextResponse.json(
      { error: "Đã tạo user Auth nhưng không thể cập nhật hồ sơ profiles." },
      { status: 500 }
    );
  }

  await recordAdminAuditLog({
    actorId: guard.actor.id,
    actorEmail: guard.actor.email,
    actorRole: guard.actor.role,
    action: isInvite ? "user.invite" : "user.create",
    targetType: "user",
    targetId: createdUserId,
    targetLabel: normalizedEmail,
    reason: input.reason || (isInvite ? "Mời tài khoản mới từ trang quản trị" : "Tạo tài khoản mới từ trang quản trị"),
    metadata: {
      assignedRole: input.role,
      method: isInvite ? "invite_email" : "direct_create",
    },
    request,
  });

  return NextResponse.json(
    {
      ok: true,
      userId: createdUserId,
      email: normalizedEmail,
      role: input.role,
      invited: isInvite,
    },
    { status: 201 }
  );
}
