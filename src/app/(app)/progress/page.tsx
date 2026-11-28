import type { Metadata } from "next";
import { ProgressView } from "@/components/progress/progress-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Tiến độ học tập",
};

export default function ProgressPage() {
  const stats = learningRepository.getDashboardStats();
  const subjects = learningRepository.getSubjects();
  return <ProgressView stats={stats} subjects={subjects} />;
}
