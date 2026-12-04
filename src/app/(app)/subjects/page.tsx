import type { Metadata } from "next";
import { SubjectsView } from "@/components/subjects/subjects-view";

export const metadata: Metadata = {
  title: "Môn học của tôi",
};

export default function SubjectsPage() {
  return <SubjectsView />;
}
