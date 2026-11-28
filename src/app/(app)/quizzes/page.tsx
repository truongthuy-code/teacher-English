import type { Metadata } from "next";
import { QuizzesView } from "@/components/quizzes/quizzes-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Kiểm tra nhanh",
};

export default function QuizzesPage() {
  const questions = learningRepository.getQuizQuestions();
  return <QuizzesView questions={questions} />;
}
