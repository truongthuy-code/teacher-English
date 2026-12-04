import type { LearningMode, SentenceLearningStatus } from "@/types";

export interface LearningModeMeta {
  id: LearningMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const LEARNING_MODES: LearningModeMeta[] = [
  {
    id: "study",
    label: "Học câu (Study)",
    shortLabel: "Học câu",
    description:
      "Đọc câu mẫu, nghe phát âm và tự bật/tắt nghĩa, IPA, từ vựng, ngữ pháp khi cần.",
  },
  {
    id: "listening",
    label: "Luyện nghe (Listening)",
    shortLabel: "Luyện nghe",
    description:
      "Ẩn câu tiếng Anh, nghe phát âm (chuẩn hoặc chậm) rồi đoán hoặc gõ lại câu.",
  },
  {
    id: "speaking",
    label: "Luyện nói (Speaking)",
    shortLabel: "Luyện nói",
    description:
      "Nghe câu mẫu chuẩn và đọc theo để làm quen nhịp điệu, trọng âm trên lớp.",
  },
  {
    id: "vi-to-en",
    label: "Việt → Anh",
    shortLabel: "Việt → Anh",
    description:
      "Nhìn nghĩa tiếng Việt, tự nói hoặc viết lại câu tiếng Anh rồi kiểm tra đáp án.",
  },
  {
    id: "review",
    label: "Ôn tập (Review)",
    shortLabel: "Ôn tập",
    description:
      "Chỉ hiển thị các câu chưa nhớ (Learning) hoặc đã đánh dấu đến hạn ôn (Review due).",
  },
];

export const SENTENCE_STATUS_META: Record<
  SentenceLearningStatus,
  {
    label: string;
    badgeClass: string;
  }
> = {
  new: {
    label: "Mới",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
  learning: {
    label: "Đang học",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  known: {
    label: "Đã nhớ",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  review_due: {
    label: "Cần ôn lại",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
  },
};

export interface AttemptEvaluation {
  score: number;
  passed: boolean;
  feedback: string;
  wordMatches: { word: string; matched: boolean }[];
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

/**
 * Evaluates a user's spoken or typed English sentence against the target sentence.
 * Uses bag/order-tolerant word matching so minor punctuation differences don't penalize learners.
 */
export function evaluateEnglishAttempt(
  attempt: string,
  target: string
): AttemptEvaluation {
  const targetTokens = target.trim().split(/\s+/).filter(Boolean);
  const targetClean = normalizeWords(target);
  const attemptClean = normalizeWords(attempt);

  if (targetClean.length === 0 || attemptClean.length === 0) {
    return {
      score: 0,
      passed: false,
      feedback: "Hãy nhập hoặc đọc câu tiếng Anh trước khi kiểm tra.",
      wordMatches: targetTokens.map((word) => ({ word, matched: false })),
    };
  }

  const remaining = new Map<string, number>();
  for (const w of attemptClean) {
    remaining.set(w, (remaining.get(w) ?? 0) + 1);
  }

  let matchedCount = 0;
  const wordMatches = targetTokens.map((rawWord) => {
    const clean = normalizeWords(rawWord)[0] ?? "";
    const available = clean ? (remaining.get(clean) ?? 0) : 0;
    if (available > 0) {
      remaining.set(clean, available - 1);
      matchedCount += 1;
      return { word: rawWord, matched: true };
    }
    return { word: rawWord, matched: false };
  });

  const precisionPenalty =
    attemptClean.length > targetClean.length + 4
      ? Math.max(0.75, targetClean.length / attemptClean.length)
      : 1;

  const score = Math.min(
    100,
    Math.round((matchedCount / Math.max(1, targetTokens.length)) * 100 * precisionPenalty)
  );
  const passed = score >= 75;

  let feedback = "Gần đúng rồi! Hãy xem các từ tô nhạt và thử lại thêm một lần.";
  if (score === 100) {
    feedback = "Chính xác tuyệt đối! Bạn đã nắm vững câu này.";
  } else if (score >= 85) {
    feedback = "Rất tốt! Chỉ sai lệch rất nhỏ ở vài từ phụ.";
  } else if (score >= 75) {
    feedback = "Đạt yêu cầu! Bạn đã truyền tải đúng các từ khóa chính.";
  } else if (score < 40) {
    feedback = "Chưa khớp nhiều từ khóa — hãy nghe chậm (0.7x) hoặc xem đáp án mẫu.";
  }

  return { score, passed, feedback, wordMatches };
}

export function formatStudyDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  if (sec < 60) {
    return `${sec} giây`;
  }
  const minutes = Math.floor(sec / 60);
  const remSeconds = sec % 60;
  if (minutes < 60) {
    return remSeconds > 0 ? `${minutes}p ${remSeconds}s` : `${minutes} phút`;
  }
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes > 0 ? `${hours}g ${remMinutes}p` : `${hours} giờ`;
}
