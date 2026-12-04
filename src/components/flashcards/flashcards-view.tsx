"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Headphones,
  HelpCircle,
  Languages,
  Layers,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Turtle,
  Volume2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/state-banner";
import { calculatePercent, cn, LEARNING_LEVELS } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import {
  isItemDue,
  makeSrsRecordId,
  makeVocabKey,
  SRS_STATUS_META,
} from "@/services/srs/sm2";
import type { FlashcardMode, LearningLevel, SrsRating, SrsStatus } from "@/types";

export type DailyReviewFocus =
  | "all"
  | "due-sentences"
  | "due-vocab"
  | "hard"
  | "recent-wrong";

interface FlashcardsViewProps {
  initialLessonId?: string;
  initialMode?: FlashcardMode;
  initialDailySession?: boolean;
  initialFocus?: DailyReviewFocus;
}

interface FlashcardDeckItem {
  id: string;
  itemType: "sentence" | "vocabulary";
  itemId: string;
  lessonId: string;
  subjectId: string;
  subjectName: string;
  lessonTitle: string;
  level: LearningLevel;
  english: string;
  vietnamese: string;
  phonetic: string;
  partOfSpeech?: string;
  sentenceId?: string;
  contextHint?: string;
  grammarTip?: string;
  reasonTag?: string;
}

