import type { Metadata } from "next";
import { LearningView } from "@/components/learning/learning-view";
import { LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type { LearningLevel } from "@/types";

export const metadata: Metadata = {
  title: "Khu vực học tập",
};

interface LearningPageProps {
  searchParams: Promise<{
    lesson?: string;
    subject?: string;
    level?: string;
    sentence?: string;
    filter?: string;
  }>;
}

export default async function LearningPage({ searchParams }: LearningPageProps) {
  const resolved = await searchParams;

  const initialLevel = LEARNING_LEVEL_ORDER.includes(
    resolved.level as LearningLevel
  )
    ? (resolved.level as LearningLevel)
    : undefined;

  const initialFilter =
    resolved.filter === "unlearned" ? "unlearned" : "all";

  return (
    <LearningView
      initialLessonId={resolved.lesson}
      initialSubjectId={resolved.subject}
      initialLevel={initialLevel}
      initialSentenceId={resolved.sentence}
      initialFilter={initialFilter}
    />
  );
}
