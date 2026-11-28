import type { Metadata } from "next";
import { AiAssistantPanel } from "@/components/dashboard/ai-assistant-panel";
import { AiSuggestionsCard } from "@/components/dashboard/ai-suggestions-card";
import { GreetingBanner } from "@/components/dashboard/greeting-banner";
import { RecentDocumentsCard } from "@/components/dashboard/recent-documents-card";
import { StatsGrid } from "@/components/dashboard/stats-grid";
import { SubjectProgressCard } from "@/components/dashboard/subject-progress-card";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  const teacher = learningRepository.getTeacherProfile();
  const stats = learningRepository.getDashboardStats();
  const lessons = learningRepository.getLessons();
  const subjects = learningRepository.getSubjects();
  const documents = learningRepository.getDocuments();
  const suggestions = learningRepository.getAiSuggestions();

  return (
    <div className="space-y-6">
      <GreetingBanner teacher={teacher} todayLesson={lessons[0]} />

      <StatsGrid stats={stats} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <SubjectProgressCard subjects={subjects} />
          <RecentDocumentsCard documents={documents} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <AiSuggestionsCard suggestions={suggestions} />
          <AiAssistantPanel />
        </div>
      </div>
    </div>
  );
}
