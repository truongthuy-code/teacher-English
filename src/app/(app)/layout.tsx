import { AppShell } from "@/components/layout/app-shell";
import { DemoStoreProvider } from "@/components/providers/demo-store-provider";
import { learningRepository } from "@/services/learning/demo-repository";

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = learningRepository.getTeacherProfile();
  const subjects = learningRepository.getSubjects();
  const documents = learningRepository.getDocuments();
  const lessons = learningRepository.getLessons();
  const sentences = learningRepository.getSentences();
  const stats = learningRepository.getDashboardStats();

  return (
    <DemoStoreProvider
      initialTeacher={teacher}
      initialSubjects={subjects}
      initialDocuments={documents}
      initialLessons={lessons}
      initialSentences={sentences}
      initialStats={stats}
    >
      <AppShell>{children}</AppShell>
    </DemoStoreProvider>
  );
}
