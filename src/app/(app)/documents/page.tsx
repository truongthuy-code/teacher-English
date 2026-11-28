import type { Metadata } from "next";
import { DocumentsView } from "@/components/documents/documents-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Kho tài liệu",
};

export default function DocumentsPage() {
  const documents = learningRepository.getDocuments();
  const subjects = learningRepository.getSubjects();
  return <DocumentsView initialDocuments={documents} subjects={subjects} />;
}
