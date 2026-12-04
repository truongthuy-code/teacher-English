import type {
  ReviewScheduleRecord,
  SentenceItem,
  SrsRating,
  SrsStatus,
  VocabularyProgressRecord,
} from "@/types";

export const SRS_STATUS_META: Record<
  SrsStatus,
  { label: string; badgeClass: string; description: string }
> = {
  new: {
    label: "New (Mới)",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    description: "Chưa ôn tập theo lịch lặp lại ngắt quãng",
  },
  learning: {
    label: "Learning (Đang học)",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    description: "Cần ôn lặp lại sớm để ghi nhớ chắc",
  },
  review: {
    label: "Review (Định kỳ)",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
    description: "Đang giãn khoảng cách ôn theo SM-2",
  },
  mastered: {
    label: "Mastered (Thành thạo)",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    description: "Đã ghi nhớ bền vững, khoảng cách ôn dài",
  },
};

export function makeVocabKey(lessonId: string, word: string): string {
  const clean = word
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${lessonId}::${clean || "term"}`;
}

export function makeSrsRecordId(
  itemType: "sentence" | "vocabulary",
  itemId: string
): string {
  return itemType === "sentence" ? `srs-sent-${itemId}` : `srs-vocab-${itemId}`;
}

export function isItemDue(nextReviewAt: string, nowMs = Date.now()): boolean {
  const ts = Date.parse(nextReviewAt);
  if (Number.isNaN(ts)) return true;
  return ts <= nowMs;
}

export function formatNextIntervalLabel(
  rating: SrsRating,
  intervalDays: number
): string {
  if (rating === "forgot") return "Ôn lại sau 10 phút";
  if (intervalDays < 1) return "Ôn sớm sau 12 giờ";
  if (intervalDays === 1) return "Ôn lại sau 1 ngày";
  return `Ôn lại sau ${intervalDays} ngày`;
}

/**
 * Simplified SM-2 Spaced Repetition calculation:
 * - "forgot" ("Chưa nhớ"): increases frequency -> resets repetitions, schedules +10 minutes, lowers easeFactor.
 * - "hard" ("Khó nhớ"): schedules early review (+12 hours for new/learning, or modest 1.2x interval), marks difficulty="hard".
 * - "remembered" ("Đã nhớ"): extends interval (1d -> 3d -> 7d -> interval * easeFactor), promotes to "mastered" at >= 14 days.
 */
export function calculateNextSm2Schedule(
  current: ReviewScheduleRecord,
  rating: SrsRating,
  now = new Date()
): { updated: ReviewScheduleRecord; intervalLabel: string } {
  const nowIso = now.toISOString();
  let easeFactor = current.easeFactor || 2.5;
  let repetitions = current.repetitions || 0;
  let intervalDays = current.intervalDays || 0;
  let lapses = current.lapses || 0;
  let status: SrsStatus = current.status;
  let difficultyRating: "normal" | "hard" = current.difficultyRating;
  let nextDateMs = now.getTime();

  if (rating === "forgot") {
    repetitions = 0;
    lapses += 1;
    intervalDays = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.25).toFixed(2)));
    status = "learning";
    difficultyRating = lapses >= 2 ? "hard" : difficultyRating;
    // Schedule 10 minutes later so it stays due for frequent review
    nextDateMs = now.getTime() + 10 * 60 * 1000;
  } else if (rating === "hard") {
    difficultyRating = "hard";
    easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
    if (repetitions === 0 || intervalDays < 1) {
      intervalDays = 0.5;
      status = "learning";
      nextDateMs = now.getTime() + 12 * 60 * 60 * 1000; // 12 hours (early review)
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      status = "review";
      nextDateMs = now.getTime() + intervalDays * 24 * 60 * 60 * 1000;
    }
  } else {
    // "remembered" ("Đã nhớ") -> extend interval cleanly
    if (repetitions === 0) {
      intervalDays = 1;
      status = "learning";
    } else if (repetitions === 1) {
      intervalDays = 3;
      status = "review";
    } else if (repetitions === 2) {
      intervalDays = 7;
      status = "review";
    } else {
      intervalDays = Math.max(
        7,
        Math.round(Math.max(1, intervalDays) * easeFactor)
      );
      status = intervalDays >= 14 ? "mastered" : "review";
    }
    repetitions += 1;
    easeFactor = Math.min(3.0, Number((easeFactor + 0.1).toFixed(2)));
    if (repetitions >= 2 && difficultyRating === "hard") {
      difficultyRating = "normal";
    }
    nextDateMs = now.getTime() + intervalDays * 24 * 60 * 60 * 1000;
  }

  const updated: ReviewScheduleRecord = {
    ...current,
    status,
    easeFactor,
    intervalDays,
    repetitions,
    lapses,
    difficultyRating,
    nextReviewAt: new Date(nextDateMs).toISOString(),
    lastReviewedAt: nowIso,
    lastOutcome: rating,
  };

  return {
    updated,
    intervalLabel: formatNextIntervalLabel(rating, intervalDays),
  };
}

/**
 * Seeds deterministic initial Spaced Repetition schedules & vocabulary progress
 * from lesson sentences so Daily Review is immediately meaningful on first load.
 */
export function buildInitialSrsData(sentences: SentenceItem[]): {
  reviewSchedule: Record<string, ReviewScheduleRecord>;
  vocabularyProgress: Record<string, VocabularyProgressRecord>;
} {
  const reviewSchedule: Record<string, ReviewScheduleRecord> = {};
  const vocabularyProgress: Record<string, VocabularyProgressRecord> = {};

  const now = Date.now();
  const pastDueIso = new Date(now - 2 * 60 * 60 * 1000).toISOString(); // 2h ago (due!)
  const future3DaysIso = new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString();
  const future14DaysIso = new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString();

  sentences.forEach((s, idx) => {
    const id = makeSrsRecordId("sentence", s.id);
    const isDueSample =
      s.id === "sent-inf-05" ||
      s.id === "sent-inf-07" ||
      s.id === "sent-math-03" ||
      s.id === "sent-phy-03";
    const isHardSample = s.id === "sent-inf-07" || s.id === "sent-phy-03";
    const isMasteredSample = s.id === "sent-inf-01" || s.id === "sent-math-01";

    let status: SrsStatus = "new";
    let nextReviewAt = pastDueIso;
    let intervalDays = 0;
    let repetitions = 0;
    let lapses = 0;

    if (isMasteredSample) {
      status = "mastered";
      nextReviewAt = future14DaysIso;
      intervalDays = 14;
      repetitions = 4;
    } else if (isDueSample) {
      status = isHardSample ? "review" : "learning";
      nextReviewAt = pastDueIso;
      intervalDays = isHardSample ? 1 : 0;
      repetitions = isHardSample ? 1 : 0;
      lapses = isHardSample ? 2 : 1;
    } else if (s.isLearned) {
      status = "review";
      nextReviewAt = future3DaysIso;
      intervalDays = 3;
      repetitions = 2;
    } else {
      status = "new";
      nextReviewAt = future3DaysIso;
    }

    reviewSchedule[id] = {
      id,
      itemType: "sentence",
      itemId: s.id,
      lessonId: s.lessonId,
      subjectId: s.subjectId,
      label: s.english,
      meaning: s.vietnamese,
      phonetic: s.phoneticHint,
      status,
      easeFactor: isHardSample ? 2.1 : 2.5,
      intervalDays,
      repetitions,
      lapses,
      difficultyRating: isHardSample ? "hard" : "normal",
      nextReviewAt,
      lastReviewedAt:
        status === "new" ? null : new Date(now - 24 * 60 * 60 * 1000).toISOString(),
      lastOutcome:
        isHardSample ? "hard" : isDueSample ? "forgot" : s.isLearned ? "remembered" : null,
    };

    // Vocabulary entries extracted from sentence.keyVocabulary
    s.keyVocabulary.forEach((vocab, vIdx) => {
      const vocabKey = makeVocabKey(s.lessonId, vocab.word);
      if (vocabularyProgress[vocabKey]) return;

      const isVocabDue = isDueSample || (idx < 3 && vIdx === 0 && !isMasteredSample);
      const vStatus: SrsStatus = isMasteredSample
        ? "mastered"
        : isVocabDue
          ? "learning"
          : s.isLearned
            ? "review"
            : "new";
      const vNextReviewAt = isVocabDue
        ? pastDueIso
        : isMasteredSample
          ? future14DaysIso
          : future3DaysIso;

      vocabularyProgress[vocabKey] = {
        vocabKey,
        word: vocab.word,
        phonetic: vocab.phonetic,
        meaning: vocab.meaning,
        partOfSpeech: vocab.partOfSpeech,
        lessonId: s.lessonId,
        subjectId: s.subjectId,
        sentenceId: s.id,
        status: vStatus,
        reviewCount: vStatus === "new" ? 0 : isMasteredSample ? 4 : 1,
        correctCount: vStatus === "new" ? 0 : isMasteredSample ? 4 : isVocabDue ? 0 : 1,
        wrongCount: isVocabDue ? 1 : 0,
        nextReviewAt: vNextReviewAt,
        lastReviewedAt:
          vStatus === "new"
            ? null
            : new Date(now - 24 * 60 * 60 * 1000).toISOString(),
      };

      const vSrsId = makeSrsRecordId("vocabulary", vocabKey);
      reviewSchedule[vSrsId] = {
        id: vSrsId,
        itemType: "vocabulary",
        itemId: vocabKey,
        lessonId: s.lessonId,
        subjectId: s.subjectId,
        label: vocab.word,
        meaning: vocab.meaning,
        phonetic: vocab.phonetic,
        status: vStatus,
        easeFactor: 2.5,
        intervalDays: vStatus === "mastered" ? 14 : vStatus === "review" ? 3 : 0,
        repetitions: vStatus === "mastered" ? 4 : vStatus === "review" ? 2 : 0,
        lapses: isVocabDue ? 1 : 0,
        difficultyRating: isHardSample ? "hard" : "normal",
        nextReviewAt: vNextReviewAt,
        lastReviewedAt: vocabularyProgress[vocabKey].lastReviewedAt,
        lastOutcome: isVocabDue ? "forgot" : s.isLearned ? "remembered" : null,
      };
    });
  });

  return { reviewSchedule, vocabularyProgress };
}
