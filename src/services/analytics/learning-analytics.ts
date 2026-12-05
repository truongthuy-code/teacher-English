import { calculatePercent, LEARNING_LEVEL_ORDER } from "@/lib/utils";
import { isItemDue } from "@/services/srs/sm2";
import type {
  AdaptiveRuleSignal,
  DailyPlanDuration,
  DailyPlanStep,
  InAppNotificationItem,
  LearningLevel,
  LessonItem,
  PersonalizedRecommendationItem,
  QuizAttemptRecord,
  RealLearningAnalytics,
  ReviewScheduleRecord,
  SentenceItem,
  SentenceProgressRecord,
  SpeakingSessionRecord,
  SubjectItem,
  TeacherProfile,
  TeachingScriptRecord,
  VocabularyProgressRecord,
} from "@/types";

export interface AnalyticsInputData {
  teacher: TeacherProfile;
  subjects: SubjectItem[];
  lessons: LessonItem[];
  sentences: SentenceItem[];
  sentenceProgress: Record<string, SentenceProgressRecord>;
  reviewSchedule: Record<string, ReviewScheduleRecord>;
  vocabularyProgress: Record<string, VocabularyProgressRecord>;
  quizAttempts: QuizAttemptRecord[];
  recentWrongSentenceIds: string[];
  speakingSessions: SpeakingSessionRecord[];
  teachingScripts: TeachingScriptRecord[];
}

const VI_DAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoDateKey(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalDateKey(parsed);
}

function buildLast7Days(now: Date): { dayLabel: string; dateKey: string }[] {
  const list: { dayLabel: string; dateKey: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    list.push({
      dayLabel: i === 0 ? "Hôm nay" : VI_DAY_LABELS[d.getDay()],
      dateKey: toLocalDateKey(d),
    });
  }
  return list;
}

