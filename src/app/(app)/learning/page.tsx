import type { Metadata } from "next";
import { LearningView } from "@/components/learning/learning-view";
import { LEARNING_LEVEL_ORDER } from "@/lib/utils";
import { learningRepository } from "@/services/learning/demo-repository";
import type { LearningLevel } from "@/types";

export const metadata: Metadata = {
  title: "Khu vực học tập",
};

interface LearningPageProps {
  searchParams: Promise<{ lesson?: string; level?: string }>;
}

export default async function LearningPage({ searchParams }: LearningPageProps) {
  const resolved = await searchParams;
  const lessons = learningRepository.getLessons();
  const sentences = learningRepository.getSentences();

  const initialLevel = LEARNING_LEVEL_ORDER.includes(
    resolved.level as LearningLevel
  )
    ? (resolved.level as LearningLevel)
    : undefined;

  return (
    <LearningView
      lessons={lessons}
      initialSentences={sentences}
      initialLessonId={resolved.lesson}
      initialLevel={initialLevel}
    />
  );
}
