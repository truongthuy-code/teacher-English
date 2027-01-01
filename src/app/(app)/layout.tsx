import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { DemoStoreProvider } from "@/components/providers/demo-store-provider";
import { getAuthMode } from "@/lib/supabase/config";
import { mapSupabaseRowToTeacherProfile } from "@/lib/supabase/profile-mapper";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { learningRepository } from "@/services/learning/demo-repository";
import type { SupabaseProfileRow } from "@/types";

export default async function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authMode = getAuthMode();
  let teacher = learningRepository.getTeacherProfile();
  let subjects = learningRepository.getSubjects();
  const courses = learningRepository.getCourses();
  const topics = learningRepository.getTopics();
  const documents = learningRepository.getDocuments();
  const lessons = learningRepository.getLessons();
  const sentences = learningRepository.getSentences();
  const stats = learningRepository.getDashboardStats();

  if (authMode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      let userId: string | null = null;
      let profileRow: SupabaseProfileRow | null = null;

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        userId = user?.id ?? null;

        if (userId) {
          const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .maybeSingle();
          profileRow = (data as SupabaseProfileRow | null) ?? null;
        }
      } catch {
        // Handled cleanly below if userId is absent
      }

      if (!userId) {
        redirect("/login");
      }

      if (profileRow) {
        const accountStatus = profileRow.account_status ?? "active";
        if (accountStatus !== "active") {
          redirect("/account-suspended");
        }

        const role = profileRow.role ?? "teacher";
        if (!profileRow.onboarding_completed && role !== "super_admin") {
          redirect("/onboarding");
        }

        teacher = mapSupabaseRowToTeacherProfile(profileRow);
        if (teacher.activeSubjectIds.length > 0) {
          subjects = subjects.map((sub) => ({
            ...sub,
            isSelected: teacher.activeSubjectIds.includes(sub.id),
          }));
        }
      } else {
        redirect("/onboarding");
      }
    }
  }

  return (
    <DemoStoreProvider
      authMode={authMode}
      initialTeacher={teacher}
      initialSubjects={subjects}
      initialCourses={courses}
      initialTopics={topics}
      initialDocuments={documents}
      initialLessons={lessons}
      initialSentences={sentences}
      initialStats={stats}
    >
      <AppShell>{children}</AppShell>
    </DemoStoreProvider>
  );
}
