import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEMO_SESSION_COOKIE,
  getSupabaseConfig,
} from "@/lib/supabase/config";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/subjects",
  "/documents",
  "/learning",
  "/flashcards",
  "/speaking",
  "/teaching",
  "/teaching-assistant",
  "/bilingual-lesson-plans",
  "/quizzes",
  "/progress",
  "/settings",
  "/onboarding",
  "/ai-generator",
];

const AUTH_PUBLIC_ROUTES = ["/login", "/register", "/forgot-password"];
const ADMIN_PREFIX = "/admin";

// Strict Edge Middleware network budget so hung Supabase connections
// (e.g., paused Supabase Free Tier project or transient network stall)
// NEVER trigger Vercel's 504 MIDDLEWARE_INVOCATION_TIMEOUT.
const EDGE_AUTH_TIMEOUT_MS = 4_500;

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAdminRoute(pathname: string): boolean {
  return pathname === ADMIN_PREFIX || pathname.startsWith(`${ADMIN_PREFIX}/`);
}

function isAuthPublicRoute(pathname: string): boolean {
  return AUTH_PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") && cookie.name.includes("auth-token")
    );
}

function createTimeoutFetch(timeoutMs: number): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const externalSignal = init?.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }

    try {
      return await fetch(input, {
        ...init,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    }
  };
}

export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const needsAuthGuard = isProtectedRoute(pathname) || isAdminRoute(pathname);
  const isAuthPage = isAuthPublicRoute(pathname);

  // Fast-path: Public pages (landing `/`, `/reset-password`, `/auth/callback`,
  // `/account-suspended`, etc.) NEVER block on Edge Auth network calls.
  if (!needsAuthGuard && !isAuthPage) {
    return NextResponse.next();
  }

  const { url, anonKey, configured } = getSupabaseConfig();

  // Safe Demo Mode (when Supabase credentials are not configured yet)
  if (!configured) {
    const demoSession = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
    const hasDemoSession =
      demoSession === "authenticated" || demoSession === "onboarding";

    if (isAdminRoute(pathname)) {
      if (!hasDemoSession) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/login";
        loginUrl.searchParams.set("next", `${pathname}${search}`);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }

    if (isProtectedRoute(pathname)) {
      if (!hasDemoSession) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/login";
        loginUrl.searchParams.set("next", `${pathname}${search}`);
        return NextResponse.redirect(loginUrl);
      }

      if (demoSession === "onboarding" && !pathname.startsWith("/onboarding")) {
        const onboardingUrl = request.nextUrl.clone();
        onboardingUrl.pathname = "/onboarding";
        onboardingUrl.search = "";
        return NextResponse.redirect(onboardingUrl);
      }
    }

    return NextResponse.next();
  }

  // Real Supabase Auth Mode:
  // Fast-path when NO Supabase auth cookie exists -> zero external network calls!
  if (!hasSupabaseAuthCookie(request)) {
    if (needsAuthGuard) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Prevent any redirect loop when `/login` is showing an error banner (e.g. `supabase-timeout`)
  if (isAuthPage && request.nextUrl.searchParams.has("error")) {
    return NextResponse.next();
  }

  // Lightweight session verification & cookie refresh ONLY (no `profiles` DB queries in Edge).
  // Governance checks (`onboarding_completed`, `role`, `account_status`) run in Node.js
  // Server Layouts (`(app)/layout.tsx`, `(admin)/admin/layout.tsx`, `onboarding/page.tsx`).
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    global: {
      fetch: createTimeoutFetch(EDGE_AUTH_TIMEOUT_MS),
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  let user: { id: string } | null = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) {
      user = data.user;
    }
  } catch {
    // Graceful timeout / network recovery — NEVER allow Vercel 504 MIDDLEWARE_INVOCATION_TIMEOUT.
    if (needsAuthGuard) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("error", "supabase-timeout");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (!user && needsAuthGuard) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isAuthPage) {
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = "/dashboard";
    targetUrl.search = "";
    return NextResponse.redirect(targetUrl);
  }

  return supabaseResponse;
}
