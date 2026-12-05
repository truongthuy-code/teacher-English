import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/admin";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountStatus, UserRole } from "@/types";

export interface AuthenticatedAdminActor {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  isProtectedRoot: boolean;
}

export type SuperAdminGuardResult =
  | {
      ok: true;
      mode: "supabase";
      readOnly: false;
      actor: AuthenticatedAdminActor;
    }
  | {
      ok: true;
      mode: "demo";
      readOnly: true;
      actor: AuthenticatedAdminActor;
    }
  | {
      ok: false;
      status: 401 | 403 | 429 | 503;
      error: string;
      retryAfterSeconds?: number;
    };

export interface RequireSuperAdminOptions {
  /**
   * Set true for POST / PATCH / PUT / DELETE endpoints.
   * Demo mode is strictly read-only and will ALWAYS reject writable actions with HTTP 403.
   */
  requireWritable?: boolean;
  /**
   * Set true when the route requires `SUPABASE_SERVICE_ROLE_KEY` in real Supabase mode.
   */
  requireServiceRole?: boolean;
  /**
   * Optional request object to enforce same-origin CSRF protection on mutating requests.
   */
  request?: Request;
  /**
   * Rate-limit bucket identifier (defaults to "admin-api").
   */
  rateLimitBucket?: string;
  /**
   * Max requests per 5-minute window per admin user (defaults to 60).
   */
  maxRequestsPer5Min?: number;
}

function isMutatingMethod(method?: string): boolean {
  if (!method) return false;
  const upper = method.toUpperCase();
  return upper === "POST" || upper === "PATCH" || upper === "PUT" || upper === "DELETE";
}

function passesSameOriginCheck(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Same-origin non-CORS or server-to-server requests may omit Origin;
    // sec-fetch-site gives an extra defense layer in modern browsers.
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      return false;
    }
    return true;
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

/**
 * Server-side Super Admin authorization guard.
 *
 * SECURITY RULES:
 * - Never trusts role from client headers, cookies, or user-editable `user_metadata`.
 * - In Supabase mode: strictly verifies JWT via `supabase.auth.getUser()`, then reads
 *   `public.profiles` (`role`, `account_status`, `is_protected_root`) directly from PostgreSQL.
 * - In Demo mode (only when Supabase is NOT configured): allows READ-ONLY UI preview
 *   when demo session cookie exists, and rejects ALL write actions with HTTP 403.
 * - Once real Supabase is configured, demo session cookies are completely ignored.
 */
export async function requireSuperAdmin(
  options: RequireSuperAdminOptions = {}
): Promise<SuperAdminGuardResult> {
  const {
    requireWritable = false,
    requireServiceRole = false,
    request,
    rateLimitBucket = "admin-api",
    maxRequestsPer5Min = 60,
  } = options;

  if (request && (requireWritable || isMutatingMethod(request.method))) {
    if (!passesSameOriginCheck(request)) {
      return {
        ok: false,
        status: 403,
        error: "Yêu cầu bị từ chối do không hợp lệ nguồn gốc (CSRF protection).",
      };
    }
  }

  // ---------------------------------------------------------------------------
  // Safe Demo Mode (ONLY when real Supabase is NOT configured)
  // ---------------------------------------------------------------------------
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const demoVal = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (demoVal !== "authenticated" && demoVal !== "onboarding") {
      return {
        ok: false,
        status: 401,
        error: "Unauthorized",
      };
    }

    if (requireWritable) {
      return {
        ok: false,
        status: 403,
        error:
          "Chế độ Demo chỉ phục vụ xem trước giao diện quản trị và không cho phép thực hiện thao tác quản trị thật. Vui lòng cấu hình Supabase và SUPABASE_SERVICE_ROLE_KEY.",
      };
    }

    return {
      ok: true,
      mode: "demo",
      readOnly: true,
      actor: {
        id: "demo-super-admin-preview",
        email: "admin-preview@teacher-english-ai.local",
        displayName: "Super Admin (Xem trước Demo)",
        role: "super_admin",
        accountStatus: "active",
        isProtectedRoot: true,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Real Supabase Mode (Demo cookies are completely ignored)
  // ---------------------------------------------------------------------------
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      error: "Không thể kết nối máy chủ xác thực Supabase.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Unauthorized",
    };
  }

  // Query own profile row (permitted by existing RLS `auth.uid() = id`).
  // Protected by PostgreSQL trigger `trg_protect_profile_admin_fields` so users cannot self-escalate.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, display_name, full_name, role, account_status, is_protected_root")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      status: 403,
      error: "Không tìm thấy hồ sơ hợp lệ để xác minh quyền quản trị.",
    };
  }

  const role = (profile.role ?? "teacher") as UserRole;
  const accountStatus = (profile.account_status ?? "active") as AccountStatus;

  if (accountStatus !== "active") {
    return {
      ok: false,
      status: 403,
      error: "Tài khoản quản trị hiện đang bị khóa hoặc vô hiệu hóa.",
    };
  }

  if (role !== "super_admin") {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: bạn không có quyền Super Admin để truy cập tài nguyên này.",
    };
  }

  if (requireServiceRole && !isSupabaseServiceRoleConfigured()) {
    return {
      ok: false,
      status: 503,
      error:
        "Máy chủ chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên không thể thực hiện thao tác quản trị xuyên tài khoản.",
    };
  }

  const limit = checkSpeakingRateLimit(
    `${rateLimitBucket}:${user.id}`,
    maxRequestsPer5Min,
    5 * 60 * 1000
  );
  if (!limit.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Bạn gửi quá nhiều yêu cầu quản trị. Vui lòng thử lại sau ${limit.retryAfterSeconds} giây.`,
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  return {
    ok: true,
    mode: "supabase",
    readOnly: false,
    actor: {
      id: user.id,
      email: profile.email || user.email || "",
      displayName: profile.display_name || profile.full_name || "Super Admin",
      role,
      accountStatus,
      isProtectedRoot: Boolean(profile.is_protected_root),
    },
  };
}

/**
 * Helper to convert a failed guard result into a standardized NextResponse.
 */
export function adminGuardErrorResponse(
  result: Extract<SuperAdminGuardResult, { ok: false }>
): NextResponse {
  const headers: Record<string, string> = {};
  if (result.status === 429 && result.retryAfterSeconds) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return NextResponse.json(
    { error: result.error },
    { status: result.status, headers }
  );
}
