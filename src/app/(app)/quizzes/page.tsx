import type { Metadata } from "next";
import { QuizzesView } from "@/components/quizzes/quizzes-view";
import { LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type { LearningLevel } from "@/types";

export const metadata: Metadata = {
  title: "Kiểm tra & Đánh giá",
};

interface QuizzesPageProps {
  searchParams: Promise<{
    subject?: string;
    lesson?: string;
    level?: string;
  }>;
}

export default async function QuizzesPage({ searchParams }: QuizzesPageProps) {
  const resolved = await searchParams;
  const initialLevel: LearningLevel | "all" = LEARNING_LEVEL_ORDER.includes(
    resolved.level as LearningLevel
  )
    ? (resolved.level as LearningLevel)
    : "all";

  return (
    <QuizzesView
      initialSubjectId={resolved.subject ?? "all"}
      initialLessonId={resolved.lesson ?? "all"}
      initialLevel={initialLevel}
    />
  );
}