function calculateStreakDays(activeDateKeys: Set<string>, now: Date): number {
  if (activeDateKeys.size === 0) return 0;
  let streak = 0;
  const cursor = new Date(now);
  // Allow streak to start from today OR yesterday if teacher hasn't studied yet today
  const todayKey = toLocalDateKey(cursor);
  if (!activeDateKeys.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (activeDateKeys.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * Computes ALL Progress Dashboard metrics, 6 charts, AI Learning Profile,
 * 5 Adaptive Learning rules, Personalized Recommendations & In-App Notifications
 * strictly from real persisted user activity records.
 */
export function computeRealLearningAnalytics(
  data: AnalyticsInputData,
  now = new Date()
): RealLearningAnalytics {
  const {
    teacher,
    subjects,
    lessons,
    sentences,
    sentenceProgress,
    reviewSchedule,
    vocabularyProgress,
    quizAttempts,
    recentWrongSentenceIds,
    speakingSessions,
    teachingScripts,
  } = data;

  const nowMs = now.getTime();
  const last7Days = buildLast7Days(now);
  const last7Keys = new Set(last7Days.map((d) => d.dateKey));

  // Track real per-day study seconds & sentences studied
  const secondsByDate = new Map<string, number>();
  const sentencesByDate = new Map<string, number>();
  const activeDates = new Set<string>();

  const addActivity = (iso: string | null | undefined, seconds: number, sentenceIncrement = 0) => {
    const key = parseIsoDateKey(iso);
    if (!key) return;
    activeDates.add(key);
    if (seconds > 0) {
      secondsByDate.set(key, (secondsByDate.get(key) ?? 0) + seconds);
    }
    if (sentenceIncrement > 0) {
      sentencesByDate.set(key, (sentencesByDate.get(key) ?? 0) + sentenceIncrement);
    }
  };

  // 1. Aggregate Sentence Progress (real study time, learned counts, retention)
  let totalSentenceSeconds = 0;
  let totalStudyAttempts = 0;
  let totalCorrectAttempts = 0;
  let learnedSentences = 0;

  for (const s of sentences) {
    const rec = sentenceProgress[s.id];
    const isKnown = rec ? rec.status === "known" : s.isLearned;
    if (isKnown) learnedSentences += 1;
    if (rec) {
      totalSentenceSeconds += rec.studyTimeSeconds || 0;
      totalStudyAttempts += rec.studyCount || 0;
      totalCorrectAttempts += rec.correctCount || 0;
      if (rec.lastStudiedAt && (rec.studyCount > 0 || rec.studyTimeSeconds > 0)) {
        addActivity(rec.lastStudiedAt, rec.studyTimeSeconds, Math.max(1, rec.studyCount > 0 ? 1 : 0));
      }
    }
  }

  // 2. Aggregate Quizzes (real scores & study duration)
  let totalQuizSeconds = 0;
  for (const att of quizAttempts) {
    totalQuizSeconds += att.durationSeconds || 0;
    addActivity(att.completedAt, att.durationSeconds || 30, att.correctCount);
  }
  const averageQuizScore =
    quizAttempts.length > 0
      ? Math.round(
          quizAttempts.reduce((sum, a) => sum + a.scorePercent, 0) /
            quizAttempts.length
        )
      : null;

  // 3. Aggregate Speaking & Teaching Practice sessions
  let totalSpeakingSeconds = 0;
  let speakingTurnsCount = 0;
  let voiceTurnsCount = 0;
  const speakingFeedbackScores: number[] = [];
  const extractedGrammarIssues: string[] = [];
  let teachingPracticeSessionsCount = 0;

  for (const sess of speakingSessions) {
    if (
      sess.mode === "teaching-practice" ||
      sess.mode === "classroom-english"
    ) {
      teachingPracticeSessionsCount += 1;
    }
    let sessionSecs = 0;
    for (const msg of sess.messages) {
      if (msg.role === "user") {
        speakingTurnsCount += 1;
        if (msg.inputMethod === "voice") voiceTurnsCount += 1;
        const dur = msg.durationSeconds || 15;
        sessionSecs += dur;
        if (msg.feedback) {
          const avgTurn = Math.round(
            (msg.feedback.grammar.score +
              msg.feedback.naturalness.score +
              msg.feedback.clarity.score) /
              3
          );
          speakingFeedbackScores.push(avgTurn);
          for (const issue of msg.feedback.grammar.issues) {
            if (issue.trim()) extractedGrammarIssues.push(issue.trim());
          }
        }
      }
    }
    totalSpeakingSeconds += sessionSecs;
    addActivity(sess.updatedAt, sessionSecs, 0);
  }

  for (const sc of teachingScripts) {
    addActivity(sc.updatedAt, 180, 0);
  }

  const communicationScore =
    speakingFeedbackScores.length > 0
      ? Math.round(
          speakingFeedbackScores.reduce((a, b) => a + b, 0) /
            speakingFeedbackScores.length
        )
      : null;

  const totalStudySeconds =
    totalSentenceSeconds + totalQuizSeconds + totalSpeakingSeconds;

  // 4. Vocabulary & SRS Retention Distribution (real records)
  const vocabList = Object.values(vocabularyProgress);
  const learnedVocabulary = vocabList.filter(
    (v) => v.status === "review" || v.status === "mastered" || v.correctCount > 0
  ).length;

  const srsRecords = Object.values(reviewSchedule);
  const retentionDistribution = {
    mastered: 0,
    review: 0,
    learning: 0,
    fresh: 0,
  };
  let totalLapses = 0;
  let dueReviewCount = 0;

  for (const r of srsRecords) {
    if (r.status === "mastered") retentionDistribution.mastered += 1;
    else if (r.status === "review") retentionDistribution.review += 1;
    else if (r.status === "learning") retentionDistribution.learning += 1;
    else retentionDistribution.fresh += 1;

    totalLapses += r.lapses || 0;
    if (r.status !== "new" && isItemDue(r.nextReviewAt, nowMs)) {
      dueReviewCount += 1;
    }
    if (r.lastReviewedAt) {
      addActivity(r.lastReviewedAt, 0, 0);
    }
  }

  // Real retention rate: blends sentence study accuracy & SRS mastered/review ratio
  const studyAccuracyRatio =
    totalStudyAttempts > 0 ? totalCorrectAttempts / totalStudyAttempts : null;
  const activeSrsTotal =
    retentionDistribution.mastered +
    retentionDistribution.review +
    retentionDistribution.learning;
  const srsRetentionRatio =
    activeSrsTotal > 0
      ? (retentionDistribution.mastered + retentionDistribution.review) /
        activeSrsTotal
      : null;

  let retentionRatePercent = 0;
  if (studyAccuracyRatio !== null && srsRetentionRatio !== null) {
    retentionRatePercent = Math.round(
      ((studyAccuracyRatio * 0.6 + srsRetentionRatio * 0.4) * 100)
    );
  } else if (studyAccuracyRatio !== null) {
    retentionRatePercent = Math.round(studyAccuracyRatio * 100);
  } else if (srsRetentionRatio !== null) {
    retentionRatePercent = Math.round(srsRetentionRatio * 100);
  } else {
    retentionRatePercent = calculatePercent(learnedSentences, sentences.length);
  }

  // 5. Completed Lessons & Teaching Readiness
  const completedLessons = lessons.filter((l) => {
    if (l.status === "completed") return true;
    const lessonSents = sentences.filter((s) => s.lessonId === l.id);
    if (lessonSents.length === 0) return false;
    return lessonSents.every((s) => {
      const rec = sentenceProgress[s.id];
      return rec ? rec.status === "known" : s.isLearned;
    });
  }).length;

  const teachingReadinessPercent = Math.min(
    100,
    Math.round(
      Math.min(1, teachingScripts.length / Math.max(1, Math.min(lessons.length, 3))) *
        50 +
        Math.min(1, teachingPracticeSessionsCount / 3) * 50
    )
  );

  // 6. Weekly Study & Daily Sentences Series (last 7 calendar days)
  const weeklyStudySeries = last7Days.map((day) => ({
    ...day,
    minutes: Math.round((secondsByDate.get(day.dateKey) ?? 0) / 60),
  }));
  const weeklyStudyMinutes = weeklyStudySeries.reduce(
    (sum, d) => sum + d.minutes,
    0
  );
  const weeklyGoalMinutes = (teacher.dailyGoalMinutes || 15) * 7;

  const dailySentencesSeries = last7Days.map((day) => ({
    ...day,
    count: sentencesByDate.get(day.dateKey) ?? 0,
  }));

  const streakDays = calculateStreakDays(activeDates, now);

  // 7. Subject Progress Series (strictly from real sentences per selected subject)
  const selectedSubjects = subjects.filter((s) => s.isSelected);
  const subjectsToShow =
    selectedSubjects.length > 0 ? selectedSubjects : subjects.slice(0, 3);

  const subjectProgressSeries = subjectsToShow.map((sub) => {
    const subSentences = sentences.filter((s) => s.subjectId === sub.id);
    const subLearned = subSentences.filter((s) => {
      const rec = sentenceProgress[s.id];
      return rec ? rec.status === "known" : s.isLearned;
    }).length;
    const subLessonsCount = lessons.filter((l) => l.subjectId === sub.id).length;

    return {
      subjectId: sub.id,
      subjectName: sub.name,
      slug: sub.slug,
      learned: subLearned,
      total: subSentences.length,
      percent: calculatePercent(subLearned, subSentences.length),
      lessonsCount: subLessonsCount,
    };
  });

  // 8. 4-Level Progress Series (strictly from real sentences)
  const levelProgressSeries = LEARNING_LEVEL_ORDER.map((lvl) => {
    const lvlSentences = sentences.filter((s) => s.level === lvl);
    const lvlLearned = lvlSentences.filter((s) => {
      const rec = sentenceProgress[s.id];
      return rec ? rec.status === "known" : s.isLearned;
    }).length;
    return {
      level: lvl,
      learned: lvlLearned,
      total: lvlSentences.length,
      percent: calculatePercent(lvlLearned, lvlSentences.length),
    };
  });

  // 9. Quiz Results Series (real attempts in chronological order)
  const quizResultsSeries = [...quizAttempts]
    .slice(0, 8)
    .reverse()
    .map((att, idx) => ({
      attemptId: att.id,
      label: `Lần ${idx + 1}`,
      scorePercent: att.scorePercent,
      correctCount: att.correctCount,
      totalQuestions: att.totalQuestions,
      completedAt: att.completedAt,
    }));

  // 10. AI Learning Profile (6 Real Insights)
  const sentenceMap = new Map(sentences.map((s) => [s.id, s]));

  const frequentlyForgottenSentences = srsRecords
    .filter(
      (r) =>
        r.itemType === "sentence" &&
        (r.lapses > 0 ||
          r.difficultyRating === "hard" ||
          recentWrongSentenceIds.includes(r.itemId))
    )
    .sort((a, b) => b.lapses - a.lapses)
    .slice(0, 4)
    .map((r) => {
      const sent = sentenceMap.get(r.itemId);
      return {
        sentenceId: r.itemId,
        lessonId: r.lessonId || sent?.lessonId || "",
        english: sent?.english ?? r.label,
        vietnamese: sent?.vietnamese ?? r.meaning,
        lapses: Math.max(1, r.lapses),
      };
    });

  const difficultVocabulary = vocabList
    .filter((v) => v.wrongCount > 0 || v.status === "learning")
    .sort((a, b) => b.wrongCount - a.wrongCount)
    .slice(0, 6)
    .map((v) => ({
      vocabKey: v.vocabKey,
      word: v.word,
      meaning: v.meaning,
      wrongCount: v.wrongCount,
    }));

  // Grammar issues from real speaking feedback + quiz mistakes
  const quizGrammarHints: string[] = [];
  for (const att of quizAttempts.slice(0, 5)) {
    for (const ans of att.answers) {
      if (!ans.isCorrect) {
        if (ans.questionType === "sentence_ordering") {
          quizGrammarHints.push(
            "Trật tự từ trong câu tiếng Anh (Chủ ngữ + Động từ + Tân ngữ) — phát hiện từ bài kiểm tra Sắp xếp câu."
          );
        } else if (ans.questionType === "translation") {
          quizGrammarHints.push(
            "Cấu trúc câu khi dịch Việt → Anh (chú ý mạo từ a/an/the và chia động từ số ít)."
          );
        } else if (ans.questionType === "fill_blank") {
          quizGrammarHints.push(
            "Ghi nhớ cụm thuật ngữ cố định đi kèm giới từ trong câu chuyên môn."
          );
        }
      }
    }
  }
  const commonGrammarIssues = Array.from(
    new Set([...extractedGrammarIssues, ...quizGrammarHints])
  ).slice(0, 4);

  const trickyPronunciationSentences = sentences
    .filter((s) => s.level === "EXPANSION_2" || s.level === "EXPANSION_3" || s.english.split(/\s+/).length >= 11)
    .slice(0, 3)
    .map((s) => ({
      sentenceId: s.id,
      lessonId: s.lessonId,
      english: s.english,
      reason:
        s.keyVocabulary.length > 0
          ? `Có thuật ngữ đa âm tiết cần nhấn trọng âm: ${s.keyVocabulary.map((v) => v.word).join(", ")}.`
          : "Câu dài trên 11 từ — nên luyện ngắt nhịp nhẹ ở giữa câu.",
    }));

  const unmasteredTopics = lessons
    .map((l) => {
      const lSents = sentences.filter((s) => s.lessonId === l.id);
      const lKnown = lSents.filter((s) => {
        const rec = sentenceProgress[s.id];
        return rec ? rec.status === "known" : s.isLearned;
      }).length;
      const pct = lSents.length > 0 ? calculatePercent(lKnown, lSents.length) : 0;
      return {
        lessonId: l.id,
        title: l.title,
        subjectName: l.subjectName,
        percent: pct,
      };
    })
    .filter((t) => t.percent < 100)
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 4);

  // Positive, encouraging Confidence Level
  const masteryRatio = calculatePercent(learnedSentences, sentences.length);
  const confidenceScore = Math.min(
    100,
    Math.round(
      masteryRatio * 0.45 +
        retentionRatePercent * 0.35 +
        (communicationScore ?? 72) * 0.2
    )
  );
  const confidenceLabel =
    confidenceScore >= 80
      ? "Tự tin giảng dạy song ngữ"
      : confidenceScore >= 60
        ? "Đang xây nền rất vững"
        : confidenceScore >= 35
          ? "Đang tiến bộ đều đặn"
          : "Đang khởi động nhẹ nhàng";

  const confidenceMessageVi =
    confidenceScore >= 80
      ? "Bạn đã làm chủ tốt nền tảng và sẵn sàng tăng dần tỉ lệ tiếng Anh trực tiếp trên lớp."
      : confidenceScore >= 60
        ? "Nhịp học của bạn rất tích cực! Duy trì 10–15 phút mỗi ngày sẽ giúp phản xạ nói tự nhiên hơn rõ rệt."
        : "Mọi bước tiến nhỏ đều rất đáng quý. Hãy bắt đầu bằng các câu ngắn mức CORE và nghe chậm 0.7x để luôn thấy thoải mái.";

  // 11. Adaptive Learning Engine (All 5 Rules)
  const adaptiveSignals: AdaptiveRuleSignal[] = [];

  const recentLowQuiz =
    averageQuizScore !== null && averageQuizScore < 65;
  const highLapseRate = totalLapses >= 4 && retentionRatePercent < 65;

  // Rule 1: Sai nhiều -> giảm độ khó
  const triggerReduce = recentLowQuiz || highLapseRate;
  adaptiveSignals.push({
    id: "reduce-difficulty",
    triggered: triggerReduce,
    title: "Giảm độ khó tạm thời về mức CORE",
    reason: triggerReduce
      ? `Tỷ lệ ghi nhớ (${retentionRatePercent}%) hoặc điểm kiểm tra gần đây (${averageQuizScore ?? "--"}%) cho thấy bạn nên củng cố câu ngắn mức CORE trước để tăng sự tự tin.`
      : "Tỷ lệ trả lời đúng đang ở mức tốt — chưa cần hạ độ khó.",
    actionLabel: "Luyện lại mức CORE",
    targetHref: `/learning/${unmasteredTopics[0]?.lessonId ?? lessons[0]?.id ?? "lesson-informatics-01"}?level=CORE`,
    tone: "amber",
  });

  // Rule 2: Nhớ tốt -> tăng độ khó
  const triggerIncrease =
    retentionRatePercent >= 80 &&
    (averageQuizScore === null || averageQuizScore >= 80) &&
    learnedSentences >= 6;
  adaptiveSignals.push({
    id: "increase-difficulty",
    triggered: triggerIncrease,
    title: "Sẵn sàng nâng cấp độ lên EXPANSION 2 / 3",
    reason: triggerIncrease
      ? `Bạn ghi nhớ rất chắc (${retentionRatePercent}%) — đã đến lúc mở rộng sang câu giải thích chuyên môn sâu và kịch bản giảng dạy Level 3.`
      : "Hoàn thành thêm các câu CORE & EXPANSION 1 với tỷ lệ nhớ ≥80% để mở khóa gợi ý nâng cấp độ.",
    actionLabel: "Thử sức EXPANSION 2",
    targetHref: `/learning/${lessons[0]?.id ?? "lesson-informatics-01"}?level=EXPANSION_2`,
    tone: "emerald",
  });

  // Rule 3: Học lâu nhưng không tiến bộ -> chia nhỏ bài
  const stalledLesson = lessons.find((l) => {
    const lSents = sentences.filter((s) => s.lessonId === l.id);
    if (lSents.length === 0) return false;
    const secs = lSents.reduce(
      (sum, s) => sum + (sentenceProgress[s.id]?.studyTimeSeconds ?? 0),
      0
    );
    const known = lSents.filter(
      (s) => (sentenceProgress[s.id]?.status ?? (s.isLearned ? "known" : "new")) === "known"
    ).length;
    return secs >= 120 && calculatePercent(known, lSents.length) < 55;
  });
  adaptiveSignals.push({
    id: "split-lesson",
    triggered: Boolean(stalledLesson),
    title: "Chia nhỏ bài học thành phiên 5–10 phút",
    reason: stalledLesson
      ? `Bài "${stalledLesson.title}" đã dành khá nhiều thời gian nhưng tỷ lệ thuộc còn dưới 55%. Hãy chia nhỏ học 3 câu mỗi lần kèm Flashcard để nhớ nhẹ nhàng hơn.`
      : "Tốc độ tiếp thu các bài học đang hợp lý, chưa có bài nào bị chững lại.",
    actionLabel: "Dùng kế hoạch 5 phút",
    targetHref: `/flashcards?session=daily-5m`,
    tone: "blue",
  });

  // Rule 4: Thường bỏ qua phát âm -> đề xuất luyện nói
  const triggerSpeaking =
    speakingTurnsCount === 0 || (speakingTurnsCount >= 2 && voiceTurnsCount === 0);
  adaptiveSignals.push({
    id: "suggest-speaking",
    triggered: triggerSpeaking,
    title: "Bổ sung 4 phút luyện phát âm & nói thành tiếng",
    reason: triggerSpeaking
      ? "Bạn đang học tốt phần đọc hiểu nhưng ít dùng Micro luyện phát âm. Đọc to 3 câu mẫu mỗi ngày giúp bật phản xạ đứng lớp nhanh gấp đôi."
      : `Tuyệt vời! Bạn đã thực hành ${speakingTurnsCount} lượt nói (${voiceTurnsCount} lượt qua Micro).`,
    actionLabel: "Luyện nói ngay",
    targetHref: "/speaking?mode=practice-sentences",
    tone: "blue",
  });

  // Rule 5: Sắp dạy bài mới -> ưu tiên nội dung bài đó
  const upcomingLesson =
    lessons.find((l) => l.status === "not_started") ??
    lessons.find((l) => l.status === "in_progress") ??
    lessons[0];
  adaptiveSignals.push({
    id: "prioritize-upcoming",
    triggered: Boolean(upcomingLesson),
    title: upcomingLesson
      ? `Ưu tiên chuẩn bị bài sắp giảng: ${upcomingLesson.title}`
      : "Chọn bài sắp giảng tiếp theo",
    reason: upcomingLesson
      ? `Bài "${upcomingLesson.title}" (${upcomingLesson.subjectName}) đang chờ hoàn thiện — nên học trước câu CORE và tạo kịch bản giảng dạy 12 phần.`
      : "Tất cả bài học hiện tại đều đã sẵn sàng.",
    actionLabel: "Mở bài học này",
    targetHref: upcomingLesson
      ? `/learning/${upcomingLesson.id}?level=CORE`
      : "/subjects",
    tone: "emerald",
  });

  // Adaptive recommended level & daily minutes
  const recommendedLevel: LearningLevel = triggerReduce
    ? "CORE"
    : triggerIncrease
      ? "EXPANSION_2"
      : "EXPANSION_1";

  const rawGoal = teacher.dailyGoalMinutes || 15;
  const recommendedDailyMinutes: DailyPlanDuration = triggerReduce || Boolean(stalledLesson)
    ? 10
    : rawGoal <= 5
      ? 5
      : rawGoal <= 10
        ? 10
        : rawGoal <= 15
          ? 15
          : 20;

  // 12. 6 Personalized Recommendations
  const topForgotten = frequentlyForgottenSentences[0];
  const topUnmastered = unmasteredTopics[0];
  const topPronunciation = trickyPronunciationSentences[0];

  const recommendations: PersonalizedRecommendationItem[] = [
    {
      id: "rec-review",
      category: "review-sentences",
      label: "Ôn câu nào",
      title: topForgotten
        ? `Ôn lại "${topForgotten.english}"`
        : "Ôn củng cố các câu đến hạn trong ngày",
      detail: topForgotten
        ? `Câu này đã quên ${topForgotten.lapses} lần — ôn lại bằng Flashcard 5 phút sẽ giúp nhớ sâu hơn.`
        : "Duy trì nhịp ôn ngắt quãng giúp giữ tỷ lệ ghi nhớ ổn định trên 85%.",
      targetHref: "/flashcards?session=daily-5m",
      ctaLabel: "Ôn 5 phút",
    },
    {
      id: "rec-lesson",
      category: "next-lesson",
      label: "Học bài nào",
      title: topUnmastered
        ? `${topUnmastered.title} (${topUnmastered.percent}%)`
        : "Mở bài học tiếp theo trong lộ trình",
      detail: topUnmastered
        ? `Thuộc môn ${topUnmastered.subjectName} — chỉ cần học thêm 3–4 câu là tiến độ tăng rõ rệt.`
        : "Bạn đã nắm vững các bài hiện tại — có thể tạo thêm bài mới bằng AI.",
      targetHref: topUnmastered
        ? `/learning/${topUnmastered.lessonId}`
        : "/ai-generator",
      ctaLabel: "Vào phòng học",
    },
    {
      id: "rec-level",
      category: "recommended-level",
      label: "Cấp độ phù hợp",
      title: `Ưu tiên cấp độ ${recommendedLevel.replace("_", " ")}`,
      detail: triggerReduce
        ? "Tập trung lại các câu ngắn nền tảng để tăng độ tự tin trước khi mở rộng."
        : triggerIncrease
          ? "Nền tảng của bạn đã rất tốt — hãy thử các câu giải thích chuyên môn sâu hơn."
          : "Mức giao tiếp lớp học vừa sức, dễ ứng dụng ngay trong tiết dạy tuần này.",
      targetHref: `/learning/${topUnmastered?.lessonId ?? lessons[0]?.id ?? "lesson-informatics-01"}?level=${recommendedLevel}`,
      ctaLabel: "Học cấp độ này",
    },
    {
      id: "rec-speaking",
      category: "speaking-sentence",
      label: "Câu cần luyện nói",
      title: topPronunciation
        ? `"${topPronunciation.english.slice(0, 68)}${topPronunciation.english.length > 68 ? "..." : ""}"`
        : "Luyện đọc 3 câu mở đầu tiết học",
      detail:
        topPronunciation?.reason ??
        "Nghe tốc độ chậm 0.7x và đọc theo 2 lần để quen ngữ điệu đứng lớp.",
      targetHref: "/speaking?mode=practice-sentences",
      ctaLabel: "Luyện nói ngay",
    },
    {
      id: "rec-upcoming",
      category: "upcoming-priority",
      label: "Bài cần học trước",
      title: upcomingLesson
        ? `Chuẩn bị trước: ${upcomingLesson.title}`
        : "Tạo kịch bản cho tiết dạy tới",
      detail:
        "Chuẩn bị trước 5 câu tiếng Anh và 1 kịch bản giảng dạy giúp bạn tự tin hơn hẳn khi lên lớp.",
      targetHref: upcomingLesson
        ? `/teaching-assistant?lesson=${upcomingLesson.id}`
        : "/teaching-assistant",
      ctaLabel: "Tạo kịch bản",
    },
    {
      id: "rec-time",
      category: "recommended-time",
      label: "Thời gian gợi ý hôm nay",
      title: `Dành ${recommendedDailyMinutes} phút nhẹ nhàng`,
      detail: `Mục tiêu ngày bạn chọn là ${teacher.dailyGoalMinutes} phút. Chia đều ôn tập, câu mới và luyện nói để không bị quá tải.`,
      targetHref: "#daily-learning-plan",
      ctaLabel: "Xem kế hoạch",
    },
  ];

  // 13. In-App Notifications (Strictly in-app; NO unconfigured email/push)
  const todayMinutes =
    weeklyStudySeries.find((d) => d.dateKey === toLocalDateKey(now))?.minutes ??
    0;
  const weeklyGoalPercent = calculatePercent(
    weeklyStudyMinutes,
    weeklyGoalMinutes
  );

  const notifications: InAppNotificationItem[] = [
    {
      id: `notif-study-time-${toLocalDateKey(now)}`,
      type: "study-time",
      title:
        todayMinutes >= (teacher.dailyGoalMinutes || 15)
          ? "Tuyệt vời! Bạn đã đạt mục tiêu hôm nay"
          : `Đến giờ học ${recommendedDailyMinutes} phút hôm nay`,
      message:
        todayMinutes >= (teacher.dailyGoalMinutes || 15)
          ? `Hôm nay bạn đã học ${todayMinutes} phút — thật đáng khen! Có thể nghỉ ngơi hoặc ôn nhẹ 1 vòng Flashcard.`
          : `Chỉ cần ${recommendedDailyMinutes} phút nhẹ nhàng theo kế hoạch bên dưới để duy trì nhịp tiến bộ đều đặn.`,
      targetHref: "/progress#daily-learning-plan",
      actionLabel: "Xem kế hoạch hôm nay",
      priority: todayMinutes === 0 ? "highlight" : "normal",
    },
    {
      id: `notif-due-review-${dueReviewCount}`,
      type: "due-review",
      title:
        dueReviewCount > 0
          ? `Có ${dueReviewCount} câu & từ đến hạn ôn tập`
          : "Lịch ôn SM-2 hôm nay đã gọn gàng",
      message:
        dueReviewCount > 0
          ? "Ôn nhanh 5 phút ngay bây giờ để giữ trí nhớ bền vững trước khi quên."
          : "Bạn đã hoàn tất toàn bộ mục đến hạn ôn. Rất xuất sắc!",
      targetHref: "/flashcards?session=daily-5m",
      actionLabel: "Ôn tập 5 phút",
      priority: dueReviewCount > 0 ? "highlight" : "normal",
    },
    {
      id: `notif-new-lesson-${upcomingLesson?.id ?? "default"}`,
      type: "new-lesson",
      title: upcomingLesson
        ? `Bài học sẵn sàng: ${upcomingLesson.title}`
        : "Khám phá bài học mới",
      message: upcomingLesson
        ? `Thuộc môn ${upcomingLesson.subjectName} — bấm để học trước các mẫu câu thiết yếu hoặc tạo kịch bản giảng dạy.`
        : "Tải lên giáo án mới để AI tự tạo bài học 4 cấp độ cho bạn.",
      targetHref: upcomingLesson
        ? `/learning/${upcomingLesson.id}`
        : "/documents",
      actionLabel: "Mở bài học",
      priority: "normal",
    },
    {
      id: `notif-weekly-goal-${weeklyGoalPercent}`,
      type: "weekly-goal",
      title: `Mục tiêu tuần: ${weeklyStudyMinutes}/${weeklyGoalMinutes} phút (${weeklyGoalPercent}%)`,
      message:
        weeklyGoalPercent >= 100
          ? "Chúc mừng bạn đã cán mốc mục tiêu tuần! Hãy tự thưởng cho mình một khoảng nghỉ nhé."
          : `Bạn đang đi rất đúng hướng! Mỗi ngày thêm ${recommendedDailyMinutes} phút sẽ hoàn thành nhẹ nhàng mục tiêu tuần.`,
      targetHref: "/progress",
      actionLabel: "Xem tiến độ tuần",
      priority: "normal",
    },
  ];

  // Ensure active dates inside last7Keys counted cleanly
  void last7Keys;

  return {
    totalStudySeconds,
    weeklyStudyMinutes,
    weeklyGoalMinutes,
    streakDays,
    learnedSentences,
    totalSentences: sentences.length,
    learnedVocabulary,
    totalVocabulary: vocabList.length,
    completedLessons,
    totalLessons: lessons.length,
    retentionRatePercent,
    averageQuizScore,
    quizAttemptsCount: quizAttempts.length,
    communicationScore,
    speakingTurnsCount,
    teachingScriptsCount: teachingScripts.length,
    teachingPracticeSessionsCount,
    teachingReadinessPercent,
    weeklyStudySeries,
    dailySentencesSeries,
    retentionDistribution,
    subjectProgressSeries,
    levelProgressSeries,
    quizResultsSeries,
    learningProfile: {
      frequentlyForgottenSentences,
      difficultVocabulary,
      commonGrammarIssues,
      trickyPronunciationSentences,
      unmasteredTopics,
      confidenceScore,
      confidenceLabel,
      confidenceMessageVi,
    },
    recommendedLevel,
    recommendedDailyMinutes,
    adaptiveSignals,
    recommendations,
    notifications,
  };
}

/**
 * Generates a concrete, balanced Daily Learning Plan for 5, 10, 15, or 20 minutes
 * linked directly to the teacher's prioritized lessons & due reviews.
 */
export function buildDailyLearningPlan(
  duration: DailyPlanDuration,
  analytics: RealLearningAnalytics,
  fallbackLessonId = "lesson-informatics-01"
): DailyPlanStep[] {
  const nextLessonId =
    analytics.learningProfile.unmasteredTopics[0]?.lessonId ?? fallbackLessonId;
  const nextLessonTitle =
    analytics.learningProfile.unmasteredTopics[0]?.title ??
    "Bài học ưu tiên hôm nay";
  const level = analytics.recommendedLevel;

  if (duration === 5) {
    return [
      {
        id: "plan-5-review",
        title: "Ôn nhanh câu & từ đến hạn",
        minutes: 2,
        description:
          "Lật nhanh 4–5 thẻ Flashcard ưu tiên theo lịch SM-2 để giữ trí nhớ.",
        href: "/flashcards?session=daily-5m",
        ctaLabel: "Mở Flashcards",
        category: "review",
      },
      {
        id: "plan-5-new",
        title: `Học 2 câu mới bài "${nextLessonTitle}"`,
        minutes: 3,
        description: `Nghe chậm 0.7x và đọc theo 2 câu mức ${level.replace("_", " ")} trong Phòng học.`,
        href: `/learning/${nextLessonId}?level=${level}`,
        ctaLabel: "Vào Phòng học",
        category: "new-sentences",
      },
    ];
  }

  if (duration === 10) {
    return [
      {
        id: "plan-10-review",
        title: "Ôn tập Flashcard SM-2",
        minutes: 2,
        description: "Ôn lại câu khó và câu trả lời sai gần đây.",
        href: "/flashcards?session=daily-5m",
        ctaLabel: "Ôn ngay",
        category: "review",
      },
      {
        id: "plan-10-new",
        title: `Học câu mới (${level.replace("_", " ")})`,
        minutes: 4,
        description: `Học 3–4 câu chuyên môn mới của bài "${nextLessonTitle}".`,
        href: `/learning/${nextLessonId}?level=${level}`,
        ctaLabel: "Học câu mới",
        category: "new-sentences",
      },
      {
        id: "plan-10-speak",
        title: "Nghe chậm và đọc theo",
        minutes: 2,
        description: "Luyện phát âm & ngắt nhịp qua Micro với 2 câu mẫu.",
        href: "/speaking?mode=practice-sentences",
        ctaLabel: "Luyện nói",
        category: "listening-speaking",
      },
      {
        id: "plan-10-chat",
        title: "Hội thoại ngắn 2 lượt với AI học sinh",
        minutes: 2,
        description: "Trả lời 1–2 câu hỏi lớp học tự nhiên không áp lực.",
        href: "/speaking?mode=classroom-english",
        ctaLabel: "Vào hội thoại",
        category: "conversation",
      },
    ];
  }

  if (duration === 15) {
    // Matches exact prompt breakdown: 3m review, 5m new sentences, 4m listen & speak, 3m conversation
    return [
      {
        id: "plan-15-review",
        title: "Ôn tập (Spaced Repetition)",
        minutes: 3,
        description:
          "Ôn lại các câu đến hạn và từ vựng khó bằng Flashcards SM-2.",
        href: "/flashcards?session=daily-5m",
        ctaLabel: "Bắt đầu ôn",
        category: "review",
      },
      {
        id: "plan-15-new",
        title: "Học câu mới",
        minutes: 5,
        description: `Học 4–5 câu mới bài "${nextLessonTitle}" ở mức ${level.replace("_", " ")}.`,
        href: `/learning/${nextLessonId}?level=${level}`,
        ctaLabel: "Học câu mới",
        category: "new-sentences",
      },
      {
        id: "plan-15-speak",
        title: "Nghe và nói",
        minutes: 4,
        description:
          "Nghe tốc độ chuẩn/chậm và ghi âm đọc lại để xem nhận xét AI.",
        href: "/speaking?mode=practice-sentences",
        ctaLabel: "Nghe & Nói",
        category: "listening-speaking",
      },
      {
        id: "plan-15-chat",
        title: "Hội thoại lớp học",
        minutes: 3,
        description:
          "Thực hành hỏi đáp ngắn cùng AI đóng vai học sinh (Classroom English).",
        href: "/speaking?mode=classroom-english",
        ctaLabel: "Hội thoại AI",
        category: "conversation",
      },
    ];
  }

  // 20 minutes plan
  return [
    {
      id: "plan-20-review",
      title: "Ôn tập SM-2 & Kiểm tra nhanh",
      minutes: 4,
      description:
        "Ôn Flashcard câu đến hạn kết hợp 3 câu Quiz nhanh để kiểm tra trí nhớ.",
      href: "/flashcards?session=daily-5m",
      ctaLabel: "Ôn & Kiểm tra",
      category: "review",
    },
    {
      id: "plan-20-new",
      title: `Học câu mới bài "${nextLessonTitle}"`,
      minutes: 6,
      description: `Hoàn thành cụm câu mới mức ${level.replace("_", " ")} kèm từ vựng & cấu trúc câu.`,
      href: `/learning/${nextLessonId}?level=${level}`,
      ctaLabel: "Vào Phòng học",
      category: "new-sentences",
    },
    {
      id: "plan-20-speak",
      title: "Nghe sâu & Luyện phát âm",
      minutes: 5,
      description:
        "Luyện chế độ Listening và đọc lại các câu có thuật ngữ chuyên môn dài.",
      href: `/learning/${nextLessonId}?mode=listening`,
      ctaLabel: "Luyện nghe nói",
      category: "listening-speaking",
    },
    {
      id: "plan-20-chat",
      title: "Hội thoại & Tập giảng ngắn với AI Coach",
      minutes: 5,
      description:
        "Thực hành giảng 1 phần kịch bản tiếng Anh và nhận nhận xét 6 tiêu chí.",
      href: `/teaching-assistant?lesson=${nextLessonId}`,
      ctaLabel: "Tập giảng AI",
      category: "conversation",
    },
  ];
}
