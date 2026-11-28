import type { Metadata } from "next";
import { SpeakingView } from "@/components/speaking/speaking-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Luyện nói với AI",
};

interface SpeakingPageProps {
  searchParams: Promise<{ prompt?: string }>;
}

export default async function SpeakingPage({ searchParams }: SpeakingPageProps) {
  const resolved = await searchParams;
  const prompts = learningRepository.getSpeakingPrompts();
  return (
    <SpeakingView prompts={prompts} initialPromptId={resolved.prompt} />
  );
}
