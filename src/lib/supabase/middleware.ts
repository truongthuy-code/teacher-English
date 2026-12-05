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
  "/quizzes",
  "/progress",
  "/settings",
  "/onboarding",
  "/ai-generator",
];

const AUTH_PUBLIC_ROUTES = ["/login", "/register", "/forgot-password"];
const ADMIN_PREFIX = "/admin";
const SUSPENDED_ROUTE = "/account-suspended";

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

export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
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

  // Real Supabase Auth Mode
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (isProtectedRoute(pathname) || isAdminRoute(pathname))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    let onboardingCompleted = false;
    let role = "teacher";
    let accountStatus = "active";

    const { data: fullProfile, error: fullProfileError } = await supabase
      .from("profiles")
      .select("onboarding_completed, role, account_status")
      .eq("id", user.id)
      .maybeSingle();

    if (fullProfileError) {
      // Backward-compatible fallback if Migration 0009 (role/account_status) has not been run yet.
      // Fail-closed for admin access (role stays "teacher") while keeping teacher login & onboarding working.
      const { data: basicProfile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("id", user.id)
        .maybeSingle();
      onboardingCompleted = Boolean(basicProfile?.onboarding_completed);
    } else {
      onboardingCompleted = Boolean(fullProfile?.onboarding_completed);
      role = (fullProfile?.role ?? "teacher") as string;
      accountStatus = (fullProfile?.account_status ?? "active") as string;
    }

    const isSuspended = accountStatus !== "active";

    // Block suspended/disabled accounts from both teacher routes and admin routes
    if (isSuspended) {
      if (isProtectedRoute(pathname) || isAdminRoute(pathname)) {
        const suspendedUrl = request.nextUrl.clone();
        suspendedUrl.pathname = SUSPENDED_ROUTE;
        suspendedUrl.search = "";
        return NextResponse.redirect(suspendedUrl);
      }
      return supabaseResponse;
    }

    // Active accounts should not stay on the suspended page
    if (pathname === SUSPENDED_ROUTE) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = role === "super_admin" ? "/admin" : "/dashboard";
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }

    // Strict Super Admin route guard (non-super_admin teachers cannot access /admin/*)
    if (isAdminRoute(pathname)) {
      if (role !== "super_admin") {
        const fallbackUrl = request.nextUrl.clone();
        fallbackUrl.pathname = "/dashboard";
        fallbackUrl.search = "";
        return NextResponse.redirect(fallbackUrl);
      }
      return supabaseResponse;
    }

    if (isAuthPublicRoute(pathname)) {
      const targetUrl = request.nextUrl.clone();
      if (role === "super_admin") {
        targetUrl.pathname = "/admin";
      } else {
        targetUrl.pathname = onboardingCompleted ? "/dashboard" : "/onboarding";
      }
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }

    if (
      isProtectedRoute(pathname) &&
      !onboardingCompleted &&
      !pathname.startsWith("/onboarding")
    ) {
      const onboardingUrl = request.nextUrl.clone();
      onboardingUrl.pathname = "/onboarding";
      onboardingUrl.search = "";
      return NextResponse.redirect(onboardingUrl);
    }
  }

  return supabaseResponse;
}
