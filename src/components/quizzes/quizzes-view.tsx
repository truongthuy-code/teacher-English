"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SuccessBanner } from "@/components/ui/state-banner";
import { calculatePercent, cn, LEARNING_LEVELS } from "@/lib/utils";
import type { QuizQuestion } from "@/types";

interface QuizzesViewProps {
  questions: QuizQuestion[];
}

export function QuizzesView({ questions }: QuizzesViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const progressPercent = calculatePercent(
    finished ? questions.length : currentIndex + (selectedOption !== null ? 1 : 0),
    questions.length
  );

  const handleSelectOption = (optionIndex: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIndex);
    if (optionIndex === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Kiểm tra nhanh kiến thức"
        description="Ôn tập nhẹ nhàng 4 câu hỏi ngắn trích từ các bài học chuyên môn gần đây."
      />

      <Card>
        <CardContent className="space-y-2 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>
              Tiến độ bài kiểm tra:{" "}
              {finished ? questions.length : currentIndex + 1}/{questions.length} câu
            </span>
            <span className="text-blue-700">Điểm hiện tại: {score}/{questions.length}</span>
          </div>
          <Progress value={progressPercent} />
        </CardContent>
      </Card>

      {finished ? (
        <Card className="border-blue-100">
          <CardContent className="space-y-5 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Hoàn thành bài ôn tập!
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Bạn trả lời đúng{" "}
                <span className="font-bold text-blue-700">
                  {score}/{questions.length}
                </span>{" "}
                câu hỏi chuyên môn.
              </p>
            </div>
            <Button onClick={handleRestart}>
              <RotateCcw className="h-4 w-4" />
              Làm lại bài kiểm tra
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-blue-100">
          <CardContent className="space-y-5 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={LEARNING_LEVELS[currentQuestion.level].badgeVariant}>
                  {LEARNING_LEVELS[currentQuestion.level].label}
                </Badge>
                <Badge variant="outline">{currentQuestion.subjectName}</Badge>
              </div>
              <span className="text-xs text-slate-500">
                Câu {currentIndex + 1} / {questions.length}
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
                {currentQuestion.promptVietnamese}
              </h3>
              {currentQuestion.promptEnglish ? (
                <p className="rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3 text-base font-semibold text-blue-950">
                  {currentQuestion.promptEnglish}
                </p>
              ) : null}
            </div>

            <div className="space-y-2.5">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                const showResult = selectedOption !== null;

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={showResult}
                    onClick={() => handleSelectOption(idx)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all",
                      !showResult &&
                        "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40",
                      showResult &&
                        isCorrect &&
                        "border-emerald-300 bg-emerald-50 text-emerald-950",
                      showResult &&
                        isSelected &&
                        !isCorrect &&
                        "border-red-300 bg-red-50 text-red-900",
                      showResult &&
                        !isSelected &&
                        !isCorrect &&
                        "border-slate-200 bg-slate-50 text-slate-400"
                    )}
                  >
                    <span>{option}</span>
                    {showResult && isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : null}
                    {showResult && isSelected && !isCorrect ? (
                      <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null ? (
              <div className="space-y-4">
                <SuccessBanner
                  title={
                    selectedOption === currentQuestion.correctIndex
                      ? "Chính xác!"
                      : "Chưa đúng — hãy xem gợi ý bên dưới:"
                  }
                  description={currentQuestion.explanation}
                />
                <div className="flex justify-end">
                  <Button onClick={handleNext}>
                    {currentIndex + 1 >= questions.length
                      ? "Xem kết quả"
                      : "Câu tiếp theo"}
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
