"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Mic,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { formatStudyDuration } from "@/components/learning/room/learning-helpers";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import { calculatePercent, cn, LEARNING_LEVELS } from "@/lib/utils";

interface LearningViewProps {
  initialSubjectId?: string;
}

export function LearningView({ initialSubjectId }: LearningViewProps) {
  const {
    subjects,
    lessons,
    sentences,
    sentenceProgress,
    resumeState,
    getSentenceProgress,
  } = useDemoStore();

  const [subjectFilter, setSubjectFilter] = useState<string>(
    initialSubjectId && subjects.some((s) => s.id === initialSubjectId)
      ? initialSubjectId
      : "all"
  );

  const resumeLesson = useMemo(
    () => lessons.find((l) => l.id === resumeState.lessonId) ?? lessons[0],
    [lessons, resumeState.lessonId]
  );

  const resumeSentence = useMemo(
    () => sentences.find((s) => s.id === resumeState.sentenceId),
    [sentences, resumeState.sentenceId]
  );

  const summary = useMemo(() => {
    let known = 0;
    let learning = 0;
    let reviewDue = 0;
    let totalSeconds = 0;

    for (const s of sentences) {
      const rec =
        sentenceProgress[s.id] ?? getSentenceProgress(s.id, s.lessonId);
      if (rec.status === "known") known += 1;
      else if (rec.status === "learning") learning += 1;
      else if (rec.status === "review_due") reviewDue += 1;
      totalSeconds += rec.studyTimeSeconds;
    }

    return { known, learning, reviewDue, totalSeconds };
  }, [sentences, sentenceProgress, getSentenceProgress]);

  const filteredLessons = useMemo(() => {
    if (subjectFilter === "all") return lessons;
    return lessons.filter((l) => l.subjectId === subjectFilter);
  }, [lessons, subjectFilter]);

  const subjectsWithLessons = useMemo(() => {
    const ids = new Set(lessons.map((l) => l.subjectId));
    return subjects.filter((s) => ids.has(s.id));
  }, [subjects, lessons]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Khu vực học tập (Learning Room)"
        description="Chọn bài học để vào Phòng học tiếng Anh 4 cấp độ với phát âm chuẩn/chậm, 5 chế độ luyện tập và lưu tiến độ từng câu."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/ai-generator">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Tạo bài học bằng AI
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/speaking">
                <Mic className="h-4 w-4 text-blue-600" />
                Luyện nói
              </Link>
            </Button>
          </div>
        }
      />

      {/* Resume Learning Room Card */}
      {resumeLesson ? (
        <Card className="border-blue-200/80 bg-gradient-to-br from-blue-50/70 via-white to-white">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="core">Tiếp tục phòng học gần nhất</Badge>
                <span className="text-xs font-semibold text-blue-700">
                  {resumeLesson.subjectName}
                </span>
                <Badge variant={LEARNING_LEVELS[resumeState.level].badgeVariant}>
                  {LEARNING_LEVELS[resumeState.level].label}
                </Badge>
              </div>
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                {resumeLesson.title}
              </h2>
              {resumeSentence ? (
                <p className="line-clamp-1 text-sm text-slate-600">
                  Câu đang học: “{resumeSentence.english}”
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link
                  href={`/learning/${resumeLesson.id}?level=${resumeState.level}&sentence=${resumeState.sentenceId}`}
                >
                  Vào Phòng học ngay
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full bg-white sm:w-auto"
              >
                <Link href={`/learning/${resumeLesson.id}?mode=listening`}>
                  <Headphones className="h-4 w-4 text-blue-600" />
                  Luyện nghe
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Quick Progress Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Câu đã nhớ</p>
          <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {summary.known}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Đang học</p>
          <p className="mt-1 text-xl font-bold text-amber-700">
            {summary.learning}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Đến hạn ôn lại</p>
          <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-blue-700">
            <RefreshCw className="h-4 w-4" />
            {summary.reviewDue}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Thời gian luyện câu</p>
          <p className="mt-1 flex items-center gap-1.5 text-xl font-bold text-slate-900">
            <Clock className="h-4 w-4 text-blue-600" />
            {formatStudyDuration(summary.totalSeconds)}
          </p>
        </div>
      </div>

      {/* Subject filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubjectFilter("all")}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
            subjectFilter === "all"
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
          )}
        >
          Tất cả môn học ({lessons.length})
        </button>
        {subjectsWithLessons.map((sub) => {
          const count = lessons.filter((l) => l.subjectId === sub.id).length;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSubjectFilter(sub.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                subjectFilter === sub.id
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
              )}
            >
              {sub.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Lessons List */}
      {filteredLessons.length === 0 ? (
        <EmptyState
          title="Chưa có bài học nào cho môn này"
          description="Bạn có thể tạo bài học thủ công trong trang Môn học hoặc dùng AI tạo nhanh từ giáo án."
          action={
            <Button asChild>
              <Link href="/ai-generator">
                <Sparkles className="h-4 w-4" />
                Tạo bài học bằng AI
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const sub = subjects.find((s) => s.id === lesson.subjectId);
            const SubjectIcon = getSubjectIcon(sub?.slug ?? "tin-hoc");
            const lessonSents = sentences.filter(
              (s) => s.lessonId === lesson.id
            );
            const knownCount = lessonSents.filter((s) => {
              const rec =
                sentenceProgress[s.id] ?? getSentenceProgress(s.id, lesson.id);
              return rec.status === "known";
            }).length;
            const dueCount = lessonSents.filter((s) => {
              const rec =
                sentenceProgress[s.id] ?? getSentenceProgress(s.id, lesson.id);
              return rec.status === "learning" || rec.status === "review_due";
            }).length;
            const percent = calculatePercent(knownCount, lessonSents.length);

            return (
              <Card
                key={lesson.id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardContent className="flex h-full flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        <SubjectIcon className="h-3.5 w-3.5" />
                        {lesson.subjectName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            LEARNING_LEVELS[lesson.recommendedLevel].badgeVariant
                          }
                        >
                          {LEARNING_LEVELS[lesson.recommendedLevel].shortLabel}
                        </Badge>
                        {dueCount > 0 ? (
                          <Badge variant="warning">{dueCount} cần ôn</Badge>
                        ) : null}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {lesson.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {lesson.englishTitle}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Đã nhớ {knownCount}/{lessonSents.length} câu
                        </span>
                        <span className="font-semibold text-blue-700">
                          {percent}%
                        </span>
                      </div>
                      <Progress value={percent} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Button asChild size="sm" className="flex-1">
                      <Link href={`/learning/${lesson.id}`}>
                        <BookOpen className="h-4 w-4" />
                        Vào Phòng học
                      </Link>
                    </Button>
                    {dueCount > 0 ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/learning/${lesson.id}?mode=review`}>
                          <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                          Ôn tập ({dueCount})
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
