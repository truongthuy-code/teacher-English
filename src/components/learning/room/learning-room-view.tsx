"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Languages,
  Mic,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { LearningControls } from "@/components/learning/room/learning-controls";
import {
  formatStudyDuration,
  LEARNING_MODES,
} from "@/components/learning/room/learning-helpers";
import { SentenceCard } from "@/components/learning/room/sentence-card";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import {
  calculatePercent,
  cn,
  LEARNING_LEVELS,
  LEARNING_LEVEL_ORDER,
} from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type { LearningLevel, LearningMode } from "@/types";

interface LearningRoomViewProps {
  lessonId: string;
  initialLevel?: LearningLevel;
  initialMode?: LearningMode;
  initialSentenceId?: string;
}

const MODE_ICONS: Record<
  LearningMode,
  React.ComponentType<{ className?: string }>
> = {
  study: BookOpen,
  listening: Headphones,
  speaking: Mic,
  "vi-to-en": Languages,
  review: RefreshCw,
};

export function LearningRoomView({
  lessonId,
  initialLevel,
  initialMode = "study",
  initialSentenceId,
}: LearningRoomViewProps) {
  const router = useRouter();
  const {
    teacher,
    subjects,
    lessons,
    sentences,
    sentenceProgress,
    resumeState,
    getSentenceProgress,
    updateSentenceStatus,
    recordSentencePractice,
    recordSentenceStudyTime,
    saveSentencePersonalNote,
    toggleSentenceBookmark,
    updateResumeState,
  } = useDemoStore();

  const currentLesson = useMemo(
    () => lessons.find((l) => l.id === lessonId),
    [lessons, lessonId]
  );

  const currentSubject = useMemo(
    () => subjects.find((s) => s.id === currentLesson?.subjectId),
    [subjects, currentLesson]
  );

  const lessonSentences = useMemo(
    () => sentences.filter((s) => s.lessonId === lessonId),
    [sentences, lessonId]
  );

  const initialSentenceMatch = useMemo(() => {
    const targetId =
      initialSentenceId ??
      (resumeState.lessonId === lessonId ? resumeState.sentenceId : undefined);
    if (!targetId) return undefined;
    return lessonSentences.find((s) => s.id === targetId);
  }, [initialSentenceId, resumeState.lessonId, resumeState.sentenceId, lessonId, lessonSentences]);

  const defaultLevel = useMemo<LearningLevel>(() => {
    if (initialLevel) return initialLevel;
    if (initialSentenceMatch) return initialSentenceMatch.level;
    if (resumeState.lessonId === lessonId) return resumeState.level;
    if (currentLesson?.recommendedLevel) {
      const hasRecommended = lessonSentences.some(
        (s) => s.level === currentLesson.recommendedLevel
      );
      if (hasRecommended) return currentLesson.recommendedLevel;
    }
    return lessonSentences[0]?.level ?? "CORE";
  }, [
    initialLevel,
    initialSentenceMatch,
    resumeState.lessonId,
    resumeState.level,
    lessonId,
    currentLesson,
    lessonSentences,
  ]);

  const [selectedLevel, setSelectedLevel] = useState<LearningLevel | "ALL">(
    initialMode === "review" && !initialLevel ? "ALL" : defaultLevel
  );
  const [activeMode, setActiveMode] = useState<LearningMode>(initialMode);
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    if (!initialSentenceMatch) return 0;
    const lvl = initialLevel ?? initialSentenceMatch.level;
    const sameLevel = lessonSentences.filter((s) => s.level === lvl);
    const idx = sameLevel.findIndex((s) => s.id === initialSentenceMatch.id);
    return idx >= 0 ? idx : 0;
  });

  // Progressive disclosure toggles — ALL hidden by default per Stage 7 requirement
  const [showVietnamese, setShowVietnamese] = useState(false);
  const [showIpa, setShowIpa] = useState(false);
  const [showVocabulary, setShowVocabulary] = useState(false);
  const [showGrammar, setShowGrammar] = useState(false);

  // Feedback banner & live session timer
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const pendingSecondsRef = useRef(0);
  const activeSentenceIdRef = useRef<string | null>(null);

  // Sync when navigating between lessons via selector
  useEffect(() => {
    setSelectedLevel(
      initialMode === "review" && !initialLevel ? "ALL" : defaultLevel
    );
    setActiveMode(initialMode);
    setActiveIndex(0);
    setActionFeedback(null);
  }, [lessonId, initialMode, initialLevel, defaultLevel]);

  // Compute due sentences for Review mode (status = learning or review_due)
  const reviewQueueAllLevels = useMemo(() => {
    return lessonSentences.filter((s) => {
      const rec = getSentenceProgress(s.id, lessonId);
      return rec.status === "learning" || rec.status === "review_due";
    });
  }, [lessonSentences, getSentenceProgress, lessonId]);

  const activeQueue = useMemo(() => {
    const base =
      selectedLevel === "ALL"
        ? lessonSentences
        : lessonSentences.filter((s) => s.level === selectedLevel);

    if (activeMode === "review") {
      return base.filter((s) => {
        const rec = getSentenceProgress(s.id, lessonId);
        return rec.status === "learning" || rec.status === "review_due";
      });
    }
    return base;
  }, [lessonSentences, selectedLevel, activeMode, getSentenceProgress, lessonId]);

  const safeIndex = Math.min(activeIndex, Math.max(0, activeQueue.length - 1));
  const currentSentence = activeQueue[safeIndex];
  const currentProgress = currentSentence
    ? getSentenceProgress(currentSentence.id, lessonId)
    : null;

  // Aggregate lesson progress metrics
  const lessonMetrics = useMemo(() => {
    let known = 0;
    let learning = 0;
    let reviewDue = 0;
    let fresh = 0;
    let totalSeconds = 0;
    let totalCorrect = 0;

    for (const s of lessonSentences) {
      const rec = sentenceProgress[s.id] ?? getSentenceProgress(s.id, lessonId);
      if (rec.status === "known") known += 1;
      else if (rec.status === "learning") learning += 1;
      else if (rec.status === "review_due") reviewDue += 1;
      else fresh += 1;
      totalSeconds += rec.studyTimeSeconds;
      totalCorrect += rec.correctCount;
    }

    return {
      known,
      learning,
      reviewDue,
      fresh,
      totalSeconds,
      totalCorrect,
      percent: calculatePercent(known, lessonSentences.length),
    };
  }, [lessonSentences, sentenceProgress, getSentenceProgress, lessonId]);

  // Flush accumulated study seconds cleanly
  const flushStudyTime = useCallback(() => {
    const targetId = activeSentenceIdRef.current;
    const delta = pendingSecondsRef.current;
    if (targetId && delta > 0) {
      pendingSecondsRef.current = 0;
      recordSentenceStudyTime(targetId, delta);
    }
  }, [recordSentenceStudyTime]);

  // Flush previous sentence time whenever switching sentences
  useEffect(() => {
    const nextId = currentSentence?.id ?? null;
    if (activeSentenceIdRef.current && activeSentenceIdRef.current !== nextId) {
      flushStudyTime();
    }
    activeSentenceIdRef.current = nextId;
  }, [currentSentence?.id, flushStudyTime]);

  // Track active study time every second while tab is visible, flushing every 5 seconds
  useEffect(() => {
    if (!currentSentence) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      pendingSecondsRef.current += 1;
      setSessionSeconds((prev) => prev + 1);
      if (pendingSecondsRef.current >= 5) {
        flushStudyTime();
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
      flushStudyTime();
    };
  }, [currentSentence, flushStudyTime]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      audioService.stop();
    };
  }, []);

  // Keep Dashboard Continue Learning synced to exact lesson / level / sentence
  useEffect(() => {
    if (!currentSentence) return;
    updateResumeState({
      lessonId,
      level: currentSentence.level,
      sentenceId: currentSentence.id,
      sentenceIndex: safeIndex,
    });
  }, [currentSentence, lessonId, safeIndex, updateResumeState]);

  const showQuickNotice = useCallback((msg: string) => {
    setActionFeedback(msg);
  }, []);

  const handleSelectMode = (nextMode: LearningMode) => {
    audioService.stop();
    setActiveMode(nextMode);
    setActiveIndex(0);
    setActionFeedback(null);
    if (nextMode === "review") {
      setSelectedLevel("ALL");
    } else if (selectedLevel === "ALL") {
      setSelectedLevel(defaultLevel);
    }
  };

  const handleSelectLevel = (lvl: LearningLevel | "ALL") => {
    audioService.stop();
    setSelectedLevel(lvl);
    setActiveIndex(0);
    setActionFeedback(null);
  };

  const handlePrev = useCallback(() => {
    audioService.stop();
    setActiveIndex((prev) => Math.max(0, prev - 1));
    setActionFeedback(null);
  }, []);

  const handleNext = useCallback(() => {
    audioService.stop();
    setActiveIndex((prev) => Math.min(activeQueue.length - 1, prev + 1));
    setActionFeedback(null);
  }, [activeQueue.length]);

  const handleSkip = useCallback(() => {
    if (activeQueue.length <= 1) return;
    audioService.stop();
    setActiveIndex((prev) => (prev + 1 < activeQueue.length ? prev + 1 : 0));
    showQuickNotice("Đã bỏ qua câu này và chuyển sang câu tiếp theo.");
  }, [activeQueue.length, showQuickNotice]);

  const handleMarkKnown = useCallback(() => {
    if (!currentSentence) return;
    flushStudyTime();
    updateSentenceStatus(currentSentence.id, "known", {
      incrementStudy: true,
      incrementCorrect: true,
    });
    showQuickNotice("✓ Đã đánh dấu 'Tôi đã nhớ' — tiến độ đã được lưu.");
  }, [currentSentence, flushStudyTime, updateSentenceStatus, showQuickNotice]);

  const handleMarkNotYet = useCallback(() => {
    if (!currentSentence) return;
    flushStudyTime();
    updateSentenceStatus(currentSentence.id, "learning", {
      incrementStudy: true,
      incrementCorrect: false,
    });
    showQuickNotice(
      "Đã đánh dấu 'Chưa nhớ' — câu này sẽ xuất hiện trong Chế độ Ôn tập."
    );
  }, [currentSentence, flushStudyTime, updateSentenceStatus, showQuickNotice]);

  const handleMarkReviewDue = useCallback(() => {
    if (!currentSentence) return;
    flushStudyTime();
    updateSentenceStatus(currentSentence.id, "review_due", {
      incrementStudy: true,
    });
    showQuickNotice(
      "Đã đưa vào danh sách 'Cần ôn lại' (Review due) để nhắc ôn sau."
    );
  }, [currentSentence, flushStudyTime, updateSentenceStatus, showQuickNotice]);

  const handleToggleFavorite = useCallback(() => {
    if (!currentSentence) return;
    const nextFav = !currentSentence.isBookmarked;
    toggleSentenceBookmark(currentSentence.id);
    showQuickNotice(
      nextFav
        ? "Đã thêm câu vào danh sách Yêu thích."
        : "Đã bỏ câu khỏi danh sách Yêu thích."
    );
  }, [currentSentence, toggleSentenceBookmark, showQuickNotice]);

  const handleToggleAllDetails = () => {
    const allOpen =
      showVietnamese && showIpa && showVocabulary && showGrammar;
    setShowVietnamese(!allOpen);
    setShowIpa(!allOpen);
    setShowVocabulary(!allOpen);
    setShowGrammar(!allOpen);
  };

  // Desktop Keyboard Shortcuts (strictly ignored when typing inside form controls)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!currentSentence) return;

      const key = event.key.toLowerCase();
      if (event.code === "Space") {
        event.preventDefault();
        audioService.togglePlayPause(currentSentence.english, {
          lang: teacher.preferredVoice,
          rate: teacher.preferredSpeechRate || 1.0,
        });
      } else if (key === "s") {
        event.preventDefault();
        audioService.playSlow(currentSentence.english, {
          lang: teacher.preferredVoice,
        });
      } else if (key === "r") {
        event.preventDefault();
        audioService.replay(currentSentence.english, {
          lang: teacher.preferredVoice,
        });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      } else if (key === "1") {
        event.preventDefault();
        handleMarkKnown();
      } else if (key === "2") {
        event.preventDefault();
        handleMarkNotYet();
      } else if (key === "3") {
        event.preventDefault();
        handleMarkReviewDue();
      } else if (key === "f") {
        event.preventDefault();
        handleToggleFavorite();
      } else if (key === "v") {
        event.preventDefault();
        setShowVietnamese((prev) => !prev);
      } else if (key === "n") {
        event.preventDefault();
        handleSkip();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentSentence,
    teacher.preferredVoice,
    teacher.preferredSpeechRate,
    handlePrev,
    handleNext,
    handleMarkKnown,
    handleMarkNotYet,
    handleMarkReviewDue,
    handleToggleFavorite,
    handleSkip,
  ]);

  if (!currentLesson) {
    return (
      <div className="mx-auto max-w-3xl py-6">
        <EmptyState
          title="Không tìm thấy bài học này"
          description="Bài học có thể đã bị xóa hoặc đường dẫn không hợp lệ. Hãy chọn một bài học khác từ Khu vực học tập."
          action={
            <Button asChild>
              <Link href="/learning">
                <ArrowLeft className="h-4 w-4" />
                Quay lại Khu vực học tập
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const SubjectIcon = getSubjectIcon(currentSubject?.slug ?? "tin-hoc");
  const activeModeMeta =
    LEARNING_MODES.find((m) => m.id === activeMode) ?? LEARNING_MODES[0];

  return (
    <div className="mx-auto max-w-4xl space-y-4 sm:space-y-5">
      {/* Top Room Header: Back link + Subject + Lesson + Quick Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/learning"
              className="inline-flex items-center gap-1 font-medium text-slate-500 transition-colors hover:text-blue-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Chọn bài học
            </Link>
            <span className="text-slate-300">/</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
              <SubjectIcon className="h-3.5 w-3.5" />
              {currentLesson.subjectName}
            </span>
          </div>

          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {currentLesson.title}
          </h1>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {currentLesson.englishTitle}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <label htmlFor="room-lesson-switcher" className="sr-only">
            Chuyển nhanh sang bài học khác
          </label>
          <select
            id="room-lesson-switcher"
            value={lessonId}
            onChange={(e) => router.push(`/learning/${e.target.value}`)}
            className="h-9 max-w-[220px] truncate rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.subjectName} — {l.title}
              </option>
            ))}
          </select>

          <Button asChild variant="outline" size="sm" className="h-9 bg-white">
            <Link
              href={`/ai-generator?lesson=${currentLesson.id}&subject=${currentLesson.subjectId}`}
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              <span className="hidden sm:inline">Tạo thêm câu AI</span>
              <span className="sm:hidden">Tạo AI</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Progress & Level Bar Card */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          {/* Progress header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className="font-semibold text-slate-900">
                Tiến độ bài học:{" "}
                <span className="text-blue-700">
                  {lessonMetrics.known}/{lessonSentences.length} câu đã nhớ (
                  {lessonMetrics.percent}%)
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                Phiên này: {formatStudyDuration(sessionSeconds)} • Tổng:{" "}
                {formatStudyDuration(lessonMetrics.totalSeconds)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                Đã nhớ: {lessonMetrics.known}
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">
                Đang học: {lessonMetrics.learning}
              </span>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">
                Cần ôn: {lessonMetrics.reviewDue}
              </span>
            </div>
          </div>

          <Progress value={lessonMetrics.percent} />

          {/* 5 Learning Modes Tabs */}
          <div className="space-y-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {LEARNING_MODES.map((modeItem) => {
                const Icon = MODE_ICONS[modeItem.id];
                const isActive = activeMode === modeItem.id;
                const badgeCount =
                  modeItem.id === "review" ? reviewQueueAllLevels.length : null;
                return (
                  <button
                    key={modeItem.id}
                    type="button"
                    onClick={() => handleSelectMode(modeItem.id)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all",
                      isActive
                        ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{modeItem.shortLabel}</span>
                    {badgeCount !== null ? (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-blue-100 text-blue-700"
                        )}
                      >
                        {badgeCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">{activeModeMeta.description}</p>
          </div>

          {/* 4-Level Selector (plus All Levels pill in Review mode) */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LEARNING_LEVEL_ORDER.map((lvl) => {
              const lvlSentences = lessonSentences.filter(
                (s) => s.level === lvl
              );
              const lvlKnown = lvlSentences.filter((s) => {
                const rec =
                  sentenceProgress[s.id] ?? getSentenceProgress(s.id, lessonId);
                return rec.status === "known";
              }).length;
              const isSelected = selectedLevel === lvl;

              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleSelectLevel(lvl)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all",
                    isSelected
                      ? "border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-600/20"
                      : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-blue-200 hover:bg-white"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-xs font-bold">
                      {LEARNING_LEVELS[lvl].shortLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-blue-700">
                      {lvlKnown}/{lvlSentences.length}
                    </span>
                  </div>
                  <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                    {LEARNING_LEVELS[lvl].vietnameseTitle}
                  </span>
                </button>
              );
            })}
          </div>

          {activeMode === "review" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/60 px-3 py-2 text-xs text-blue-900">
              <span>
                Đang ở <strong>Chế độ Ôn tập</strong> — chỉ hiển thị các câu có trạng thái{" "}
                <em>Đang học</em> hoặc <em>Cần ôn lại</em>.
              </span>
              {selectedLevel !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => handleSelectLevel("ALL")}
                  className="font-semibold text-blue-700 underline underline-offset-2"
                >
                  Xem cả 4 cấp độ ({reviewQueueAllLevels.length} câu)
                </button>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Action Confirmation Toast */}
      {actionFeedback ? (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs font-medium text-blue-900"
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-blue-700 hover:underline"
          >
            Đóng
          </button>
        </div>
      ) : null}

      {/* Main Sentence Card OR Contextual Empty State */}
      {lessonSentences.length === 0 ? (
        <EmptyState
          title="Bài học này chưa có câu tiếng Anh nào"
          description="Hãy dùng AI Lesson Generator để tạo nhanh bộ câu 4 cấp độ (CORE → EXPANSION 3) từ giáo án của bài học này."
          action={
            <Button asChild>
              <Link
                href={`/ai-generator?lesson=${currentLesson.id}&subject=${currentLesson.subjectId}`}
              >
                <Sparkles className="h-4 w-4" />
                ✨ Tạo bài học tiếng Anh bằng AI
              </Link>
            </Button>
          }
        />
      ) : !currentSentence || !currentProgress ? (
        <EmptyState
          title={
            activeMode === "review"
              ? "Tuyệt vời! Không còn câu nào cần ôn lại"
              : "Chưa có câu nào ở cấp độ này"
          }
          description={
            activeMode === "review"
              ? "Tất cả các câu ở phạm vi hiện tại đã được đánh dấu nhớ hoặc chưa có câu nào cần ôn. Bạn có thể chuyển sang Chế độ Học câu hoặc Luyện nghe."
              : "Bạn hãy chọn cấp độ khác của bài học hoặc tạo thêm câu bằng AI."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {activeMode === "review" &&
              selectedLevel !== "ALL" &&
              reviewQueueAllLevels.length > 0 ? (
                <Button onClick={() => handleSelectLevel("ALL")}>
                  Ôn cả 4 cấp độ ({reviewQueueAllLevels.length} câu)
                </Button>
              ) : null}
              {activeMode === "review" ? (
                <Button
                  variant="outline"
                  onClick={() => handleSelectMode("study")}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Chuyển sang Học câu
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() =>
                    handleSelectLevel(lessonSentences[0]?.level ?? "CORE")
                  }
                >
                  Xem cấp độ có sẵn câu
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          <SentenceCard
            sentence={currentSentence}
            progress={currentProgress}
            mode={activeMode}
            sentenceIndex={safeIndex}
            totalSentences={activeQueue.length}
            preferredLang={teacher.preferredVoice}
            preferredRate={teacher.preferredSpeechRate || 1.0}
            showVietnamese={showVietnamese}
            showIpa={showIpa}
            showVocabulary={showVocabulary}
            showGrammar={showGrammar}
            onToggleVietnamese={() => setShowVietnamese((prev) => !prev)}
            onToggleIpa={() => setShowIpa((prev) => !prev)}
            onToggleVocabulary={() => setShowVocabulary((prev) => !prev)}
            onToggleGrammar={() => setShowGrammar((prev) => !prev)}
            onToggleAllDetails={handleToggleAllDetails}
            onRecordPractice={(isCorrect) => {
              flushStudyTime();
              recordSentencePractice(currentSentence.id, { isCorrect });
            }}
            onSavePersonalNote={(note) =>
              saveSentencePersonalNote(currentSentence.id, note)
            }
          />

          <Card className="border-slate-200/80">
            <CardContent className="p-4 sm:p-5">
              <LearningControls
                status={currentProgress.status}
                isFavorite={currentSentence.isBookmarked}
                canGoPrev={safeIndex > 0}
                canGoNext={safeIndex < activeQueue.length - 1}
                currentIndex={safeIndex}
                totalCount={activeQueue.length}
                onMarkKnown={handleMarkKnown}
                onMarkNotYet={handleMarkNotYet}
                onMarkReviewDue={handleMarkReviewDue}
                onToggleFavorite={handleToggleFavorite}
                onPrev={handlePrev}
                onNext={handleNext}
                onSkip={handleSkip}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
