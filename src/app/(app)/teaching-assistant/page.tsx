import type { Metadata } from "next";
import { TeachingAssistantView } from "@/components/teaching-assistant/teaching-assistant-view";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";

export const metadata: Metadata = {
  title: "AI Teaching Script Generator",
};

interface TeachingAssistantPageProps {
  searchParams: Promise<{
    subject?: string;
    lesson?: string;
    document?: string;
    slideMode?: string;
  }>;
}

export default async function TeachingAssistantPage({
  searchParams,
}: TeachingAssistantPageProps) {
  const resolved = await searchParams;
  const aiRuntime = getSafeAiRuntimeInfo();

  return (
    <TeachingAssistantView
      aiRuntime={aiRuntime}
      initialSubjectId={resolved.subject}
      initialLessonId={resolved.lesson}
      initialDocumentId={resolved.document}
      initialSlideMode={resolved.slideMode === "true"}
    />
  );
}
