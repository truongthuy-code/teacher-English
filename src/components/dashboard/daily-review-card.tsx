"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  Layers,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isItemDue } from "@/services/srs/sm2";
import type {
  QuizAttemptRecord,
  ReviewScheduleRecord,
  VocabularyProgressRecord,
} from "@/types";

interface DailyReviewCardProps {
  reviewSchedule: Record<string, ReviewScheduleRecord>;
  vocabularyProgress: Record<string, VocabularyProgressRecord>;
  recentWrongSentenceIds: string[];
  quizAttempts: QuizAttemptRecord[];
}

export function DailyReviewCard({
  reviewSchedule,
  vocabularyProgress,
  recentWrongSentenceIds,
  quizAttempts,
}: DailyReviewCardProps) {
  const metrics = useMemo(() => {
    const nowMs = Date.now();
    const schedules = Object.values(reviewSchedule);

    const dueSentences = schedules.filter(
      (r) =>
        r.itemType === "sentence" &&
        r.status !== "new" &&
        isItemDue(r.nextReviewAt, nowMs)
    ).length;

    const dueVocab = Object.values(vocabularyProgress).filter(
      (v) => v.status !== "new" && isItemDue(v.nextReviewAt, nowMs)
    ).length;

    const hardItems = schedules.filter(
      (r) => r.difficultyRating === "hard" || r.lapses >= 2
    ).length;

    const recentWrong = recentWrongSentenceIds.length;
    const totalPriority = dueSentences + dueVocab + hardItems + recentWrong;

    return { dueSentences, dueVocab, hardItems, recentWrong, totalPriority };
  }, [reviewSchedule, vocabularyProgress, recentWrongSentenceIds]);

  const latestAttempt = quizAttempts[0];

  return (
    <Card className="border-blue-200/80 bg-white">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <RefreshCw className="h-4 w-4 text-blue-600" />
              Daily Review • Lịch ôn tập SM-2 hôm nay
            </CardTitle>
            {metrics.totalPriority > 0 ? (
              <Badge variant="core">Ưu tiên ôn ngay</Badge>
            ) : (
              <Badge variant="success">Đã hoàn thành hôm nay</Badge>
            )}
          </div>
          <CardDescription className="mt-0.5">
            Hệ thống Spaced Repetition tự động gom câu, từ đến hạn ôn và các câu sai gần đây
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="default" className="w-full sm:w-auto">
            <Link href="/flashcards?session=daily-5m">
              <Clock className="h-4 w-4" />
              Ôn tập 5 phút
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="default"
            className="w-full sm:w-auto"
          >
            <Link href="/quizzes">
              <ClipboardCheck className="h-4 w-4 text-blue-600" />
              Làm bài Quiz
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            href="/flashcards?session=daily-5m&focus=due-sentences"
            className="group rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 transition-all hover:border-blue-300 hover:bg-blue-50"
          >
            <div className="flex items-center justify-between text-xs font-medium text-blue-800">
              <span>Câu đến hạn ôn</span>
              <Layers className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {metrics.dueSentences}
            </p>
            <p className="mt-0.5 text-[11px] text-blue-700 group-hover:underline">
              Mở Flashcard →
            </p>
          </Link>

          <Link
            href="/flashcards?session=daily-5m&focus=due-vocab"
            className="group rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition-all hover:border-blue-300 hover:bg-blue-50/40"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Từ đến hạn ôn</span>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {metrics.dueVocab}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 group-hover:text-blue-700">
              Ôn từ vựng →
            </p>
          </Link>

          <Link
            href="/flashcards?session=daily-5m&focus=hard"
            className="group rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 transition-all hover:border-amber-300 hover:bg-amber-50"
          >
            <div className="flex items-center justify-between text-xs font-medium text-amber-900">
              <span>Câu khó</span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {metrics.hardItems}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-800 group-hover:underline">
              Ôn tăng cường →
            </p>
          </Link>

          <Link
            href="/flashcards?session=daily-5m&focus=recent-wrong"
            className="group rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5 transition-all hover:border-rose-300 hover:bg-rose-50"
          >
            <div className="flex items-center justify-between text-xs font-medium text-rose-900">
              <span>Câu sai gần đây</span>
              <XCircle className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">
              {metrics.recentWrong}
            </p>
            <p className="mt-0.5 text-[11px] text-rose-700 group-hover:underline">
              Sửa lỗi sai →
            </p>
          </Link>
        </div>

        {latestAttempt ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs text-slate-600">
            <span>
              Bài kiểm tra gần nhất:{" "}
              <strong className="text-slate-900">
                {latestAttempt.lessonTitle}
              </strong>{" "}
              — đạt{" "}
              <strong className="text-blue-700">
                {latestAttempt.scorePercent}% ({latestAttempt.correctCount}/
                {latestAttempt.totalQuestions})
              </strong>
            </span>
            <Link
              href="/quizzes"
              className="font-semibold text-blue-600 hover:underline"
            >
              Xem báo cáo →
            </Link>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
