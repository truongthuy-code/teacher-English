import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  const suggestions = learningRepository.getAiSuggestions();
  return <DashboardView baseSuggestions={suggestions} />;
}
