import type { Metadata } from "next";
import { SubjectDetailView } from "@/components/subjects/detail/subject-detail-view";

export const metadata: Metadata = {
  title: "Chi tiết môn học",
};

interface SubjectDetailPageProps {
  params: Promise<{ subjectId: string }>;
}

export default async function SubjectDetailPage({
  params,
}: SubjectDetailPageProps) {
  const { subjectId } = await params;
  return <SubjectDetailView subjectId={subjectId} />;
}
