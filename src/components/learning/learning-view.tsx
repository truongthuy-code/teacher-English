"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  Lightbulb,
  Mic,
  Volume2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/state-banner";
import { speakEnglishText } from "@/lib/speech";
import {
  calculatePercent,
  cn,
  LEARNING_LEVELS,
  LEARNING_LEVEL_ORDER,
} from "@/lib/utils";
import type { LearningLevel } from "@/types";

interface LearningViewProps {
  initialLessonId?: string;
  initialSubjectId?: string;
  initialLevel?: LearningLevel;
  initialSentenceId?: string;
  initialFilter?: "all" | "unlearned";
}

export function LearningView({
  initialLessonId,
  initialSubjectId,
  initialLevel,
  initialSentenceId,
  initialFilter = "all",
}: LearningViewProps) {
  const {
    teacher,
    lessons,
    sentences,
    resumeState,
    toggleSentenceLearned,
    toggleSentenceBookmark,
    updateResumeState,
  } = useDemoStore();

  const resolvedLessonId = useMemo(() => {
    if (initialLessonId && lessons.some((l) => l.id === initialLessonId)) {
      return initialLessonId;
    }
    if (initialSubjectId) {
      const bySubject = lessons.find((l) => l.subjectId === initialSubjectId);
      if (bySubject) return bySubject.id;
    }
    if (lessons.some((l) => l.id === resumeState.lessonId)) {
      return resumeState.lessonId;
    }
    return lessons[0]?.id ?? "";
  }, [initialLessonId, initialSubjectId, lessons, resumeState.lessonId]);

  const [selectedLessonId, setSelectedLessonId] =
    useState<string>(resolvedLessonId);

  const initialSentenceMatch = useMemo(() => {
    const targetId = initialSentenceId ?? resumeState.sentenceId;
    return sentences.find(
      (s) => s.id === targetId && s.lessonId === resolvedLessonId
    );
  }, [initialSentenceId, resumeState.sentenceId, sentences, resolvedLessonId]);

  const [selectedLevel, setSelectedLevel] = useState<LearningLevel>(
    initialLevel ??
      initialSentenceMatch?.level ??
      (resolvedLessonId === resumeState.lessonId ? resumeState.level : "CORE")
  );
  const [onlyUnlearned, setOnlyUnlearned] = useState(
    initialFilter === "unlearned"
  );
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (!initialSentenceMatch) return 0;
    const sameLevel = sentences.filter(
      (s) =>
        s.lessonId === resolvedLessonId &&
        s.level === (initialLevel ?? initialSentenceMatch.level)
    );
    const idx = sameLevel.findIndex((s) => s.id === initialSentenceMatch.id);
    return idx >= 0 ? idx : 0;
  });
  const [showVietnamese, setShowVietnamese] = useState(true);
  const [speakingRate, setSpeakingRate] = useState<"normal" | "slow" | null>(
    null
  );

  const currentLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) ?? lessons[0],
    [lessons, selectedLessonId]
  );

  const lessonSentences = useMemo(
    () => sentences.filter((s) => s.lessonId === selectedLessonId),
    [sentences, selectedLessonId]
  );

  const levelSentences = useMemo(() => {
    const byLevel = lessonSentences.filter((s) => s.level === selectedLevel);
    return onlyUnlearned ? byLevel.filter((s) => !s.isLearned) : byLevel;
  }, [lessonSentences, selectedLevel, onlyUnlearned]);

  const safeIndex = Math.min(
    activeIndex,
    Math.max(0, levelSentences.length - 1)
  );
  const currentSentence = levelSentences[safeIndex];

  // Sync teacher's resume position into shared store so Dashboard Continue Learning opens right here
  useEffect(() => {
    if (!currentSentence) return;
    updateResumeState({
      lessonId: selectedLessonId,
      level: selectedLevel,
      sentenceId: currentSentence.id,
      sentenceIndex: safeIndex,
    });
  }, [
    currentSentence,
    selectedLessonId,
    selectedLevel,
    safeIndex,
    updateResumeState,
  ]);

  const learnedInLesson = lessonSentences.filter((s) => s.isLearned).length;
  const lessonProgressPercent = calculatePercent(
    learnedInLesson,
    lessonSentences.length
  );

  const levelMeta = LEARNING_LEVELS[selectedLevel];

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setActiveIndex(0);
  };

  const handleSelectLevel = (level: LearningLevel) => {
    setSelectedLevel(level);
    setActiveIndex(0);
  };

  const handlePlayAudio = (mode: "normal" | "slow") => {
    if (!currentSentence) return;
    speakEnglishText(currentSentence.english, {
      lang: teacher.preferredVoice,
      rate: mode === "slow" ? 0.72 : teacher.preferredSpeechRate || 0.92,
      onStart: () => setSpeakingRate(mode),
      onEnd: () => setSpeakingRate(null),
      onError: () => setSpeakingRate(null),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Khu vực học tiếng Anh"
        description="Học nhẹ nhàng từng câu từ giáo án của bạn — vị trí học được tự động lưu cho nút Continue Learning."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={onlyUnlearned ? "secondary" : "outline"}
              size="sm"
              onClick={() => {
                setOnlyUnlearned((prev) => !prev);
                setActiveIndex(0);
              }}
            >
              <Filter className="h-3.5 w-3.5" />
              {onlyUnlearned ? "Đang lọc: Chưa thuộc" : "Chỉ câu chưa nhớ"}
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

      {/* Lesson switcher */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {lessons.map((lesson) => {
          const isActive = lesson.id === selectedLessonId;
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => handleSelectLesson(lesson.id)}
              className={cn(
                "shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition-all",
                isActive
                  ? "border-blue-600 bg-blue-50/70 text-blue-950 shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-200"
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">
                {lesson.subjectName}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {lesson.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Lesson Progress & 4-Level Selector */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {currentLesson?.title}
              </p>
              <p className="text-xs text-slate-500">
                {currentLesson?.englishTitle}
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-700">
              Đã thuộc {learnedInLesson}/{lessonSentences.length} câu (
              {lessonProgressPercent}%)
            </span>
          </div>
          <Progress value={lessonProgressPercent} />

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LEARNING_LEVEL_ORDER.map((lvl) => {
              const count = lessonSentences.filter((s) => s.level === lvl).length;
              const active = lvl === selectedLevel;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleSelectLevel(lvl)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all",
                    active
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-blue-200 hover:bg-blue-50/50"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-xs font-bold">
                      {LEARNING_LEVELS[lvl].shortLabel}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-500"
                      )}
                    >
                      {count} câu
                    </span>
                  </div>
                  <span
                    className={cn(
                      "mt-1 line-clamp-1 text-[11px]",
                      active ? "text-blue-100" : "text-slate-500"
                    )}
                  >
                    {LEARNING_LEVELS[lvl].vietnameseTitle}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="rounded-lg bg-blue-50/60 px-3 py-2 text-xs text-blue-900">
            <span className="font-semibold">{levelMeta.label}:</span>{" "}
            {levelMeta.description}
          </p>
        </CardContent>
      </Card>

      {/* Active Sentence Learning Card */}
      {!currentSentence ? (
        <EmptyState
          title={
            onlyUnlearned
              ? "Bạn đã thuộc hết các câu ở cấp độ này!"
              : "Chưa có câu nào ở cấp độ này"
          }
          description={
            onlyUnlearned
              ? "Tuyệt vời! Bạn có thể tắt bộ lọc 'Chỉ câu chưa nhớ' để ôn lại hoặc chuyển sang cấp độ tiếp theo."
              : "Hãy chọn cấp độ khác của bài học để tiếp tục luyện tập."
          }
          action={
            onlyUnlearned ? (
              <Button variant="outline" onClick={() => setOnlyUnlearned(false)}>
                Hiển thị tất cả câu
              </Button>
            ) : null
          }
        />
      ) : (
        <Card className="border-blue-100 shadow-sm">
          <CardContent className="space-y-5 p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
                <span className="text-xs font-medium text-slate-500">
                  Câu {safeIndex + 1} / {levelSentences.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowVietnamese((prev) => !prev)}
                  className="text-xs text-slate-600"
                >
                  {showVietnamese ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Ẩn nghĩa
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Hiện nghĩa
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleSentenceBookmark(currentSentence.id)}
                  aria-label="Lưu mẫu câu"
                  className={cn(
                    "h-8 w-8",
                    currentSentence.isBookmarked
                      ? "text-blue-600"
                      : "text-slate-400"
                  )}
                >
                  <Bookmark
                    className={cn(
                      "h-4 w-4",
                      currentSentence.isBookmarked && "fill-blue-600"
                    )}
                  />
                </Button>
              </div>
            </div>

            {/* Clear, prominent English sentence */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:p-6">
              <p className="text-xl font-bold leading-relaxed tracking-tight text-slate-900 sm:text-2xl">
                {currentSentence.english}
              </p>
              <p className="mt-2 text-sm font-medium text-blue-600">
                {currentSentence.phoneticHint}
              </p>

              {showVietnamese ? (
                <p className="mt-3 border-t border-slate-200/80 pt-3 text-base leading-relaxed text-slate-700">
                  {currentSentence.vietnamese}
                </p>
              ) : (
                <p className="mt-3 border-t border-slate-200/80 pt-3 text-xs italic text-slate-400">
                  Đang ẩn nghĩa tiếng Việt để bạn tự nhớ lại. Nhấn “Hiện nghĩa” để kiểm tra.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => handlePlayAudio("normal")}
                >
                  <Volume2 className="h-4 w-4" />
                  {speakingRate === "normal"
                    ? "Đang đọc..."
                    : "Nghe phát âm chuẩn"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handlePlayAudio("slow")}
                >
                  <Volume2 className="h-4 w-4 text-blue-600" />
                  {speakingRate === "slow"
                    ? "Đang đọc chậm..."
                    : "Nghe chậm (0.75x)"}
                </Button>
              </div>
            </div>

            {/* Key Vocabulary */}
            {currentSentence.keyVocabulary.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Từ vựng trọng tâm
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {currentSentence.keyVocabulary.map((vocab) => (
                    <button
                      key={vocab.word}
                      type="button"
                      onClick={() => speakEnglishText(vocab.word, { rate: 0.85 })}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {vocab.word}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            ({vocab.partOfSpeech})
                          </span>
                        </p>
                        <p className="text-xs text-slate-600">{vocab.meaning}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-medium text-blue-600">
                          {vocab.phonetic}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Teaching context & grammar tip */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5">
                <p className="text-xs font-semibold text-blue-800">
                  Ngữ cảnh dùng trên lớp
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {currentSentence.teachingContext}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Lightbulb className="h-3.5 w-3.5 text-blue-600" />
                  Mẹo ghi nhớ nhanh
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {currentSentence.grammarTip}
                </p>
              </div>
            </div>

            {/* One-handed action controls */}
            <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant={currentSentence.isLearned ? "secondary" : "default"}
                className="w-full sm:w-auto"
                onClick={() => toggleSentenceLearned(currentSentence.id)}
              >
                <CheckCircle2 className="h-4 w-4" />
                {currentSentence.isLearned
                  ? "Đã thuộc câu này"
                  : "Đánh dấu đã thuộc"}
              </Button>

              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button
                  type="button"
                  variant="outline"
                  disabled={safeIndex === 0}
                  onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Câu trước
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={safeIndex >= levelSentences.length - 1}
                  onClick={() =>
                    setActiveIndex((prev) =>
                      Math.min(levelSentences.length - 1, prev + 1)
                    )
                  }
                >
                  Câu tiếp theo
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
