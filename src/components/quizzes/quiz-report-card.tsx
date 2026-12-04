"use client";

import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { formatStudyDuration } from "@/components/learning/room/learning-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { QUIZ_TYPE_META } from "@/services/quiz/quiz-generator";
import type { QuizAttemptRecord } from "@/types";

interface QuizReportCardProps {
  attempt: QuizAttemptRecord;
  saveStatusNote?: string | null;
  onStartNewQuiz: () => void;
}

export function QuizReportCard({
  attempt,
  saveStatusNote,
  onStartNewQuiz,
}: QuizReportCardProps) {
  const wrongAnswers = attempt.answers.filter((a) => !a.isCorrect);

  return (
    <div className="space-y-5">
      {/* Score Summary Banner */}
      <Card className="border-blue-200/80 bg-gradient-to-br from-blue-50/60 via-white to-white">
        <CardContent className="space-y-5 p-6 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                <Trophy className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Báo cáo kết quả bài kiểm tra
                </p>
                <h2 className="mt-0.5 text-2xl font-bold text-slate-900">
                  {attempt.scorePercent}% ({attempt.correctCount}/
                  {attempt.totalQuestions} câu đúng)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {attempt.subjectName} • {attempt.lessonTitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={onStartNewQuiz}>
                <RotateCcw className="h-4 w-4" />
                Tạo bài kiểm tra mới
              </Button>
              <Button asChild variant="outline" className="bg-white">
                <Link href="/flashcards?session=daily-5m&focus=recent-wrong">
                  <Layers className="h-4 w-4 text-blue-600" />
                  Ôn câu sai bằng Flashcard
                </Link>
              </Button>
            </div>
          </div>

          <Progress value={attempt.scorePercent} />

          {/* 4 Required Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
              <p className="text-xs text-slate-500">Điểm số</p>
              <p className="mt-1 text-xl font-bold text-blue-700">
                {attempt.scorePercent}/100
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
              <p className="text-xs text-emerald-800">Số câu đúng</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {attempt.correctCount}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5">
              <p className="text-xs text-rose-800">Số câu sai</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-rose-700">
                <XCircle className="h-4 w-4" />
                {attempt.wrongCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
              <p className="text-xs text-slate-500">Thời gian làm bài</p>
              <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-slate-900">
                <Clock className="h-4 w-4 text-blue-600" />
                {formatStudyDuration(attempt.durationSeconds)}
              </p>
            </div>
          </div>

          {saveStatusNote ? (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-medium text-emerald-800">
              ✓ {saveStatusNote}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Đề xuất ôn tập sau bài kiểm tra
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <ul className="space-y-2 text-sm text-slate-700">
            {attempt.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm" variant="outline">
              <Link href="/flashcards?session=daily-5m">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                Ôn tập 5 phút (Daily Review)
              </Link>
            </Button>
            {attempt.lessonId !== "all" ? (
              <Button asChild size="sm" variant="outline">
                <Link href={`/learning/${attempt.lessonId}?mode=review`}>
                  <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                  Mở Phòng học bài này
                </Link>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Missed / Unlearned Sentences */}
      {wrongAnswers.length > 0 ? (
        <Card className="border-rose-200/80">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-rose-900">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              Các câu chưa nhớ / trả lời sai ({wrongAnswers.length} câu — đã đưa vào lịch ôn SM-2)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {wrongAnswers.map((item, idx) => (
              <div
                key={`${item.questionId}-${idx}`}
                className="rounded-xl border border-rose-100 bg-rose-50/40 p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">
                    {QUIZ_TYPE_META[item.questionType].shortLabel}
                  </Badge>
                  {item.lessonId ? (
                    <Link
                      href={`/learning/${item.lessonId}?sentence=${item.sourceSentenceId}`}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Học lại câu này →
                    </Link>
                  ) : null}
                </div>
                <p className="mt-2 font-medium text-slate-900">
                  {item.promptVietnamese}
                </p>
                <p className="mt-1 text-xs text-rose-700">
                  Câu trả lời của bạn: <strong>{item.userAnswer || "(Bỏ trống)"}</strong>
                </p>
                <p className="mt-0.5 text-xs text-emerald-700">
                  Đáp án đúng: <strong>{item.correctAnswer}</strong>
                </p>
                <p className="mt-1.5 text-xs text-slate-600">
                  {item.explanation}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Full Answer Review */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Chi tiết giải thích toàn bộ {attempt.answers.length} câu hỏi
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {attempt.answers.map((ans, idx) => (
            <div key={`${ans.questionId}-${idx}`} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {ans.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600" />
                  )}
                  <span className="text-xs font-bold text-slate-700">
                    Câu {idx + 1} • {QUIZ_TYPE_META[ans.questionType].shortLabel}
                  </span>
                </div>
                <Badge variant={ans.isCorrect ? "success" : "warning"}>
                  {ans.isCorrect ? "Đúng" : "Cần ôn"} ({ans.scorePercent}%)
                </Badge>
              </div>
              <p className="text-sm font-medium text-slate-900">
                {ans.promptVietnamese}
              </p>
              <p className="text-xs text-slate-600">
                <span className="font-semibold">Bạn trả lời:</span>{" "}
                {ans.userAnswer || "(Trống)"} •{" "}
                <span className="font-semibold text-emerald-700">Đáp án:</span>{" "}
                {ans.correctAnswer}
              </p>
              <p className="text-xs text-slate-500">{ans.explanation}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
