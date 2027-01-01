import type { Metadata } from "next";
import { BilingualLessonPlansView } from "@/components/bilingual-lesson/bilingual-lesson-plans-view";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";

export const metadata: Metadata = {
  title: "Giáo án song ngữ",
};

interface BilingualLessonPlansPageProps {
  searchParams: Promise<{
    subject?: string;
    lesson?: string;
    document?: string;
  }>;
}

export default async function BilingualLessonPlansPage({
  searchParams,
}: BilingualLessonPlansPageProps) {
  const resolved = await searchParams;
  const aiRuntime = getSafeAiRuntimeInfo();

  return (
    <BilingualLessonPlansView
      aiRuntime={aiRuntime}
      initialSubjectId={resolved.subject}
      initialLessonId={resolved.lesson}
      initialDocumentId={resolved.document}
    />
  );
}
