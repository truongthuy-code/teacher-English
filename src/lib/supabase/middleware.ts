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

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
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

    if (isProtectedRoute(pathname)) {
      if (!demoSession || (demoSession !== "authenticated" && demoSession !== "onboarding")) {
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

  if (!user && isProtectedRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    const onboardingCompleted = Boolean(profile?.onboarding_completed);

    if (isAuthPublicRoute(pathname)) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = onboardingCompleted ? "/dashboard" : "/onboarding";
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
