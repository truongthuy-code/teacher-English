import type { Metadata } from "next";
import { SpeakingView } from "@/components/speaking/speaking-view";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";
import { learningRepository } from "@/services/learning/demo-repository";
import type { SpeakingModeId } from "@/types";

export const metadata: Metadata = {
  title: "Luyện nói & Tập giảng bằng AI",
};

const VALID_MODES: SpeakingModeId[] = [
  "live-scenario",
  "practice-sentences",
  "everyday-conversation",
  "classroom-english",
  "subject-conversation",
  "teaching-practice",
  "free-conversation",
];

interface SpeakingPageProps {
  searchParams: Promise<{
    prompt?: string;
    mode?: string;
    lesson?: string;
    bilingualPlan?: string;
  }>;
}

export default async function SpeakingPage({
  searchParams,
}: SpeakingPageProps) {
  const resolved = await searchParams;
  const prompts = learningRepository.getSpeakingPrompts();
  const aiRuntime = getSafeAiRuntimeInfo();

  const initialMode = VALID_MODES.includes(resolved.mode as SpeakingModeId)
    ? (resolved.mode as SpeakingModeId)
    : resolved.bilingualPlan
      ? "teaching-practice"
      : resolved.prompt
        ? "practice-sentences"
        : "classroom-english";

  return (
    <SpeakingView
      prompts={prompts}
      aiRuntime={aiRuntime}
      initialPromptId={resolved.prompt}
      initialMode={initialMode}
      initialLessonId={resolved.lesson}
      initialBilingualPlanId={resolved.bilingualPlan}
    />
  );
}
