import type { Metadata } from "next";
import { SubjectsView } from "@/components/subjects/subjects-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Môn học của tôi",
};

export default function SubjectsPage() {
  const subjects = learningRepository.getSubjects();
  return <SubjectsView initialSubjects={subjects} />;
}
