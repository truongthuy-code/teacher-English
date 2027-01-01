import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { getAuthMode } from "@/lib/supabase/config";
import { mapSupabaseRowToTeacherProfile } from "@/lib/supabase/profile-mapper";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { learningRepository } from "@/services/learning/demo-repository";
import type { SupabaseProfileRow } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thiết lập hồ sơ giáo viên",
};

export default async function OnboardingPage() {
  const authMode = getAuthMode();
  const subjects = learningRepository.getSubjects();
  let initialProfile = learningRepository.getTeacherProfile();

  if (authMode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (data) {
          const row = data as SupabaseProfileRow;
          if ((row.account_status ?? "active") !== "active") {
            redirect("/account-suspended");
          }
          initialProfile = mapSupabaseRowToTeacherProfile(row);
        } else {
          initialProfile = {
            ...initialProfile,
            id: user.id,
            email: user.email ?? "",
            displayName:
              (user.user_metadata?.display_name as string | undefined) ?? "",
            fullName:
              (user.user_metadata?.full_name as string | undefined) ?? "",
            onboardingCompleted: false,
          };
        }
      }
    }
  }

  return (
    <OnboardingWizard
      authMode={authMode}
      initialProfile={initialProfile}
      allSubjects={subjects}
    />
  );
}
