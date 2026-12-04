import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
    mode?: string;
  }>;
}

export default async function LearningPage({ searchParams }: LearningPageProps) {
  const resolved = await searchParams;

  // Backward-compatible redirect for legacy /learning?lesson=... links
  if (resolved.lesson) {
    const query = new URLSearchParams();
    if (
      resolved.level &&
      LEARNING_LEVEL_ORDER.includes(resolved.level as LearningLevel)
    ) {
      query.set("level", resolved.level);
    }
    if (resolved.mode) {
      query.set("mode", resolved.mode);
    } else if (resolved.filter === "unlearned") {
      query.set("mode", "review");
    }
    if (resolved.sentence) {
      query.set("sentence", resolved.sentence);
    }
    const qs = query.toString();
    redirect(`/learning/${encodeURIComponent(resolved.lesson)}${qs ? `?${qs}` : ""}`);
  }

  return <LearningView initialSubjectId={resolved.subject} />;
}
