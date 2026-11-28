import type { Metadata } from "next";
import { TeachingView } from "@/components/teaching/teaching-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "English for Teaching",
};

export default function TeachingPage() {
  const phrases = learningRepository.getTeachingPhrases();
  return <TeachingView phrases={phrases} />;
}
