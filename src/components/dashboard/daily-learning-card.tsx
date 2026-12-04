"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Layers, Mic } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getSubjectIcon } from "@/lib/subject-icons";
import { calculatePercent, LEARNING_LEVELS } from "@/lib/utils";
import type {
  LearningResumeState,
  LessonItem,
  SentenceItem,
  SubjectItem,
} from "@/types";

interface DailyLearningCardProps {
  lesson: LessonItem;
  subject?: SubjectItem;
  resumeState: LearningResumeState;
  currentSentence?: SentenceItem;
  remainingSentences: number;
}

export function DailyLearningCard({
  lesson,
  subject,
  resumeState,
  currentSentence,
  remainingSentences,
}: DailyLearningCardProps) {
  const percent = calculatePercent(
    lesson.completedSentences,
    lesson.totalSentences
  );
  const levelMeta = LEARNING_LEVELS[resumeState.level];
  const SubjectIcon = getSubjectIcon(subject?.slug ?? "tin-hoc");

  const continueHref = `/learning?lesson=${lesson.id}&level=${resumeState.level}&sentence=${resumeState.sentenceId}`;

  return (
    <Card className="border-blue-200/80 bg-white">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                <BookOpen className="h-3.5 w-3.5" />
                Bài học hôm nay
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                <SubjectIcon className="h-3.5 w-3.5 text-blue-600" />
                {lesson.subjectName}
              </span>
              <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
            </div>

            <div>
              <h3 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {lesson.title}
              </h3>
              <p className="mt-0.5 text-sm font-medium text-slate-500">
                {lesson.englishTitle}
              </p>
            </div>

            {currentSentence ? (
              <div className="rounded-xl border border-blue-100 bg-blue-50/40 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                  Vị trí tiếp tục trước đó • {levelMeta.shortLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  “{currentSentence.english}”
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {currentSentence.vietnamese}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-medium text-slate-500">Số câu cần học</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {remainingSentences > 0
                    ? `Còn ${remainingSentences} / ${lesson.totalSentences} câu`
                    : `Hoàn thành ${lesson.totalSentences}/${lesson.totalSentences} câu`}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-[11px] font-medium text-slate-500">Cấp độ hiện tại</p>
                <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-slate-900">
                  <Layers className="h-3.5 w-3.5 text-blue-600" />
                  {levelMeta.label}
                </p>
              </div>
              <div className="col-span-2 rounded-lg bg-slate-50 px-3 py-2 sm:col-span-1">
                <p className="text-[11px] font-medium text-slate-500">Thời gian dự kiến</p>
                <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-slate-900">
                  <Clock className="h-3.5 w-3.5 text-blue-600" />
                  ~{lesson.estimatedMinutes} phút
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 lg:w-72 lg:shrink-0">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Tiến độ bài học</span>
                <span className="font-bold text-blue-700">{percent}%</span>
              </div>
              <Progress value={percent} />
              <p className="text-xs text-slate-500">
                Đã thuộc {lesson.completedSentences}/{lesson.totalSentences} câu • Học gần nhất:{" "}
                {lesson.lastStudiedAt}
              </p>
            </div>

            <div className="space-y-2">
              <Button asChild className="w-full" size="default">
                <Link href={continueHref}>
                  Continue Learning
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/speaking">
                  <Mic className="h-3.5 w-3.5 text-blue-600" />
                  Luyện nói bài này
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
