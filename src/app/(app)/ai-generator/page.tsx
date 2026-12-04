import type { Metadata } from "next";
import { AiGeneratorView } from "@/components/ai-generator/ai-generator-view";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";

export const metadata: Metadata = {
  title: "AI Lesson Generator",
};

interface AiGeneratorPageProps {
  searchParams: Promise<{
    subject?: string;
    lesson?: string;
    document?: string;
  }>;
}

export default async function AiGeneratorPage({
  searchParams,
}: AiGeneratorPageProps) {
  const resolved = await searchParams;
  const aiRuntime = getSafeAiRuntimeInfo();

  return (
    <AiGeneratorView
      aiRuntime={aiRuntime}
      initialSubjectId={resolved.subject}
      initialLessonId={resolved.lesson}
      initialDocumentId={resolved.document}
    />
  );
}