const FLASHCARD_MODES: {
  id: FlashcardMode;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "en-to-vi", label: "English → Vietnamese", shortLabel: "Anh → Việt", icon: Languages },
  { id: "vi-to-en", label: "Vietnamese → English", shortLabel: "Việt → Anh", icon: Languages },
  { id: "vocabulary", label: "Vocabulary", shortLabel: "Từ vựng", icon: BookOpen },
  { id: "sentence", label: "Sentence", shortLabel: "Mẫu câu", icon: Layers },
  { id: "listening", label: "Listening Flashcard", shortLabel: "Luyện nghe", icon: Headphones },
];

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mm = String(Math.floor(safe / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function FlashcardsView({
  initialLessonId,
  initialMode = "en-to-vi",
  initialDailySession = false,
  initialFocus = "all",
}: FlashcardsViewProps) {
  const {
    teacher,
    subjects,
    lessons,
    sentences,
    reviewSchedule,
    vocabularyProgress,
    recentWrongSentenceIds,
    recordSrsReview,
  } = useDemoStore();

  const [isDailySession, setIsDailySession] = useState(initialDailySession);
  const [dailyFocus, setDailyFocus] = useState<DailyReviewFocus>(initialFocus);
  const [mode, setMode] = useState<FlashcardMode>(initialMode);
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [lessonFilter, setLessonFilter] = useState<string>(
    initialLessonId && lessons.some((l) => l.id === initialLessonId)
      ? initialLessonId
      : "all"
  );

  // Interactive session state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [rememberedCount, setRememberedCount] = useState(0);
  const [hardCount, setHardCount] = useState(0);
  const [forgotCount, setForgotCount] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [lastSrsFeedback, setLastSrsFeedback] = useState<string | null>(null);
  const [requeuedIds, setRequeuedIds] = useState<string[]>([]);

  // 5-minute countdown timer for Daily Review session
  const [remainingSeconds, setRemainingSeconds] = useState(300);

  useEffect(() => {
    if (!isDailySession || sessionDone) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isDailySession, sessionDone]);

  useEffect(() => {
    return () => {
      audioService.stop();
    };
  }, []);

  const subjectMap = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );
  const lessonMap = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons]
  );

  // Build full sentence & vocabulary flashcard pool
  const { allSentenceCards, allVocabCards } = useMemo(() => {
    const sCards: FlashcardDeckItem[] = [];
    const vCards: FlashcardDeckItem[] = [];
    const seenVocab = new Set<string>();

    for (const s of sentences) {
      const lesson = lessonMap.get(s.lessonId);
      const subject = subjectMap.get(s.subjectId);
      const subjectName = subject?.name ?? lesson?.subjectName ?? "Môn học";
      const lessonTitle = lesson?.title ?? "Bài học";

      sCards.push({
        id: `fc-sent-${s.id}`,
        itemType: "sentence",
        itemId: s.id,
        lessonId: s.lessonId,
        subjectId: s.subjectId,
        subjectName,
        lessonTitle,
        level: s.level,
        english: s.english,
        vietnamese: s.vietnamese,
        phonetic: s.phoneticHint,
        sentenceId: s.id,
        contextHint: s.usageContext || s.teachingContext,
        grammarTip: s.sentencePattern || s.grammarTip,
      });

      for (const v of s.keyVocabulary) {
        const vocabKey = makeVocabKey(s.lessonId, v.word);
        if (seenVocab.has(vocabKey)) continue;
        seenVocab.add(vocabKey);

        vCards.push({
          id: `fc-vocab-${vocabKey}`,
          itemType: "vocabulary",
          itemId: vocabKey,
          lessonId: s.lessonId,
          subjectId: s.subjectId,
          subjectName,
          lessonTitle,
          level: s.level,
          english: v.word,
          vietnamese: v.meaning,
          phonetic: v.phonetic,
          partOfSpeech: v.partOfSpeech,
          sentenceId: s.id,
          contextHint: `Trong câu: "${s.english}"`,
          grammarTip: v.example ? `Ví dụ: ${v.example}` : s.vietnamese,
        });
      }
    }

    return { allSentenceCards: sCards, allVocabCards: vCards };
  }, [sentences, lessonMap, subjectMap]);

  // Compute SRS breakdown stats across all schedules
  const srsStats = useMemo(() => {
    const counts: Record<SrsStatus, number> = {
      new: 0,
      learning: 0,
      review: 0,
      mastered: 0,
    };
    const nowMs = Date.now();
    let dueCount = 0;

    for (const rec of Object.values(reviewSchedule)) {
      counts[rec.status] = (counts[rec.status] ?? 0) + 1;
      if (rec.status !== "new" && isItemDue(rec.nextReviewAt, nowMs)) {
        dueCount += 1;
      }
    }
    return { counts, dueCount };
  }, [reviewSchedule]);

  // Snapshot deck when filters/mode change so rating cards doesn't unexpectedly shift current index
  const baseDeck = useMemo<FlashcardDeckItem[]>(() => {
    const nowMs = Date.now();

    if (isDailySession) {
      const picked: FlashcardDeckItem[] = [];
      const seen = new Set<string>();

      const pushIfNew = (card: FlashcardDeckItem, reasonTag: string) => {
        if (seen.has(card.id)) return;
        seen.add(card.id);
        picked.push({ ...card, reasonTag });
      };

      // 1. Recent wrong sentences from quizzes/flashcards
      if (dailyFocus === "all" || dailyFocus === "recent-wrong") {
        for (const wrongId of recentWrongSentenceIds) {
          const found = allSentenceCards.find((c) => c.itemId === wrongId);
          if (found) pushIfNew(found, "Câu sai gần đây");
        }
      }

      // 2. Hard items
      if (dailyFocus === "all" || dailyFocus === "hard") {
        for (const card of [...allSentenceCards, ...allVocabCards]) {
          const rec = reviewSchedule[makeSrsRecordId(card.itemType, card.itemId)];
          if (rec && (rec.difficultyRating === "hard" || rec.lapses >= 2)) {
            pushIfNew(card, "Câu khó nhớ");
          }
        }
      }

      // 3. Due sentences
      if (dailyFocus === "all" || dailyFocus === "due-sentences") {
        for (const card of allSentenceCards) {
          const rec = reviewSchedule[makeSrsRecordId("sentence", card.itemId)];
          if (rec && rec.status !== "new" && isItemDue(rec.nextReviewAt, nowMs)) {
            pushIfNew(card, "Câu đến hạn ôn");
          }
        }
      }

      // 4. Due vocabulary
      if (dailyFocus === "all" || dailyFocus === "due-vocab") {
        for (const card of allVocabCards) {
          const vRec = vocabularyProgress[card.itemId];
          if (vRec && vRec.status !== "new" && isItemDue(vRec.nextReviewAt, nowMs)) {
            pushIfNew(card, "Từ đến hạn ôn");
          }
        }
      }

      return picked.slice(0, 12);
    }

    const pool = mode === "vocabulary" ? allVocabCards : allSentenceCards;
    return pool.filter((card) => {
      if (subjectFilter !== "all" && card.subjectId !== subjectFilter) {
        return false;
      }
      if (lessonFilter !== "all" && card.lessonId !== lessonFilter) {
        return false;
      }
      return true;
    });
  }, [
    isDailySession,
    dailyFocus,
    mode,
    subjectFilter,
    lessonFilter,
    allSentenceCards,
    allVocabCards,
    recentWrongSentenceIds,
    reviewSchedule,
    vocabularyProgress,
  ]);

  // Freeze active session queue so items don't vanish mid-session when rated "remembered"
  const [sessionQueue, setSessionQueue] = useState<FlashcardDeckItem[]>(baseDeck);

  useEffect(() => {
    setSessionQueue(baseDeck);
    setCurrentIndex(0);
    setIsFlipped(false);
    setReviewedCount(0);
    setRememberedCount(0);
    setHardCount(0);
    setForgotCount(0);
    setSessionDone(false);
    setLastSrsFeedback(null);
    setRequeuedIds([]);
    setRemainingSeconds(300);
    // Only re-initialize queue when user intentionally changes deck/mode/session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDailySession, dailyFocus, mode, subjectFilter, lessonFilter]);

  const currentCard = sessionQueue[currentIndex];
  const currentSrsRecord = currentCard
    ? reviewSchedule[makeSrsRecordId(currentCard.itemType, currentCard.itemId)]
    : undefined;

  const progressPercent = calculatePercent(
    sessionDone ? sessionQueue.length : reviewedCount,
    Math.max(1, sessionQueue.length)
  );

  const handlePlayAudio = useCallback(
    (slow = false) => {
      if (!currentCard) return;
      if (slow) {
        audioService.playSlow(currentCard.english, {
          lang: teacher.preferredVoice,
        });
      } else {
        audioService.playNormal(currentCard.english, {
          lang: teacher.preferredVoice,
        });
      }
    },
    [currentCard, teacher.preferredVoice]
  );

  const handleRate = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;
      audioService.stop();

      const { updated, intervalLabel } = recordSrsReview(
        currentCard.itemType,
        currentCard.itemId,
        rating,
        {
          lessonId: currentCard.lessonId,
          subjectId: currentCard.subjectId,
          label: currentCard.english,
          meaning: currentCard.vietnamese,
          phonetic: currentCard.phonetic,
          partOfSpeech: currentCard.partOfSpeech,
          sentenceId: currentCard.sentenceId,
        }
      );

      setReviewedCount((prev) => prev + 1);
      if (rating === "remembered") setRememberedCount((prev) => prev + 1);
      else if (rating === "hard") setHardCount((prev) => prev + 1);
      else setForgotCount((prev) => prev + 1);

      const statusLabel = SRS_STATUS_META[updated.status].label;
      setLastSrsFeedback(
        `Lịch ôn SM-2 đã lưu: ${intervalLabel} • Trạng thái mới: ${statusLabel}`
      );

      // If "forgot", requeue once at end of current session so teacher reinforces immediately
      let nextQueueLength = sessionQueue.length;
      if (rating === "forgot" && !requeuedIds.includes(currentCard.id)) {
        setRequeuedIds((prev) => [...prev, currentCard.id]);
        setSessionQueue((prev) => [
          ...prev,
          { ...currentCard, reasonTag: "Ôn lại trong phiên (Chưa nhớ)" },
        ]);
        nextQueueLength += 1;
      }

      if (currentIndex + 1 >= nextQueueLength) {
        setSessionDone(true);
      } else {
        setCurrentIndex((prev) => prev + 1);
        setIsFlipped(false);
      }
    },
    [currentCard, recordSrsReview, sessionQueue.length, requeuedIds, currentIndex]
  );

  const handleRestartDeck = () => {
    audioService.stop();
    setSessionQueue(baseDeck);
    setCurrentIndex(0);
    setIsFlipped(false);
    setReviewedCount(0);
    setRememberedCount(0);
    setHardCount(0);
    setForgotCount(0);
    setSessionDone(false);
    setLastSrsFeedback(null);
    setRequeuedIds([]);
    setRemainingSeconds(300);
  };

  const filteredLessonsForSelect = useMemo(() => {
    if (subjectFilter === "all") return lessons;
    return lessons.filter((l) => l.subjectId === subjectFilter);
  }, [lessons, subjectFilter]);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title={
          isDailySession
            ? "Ôn tập 5 phút (Daily Review)"
            : "Flashcards & Lặp lại ngắt quãng (SM-2)"
        }
        description={
          isDailySession
            ? "Phiên ôn ngắn ưu tiên câu/từ đến hạn ôn, câu khó và các câu trả lời sai gần đây."
            : "Luyện ghi nhớ nhanh câu tiếng Anh và từ vựng từ giáo án với 5 chế độ lật thẻ và lịch ôn SM-2 tự động."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={isDailySession ? "default" : "outline"}
              onClick={() => {
                setIsDailySession((prev) => !prev);
                setDailyFocus("all");
              }}
            >
              <Clock className="h-4 w-4" />
              {isDailySession ? "Đang ôn 5 phút" : "Ôn tập 5 phút"}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/quizzes">
                <ClipboardCheck className="h-4 w-4 text-blue-600" />
                Làm bài kiểm tra
              </Link>
            </Button>
          </div>
        }
      />

      {/* Spaced Repetition Status Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(["new", "learning", "review", "mastered"] as SrsStatus[]).map(
          (statusKey) => (
            <div
              key={statusKey}
              className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-3"
            >
              <p className="text-[11px] font-medium text-slate-500">
                {SRS_STATUS_META[statusKey].label}
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {srsStats.counts[statusKey]}
              </p>
            </div>
          )
        )}
      </div>

      {/* Mode & Deck Controls */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          {isDailySession ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["all", "Tất cả mục ưu tiên"],
                    ["due-sentences", "Câu đến hạn"],
                    ["due-vocab", "Từ đến hạn"],
                    ["hard", "Câu khó"],
                    ["recent-wrong", "Sai gần đây"],
                  ] as [DailyReviewFocus, string][]
                ).map(([focusKey, label]) => (
                  <button
                    key={focusKey}
                    type="button"
                    onClick={() => setDailyFocus(focusKey)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                      dailyFocus === focusKey
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                <Clock className="h-3.5 w-3.5" />
                {formatCountdown(remainingSeconds)}
              </div>
            </div>
          ) : (
            <>
              {/* 5 Flashcard Modes */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FLASHCARD_MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
                        active
                          ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/40"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Subject & Lesson filter */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="fc-subject"
                    className="text-xs font-medium text-slate-600"
                  >
                    Lọc theo môn học
                  </label>
                  <select
                    id="fc-subject"
                    value={subjectFilter}
                    onChange={(e) => {
                      setSubjectFilter(e.target.value);
                      setLessonFilter("all");
                    }}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="all">Tất cả môn học</option>
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="fc-lesson"
                    className="text-xs font-medium text-slate-600"
                  >
                    Lọc theo bài học
                  </label>
                  <select
                    id="fc-lesson"
                    value={lessonFilter}
                    onChange={(e) => setLessonFilter(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="all">Tất cả bài học</option>
                    {filteredLessonsForSelect.map((les) => (
                      <option key={les.id} value={les.id}>
                        {les.subjectName} — {les.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Session Progress Bar */}
          {sessionQueue.length > 0 ? (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>
                  Thẻ {Math.min(currentIndex + 1, sessionQueue.length)} /{" "}
                  {sessionQueue.length}
                </span>
                <span className="text-blue-700">
                  Đã nhớ: {rememberedCount} • Khó: {hardCount} • Chưa nhớ:{" "}
                  {forgotCount}
                </span>
              </div>
              <Progress value={progressPercent} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* SM-2 Schedule Toast */}
      {lastSrsFeedback ? (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-900"
        >
          <span>✓ {lastSrsFeedback}</span>
          <button
            type="button"
            onClick={() => setLastSrsFeedback(null)}
            className="text-emerald-700 hover:underline"
          >
            Đóng
          </button>
        </div>
      ) : null}

      {/* Main Flashcard Stage */}
      {sessionQueue.length === 0 ? (
        <EmptyState
          title={
            isDailySession
              ? "Tuyệt vời! Bạn đã hoàn thành hết mục cần ôn hôm nay"
              : "Chưa có thẻ flashcard nào cho bộ lọc này"
          }
          description={
            isDailySession
              ? "Hiện không còn câu hay từ vựng nào đến hạn ôn trong mục bạn chọn. Bạn có thể chuyển sang chế độ Flashcard tự do hoặc làm bài kiểm tra."
              : "Hãy chọn môn/bài học khác hoặc tạo bài học mới bằng AI Lesson Generator."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {isDailySession ? (
                <Button onClick={() => setIsDailySession(false)}>
                  Mở toàn bộ bộ Flashcards
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSubjectFilter("all");
                    setLessonFilter("all");
                  }}
                >
                  Xem tất cả bài học
                </Button>
              )}
              <Button asChild variant="outline">
                <Link href="/quizzes">Làm bài kiểm tra</Link>
              </Button>
            </div>
          }
        />
      ) : sessionDone ? (
        <Card className="border-blue-200">
          <CardContent className="space-y-5 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Hoàn thành phiên ôn Flashcards!
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Toàn bộ lịch ôn tập Spaced Repetition (SM-2) đã được tự động lưu và cập nhật cho Dashboard.
              </p>
            </div>

            <div className="mx-auto grid max-w-md grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-emerald-800">Đã nhớ</p>
                <p className="mt-0.5 text-xl font-bold text-emerald-700">
                  {rememberedCount}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs text-amber-800">Khó nhớ</p>
                <p className="mt-0.5 text-xl font-bold text-amber-700">
                  {hardCount}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-xs text-rose-800">Chưa nhớ</p>
                <p className="mt-0.5 text-xl font-bold text-rose-700">
                  {forgotCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              <Button onClick={handleRestartDeck}>
                <RotateCcw className="h-4 w-4" />
                Ôn lại bộ thẻ này
              </Button>
              <Button asChild variant="outline">
                <Link href="/quizzes">
                  <ClipboardCheck className="h-4 w-4 text-blue-600" />
                  Kiểm tra kiến thức bằng Quiz
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/dashboard">Về Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : currentCard ? (
        <div className="space-y-4">
          <Card className="border-blue-100 shadow-sm">
            <CardContent className="space-y-5 p-5 sm:p-7">
              {/* Top metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={LEARNING_LEVELS[currentCard.level].badgeVariant}>
                    {LEARNING_LEVELS[currentCard.level].label}
                  </Badge>
                  <Badge variant="outline">{currentCard.subjectName}</Badge>
                  <Badge variant="outline">
                    {currentCard.itemType === "vocabulary"
                      ? "Từ vựng"
                      : "Mẫu câu"}
                  </Badge>
                  {currentCard.reasonTag ? (
                    <Badge variant="warning">{currentCard.reasonTag}</Badge>
                  ) : null}
                </div>

                {currentSrsRecord ? (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      SRS_STATUS_META[currentSrsRecord.status].badgeClass
                    )}
                  >
                    {SRS_STATUS_META[currentSrsRecord.status].label}
                  </span>
                ) : null}
              </div>

              {/* Flashcard Front / Back Surface */}
              <div
                onClick={() => setIsFlipped((prev) => !prev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setIsFlipped((prev) => !prev);
                  }
                }}
                aria-label="Nhấn để lật thẻ flashcard"
                className={cn(
                  "flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 p-6 text-center transition-all sm:min-h-[250px] sm:p-8",
                  isFlipped
                    ? "border-blue-300 bg-blue-50/50"
                    : "border-slate-200 bg-slate-50/60 hover:border-blue-200"
                )}
              >
                <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 shadow-sm">
                  <Sparkles className="h-3 w-3 text-blue-600" />
                  {isFlipped ? "Mặt sau (Đáp án & Giải thích)" : "Mặt trước (Nhấn để lật)"}
                </span>

                {!isFlipped ? (
                  /* === FRONT SIDE === */
                  mode === "listening" ? (
                    <div className="space-y-3">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm">
                        <Headphones className="h-6 w-6" />
                      </div>
                      <p className="text-base font-bold text-slate-900">
                        Nghe phát âm rồi đoán câu & nghĩa tiếng Việt
                      </p>
                      <p className="text-xs text-slate-500">
                        Bấm nút <strong>Nghe</strong> bên dưới, sau đó bấm <strong>Lật thẻ</strong> để kiểm tra đáp án.
                      </p>
                    </div>
                  ) : mode === "vi-to-en" ? (
                    <div className="space-y-2">
                      <p className="text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
                        {currentCard.vietnamese}
                      </p>
                      <p className="text-xs text-slate-500">
                        Bài: {currentCard.lessonTitle}
                      </p>
                    </div>
                  ) : (
                    /* en-to-vi, vocabulary, sentence */
                    <div className="space-y-2.5">
                      <p className="text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
                        {currentCard.english}
                      </p>
                      {currentCard.partOfSpeech ? (
                        <p className="text-xs font-medium text-blue-700">
                          ({currentCard.partOfSpeech}) • {currentCard.phonetic}
                        </p>
                      ) : null}
                      {mode === "sentence" && currentCard.contextHint ? (
                        <p className="max-w-xl text-xs text-slate-500">
                          Ngữ cảnh: {currentCard.contextHint}
                        </p>
                      ) : null}
                    </div>
                  )
                ) : (
                  /* === BACK SIDE === */
                  <div className="w-full max-w-xl space-y-3">
                    <p className="text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
                      {currentCard.english}
                    </p>
                    {currentCard.phonetic ? (
                      <p className="text-sm font-medium text-blue-600">
                        {currentCard.phonetic}
                        {currentCard.partOfSpeech
                          ? ` • ${currentCard.partOfSpeech}`
                          : ""}
                      </p>
                    ) : null}
                    <p className="border-t border-blue-200/70 pt-3 text-base font-semibold text-slate-800">
                      {currentCard.vietnamese}
                    </p>
                    {currentCard.contextHint ? (
                      <p className="rounded-xl bg-white/90 px-3.5 py-2 text-xs text-slate-600">
                        {currentCard.contextHint}
                      </p>
                    ) : null}
                    {currentCard.grammarTip ? (
                      <p className="text-xs font-medium text-blue-800">
                        Ghi chú: {currentCard.grammarTip}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Audio & Flip Action Row */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => handlePlayAudio(false)}
                  className="h-11 bg-white"
                >
                  <Volume2 className="h-4 w-4 text-blue-600" />
                  Nghe phát âm
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => handlePlayAudio(true)}
                  className="h-11 bg-white"
                >
                  <Turtle className="h-4 w-4 text-blue-600" />
                  Nghe chậm (0.7x)
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className="col-span-2 h-11 font-semibold sm:col-span-1"
                >
                  <RefreshCw className="h-4 w-4" />
                  {isFlipped ? "Lật về mặt trước" : "Lật thẻ xem đáp án"}
                </Button>
              </div>

              {/* SM-2 Self-Rating Controls (Chưa nhớ / Khó nhớ / Đã nhớ) */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <p className="text-center text-xs font-medium text-slate-500">
                  Đánh giá mức độ ghi nhớ để hệ thống SM-2 xếp lịch ôn tối ưu:
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => handleRate("forgot")}
                    className="h-12 border-rose-200 bg-rose-50/70 text-rose-800 hover:bg-rose-100"
                  >
                    <HelpCircle className="h-4 w-4 shrink-0" />
                    <div className="text-left">
                      <span className="block text-sm font-bold">Chưa nhớ</span>
                      <span className="block text-[10px] font-normal opacity-80">
                        Tăng tần suất (+10 phút)
                      </span>
                    </div>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => handleRate("hard")}
                    className="h-12 border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <div className="text-left">
                      <span className="block text-sm font-bold">Khó nhớ</span>
                      <span className="block text-[10px] font-normal opacity-80">
                        Ôn sớm (+12 giờ)
                      </span>
                    </div>
                  </Button>

                  <Button
                    type="button"
                    size="lg"
                    onClick={() => handleRate("remembered")}
                    className="h-12 bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <div className="text-left">
                      <span className="block text-sm font-bold">Đã nhớ</span>
                      <span className="block text-[10px] font-normal text-emerald-100">
                        Kéo dài khoảng cách ôn
                      </span>
                    </div>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
