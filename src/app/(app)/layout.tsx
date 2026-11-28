import { AppShell } from "@/components/layout/app-shell";
import { learningRepository } from "@/services/learning/demo-repository";

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = learningRepository.getTeacherProfile();
  return <AppShell teacher={teacher}>{children}</AppShell>;
}
