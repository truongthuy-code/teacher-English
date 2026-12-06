import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?notice=demo-mode`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (next && next.startsWith("/")) {
        return NextResponse.redirect(`${origin}${next}`);
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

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

        const destination =
          accountStatus !== "active"
            ? "/account-suspended"
            : role === "super_admin"
              ? "/admin"
              : onboardingCompleted
                ? "/dashboard"
                : "/onboarding";
        return NextResponse.redirect(`${origin}${destination}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth-callback-failed`);
}
