import { evaluateEnglishAttempt } from "@/components/learning/room/learning-helpers";
import type {
  DynamicQuizQuestionType,
  GeneratedQuizQuestion,
  LessonItem,
  QuizConfig,
  SentenceItem,
  SubjectItem,
  VocabularyMatchPair,
} from "@/types";

export const QUIZ_TYPE_META: Record<
  DynamicQuizQuestionType,
  { label: string; shortLabel: string; description: string }
> = {
  multiple_choice: {
    label: "Multiple Choice (Trắc nghiệm)",
    shortLabel: "Trắc nghiệm",
    description: "Chọn nghĩa tiếng Việt chính xác cho câu tiếng Anh",
  },
  fill_blank: {
    label: "Fill in the Blank (Điền từ)",
    shortLabel: "Điền từ",
    description: "Điền từ khóa chuyên môn còn thiếu vào câu",
  },
  sentence_ordering: {
    label: "Sentence Ordering (Sắp xếp câu)",
    shortLabel: "Sắp xếp câu",
    description: "Sắp xếp các từ/cụm từ thành câu tiếng Anh đúng trật tự",
  },
  translation: {
    label: "Translation (Dịch Việt → Anh)",
    shortLabel: "Dịch Việt → Anh",
    description: "Viết câu tiếng Anh tương ứng từ nghĩa tiếng Việt",
  },
  listening: {
    label: "Listening (Nghe & Chọn câu)",
    shortLabel: "Nghe chọn câu",
    description: "Nghe audio phát âm rồi chọn đúng câu tiếng Anh",
  },
  vocabulary_matching: {
    label: "Vocabulary Matching (Ghép từ)",
    shortLabel: "Ghép từ vựng",
    description: "Ghép các thuật ngữ tiếng Anh với nghĩa tiếng Việt tương ứng",
  },
};

export const ALL_QUIZ_TYPES: DynamicQuizQuestionType[] = [
  "multiple_choice",
  "fill_blank",
  "sentence_ordering",
  "translation",
  "listening",
  "vocabulary_matching",
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function pickBlankTarget(sentence: SentenceItem): {
  blanked: string;
  answer: string;
  hint: string;
} {
  // Prefer a keyVocabulary phrase that actually appears verbatim in the English sentence
  for (const vocab of sentence.keyVocabulary) {
    const regex = new RegExp(`\\b${escapeRegExp(vocab.word)}\\b`, "i");
    const match = sentence.english.match(regex);
    if (match) {
      return {
        blanked: sentence.english.replace(regex, "________"),
        answer: match[0],
        hint: `Gợi ý nghĩa: "${vocab.meaning}" (${vocab.partOfSpeech})`,
      };
    }
  }

  // Fallback: pick a meaningful content word (>= 4 chars)
  const tokens = sentence.english.split(/\s+/);
  const candidate =
    tokens.find((t) => t.replace(/[^a-zA-Z]/g, "").length >= 5) ??
    tokens[Math.min(2, tokens.length - 1)] ??
    tokens[0];
  const cleanWord = candidate.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
  const regex = new RegExp(`\\b${escapeRegExp(cleanWord)}\\b`);

  return {
    blanked: sentence.english.replace(regex, "________"),
    answer: cleanWord,
    hint: `Điền từ còn thiếu (${cleanWord.length} chữ cái, bắt đầu bằng "${cleanWord[0]?.toLowerCase() ?? ""}")`,
  };
}

function buildSentenceChunks(english: string): string[] {
  const cleanWords = english
    .trim()
    .replace(/[.?!]+$/, "")
    .split(/\s+/)
    .filter(Boolean);

  // If sentence is long (> 8 words), group into natural 2-word chunks so ordering stays pleasant on mobile
  if (cleanWords.length <= 8) {
    return cleanWords;
  }
  const chunks: string[] = [];
  for (let i = 0; i < cleanWords.length; i += 2) {
    chunks.push(cleanWords.slice(i, i + 2).join(" "));
  }
  return chunks;
}

function buildDistractors(
  pool: string[],
  correct: string,
  count = 3
): string[] {
  const unique = Array.from(
    new Set(pool.filter((item) => item.trim() !== correct.trim() && item.trim().length > 0))
  );
  return shuffleArray(unique).slice(0, count);
}

/**
 * Dynamically generates a quiz from real lesson sentences & vocabulary
 * respecting the teacher's selected subject, lesson, level, count, and question types.
 */
export function generateQuizFromLessonData(
  config: QuizConfig,
  allSentences: SentenceItem[],
  lessons: LessonItem[],
  subjects: SubjectItem[]
): GeneratedQuizQuestion[] {
  const selectedTypes: DynamicQuizQuestionType[] =
    config.questionTypes.length > 0 ? config.questionTypes : ALL_QUIZ_TYPES;

  // Filter source sentences by configuration
  let filtered = allSentences.filter((s) => {
    if (config.subjectId !== "all" && s.subjectId !== config.subjectId) {
      return false;
    }
    if (config.lessonId !== "all" && s.lessonId !== config.lessonId) {
      return false;
    }
    if (config.level !== "all" && s.level !== config.level) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    return [];
  }

  const lessonMap = new Map(lessons.map((l) => [l.id, l]));
  const subjectMap = new Map(subjects.map((sub) => [sub.id, sub]));

  // Pool of all Vietnamese meanings & English sentences for plausible distractors
  const allViPool = allSentences.map((s) => s.vietnamese);
  const allEnPool = allSentences.map((s) => s.english);
  const allVocabPool: VocabularyMatchPair[] = [];
  const seenVocab = new Set<string>();

  for (const s of [...filtered, ...allSentences]) {
    for (const v of s.keyVocabulary) {
      const key = v.word.toLowerCase();
      if (seenVocab.has(key)) continue;
      seenVocab.add(key);
      allVocabPool.push({
        id: `pair-${key.replace(/[^a-z0-9]+/g, "-")}`,
        word: v.word,
        meaning: v.meaning,
        phonetic: v.phonetic,
      });
    }
  }

  // Prefer vocabulary belonging to the filtered sentences first for matching
  const filteredVocabPool: VocabularyMatchPair[] = [];
  const seenFilteredVocab = new Set<string>();
  for (const s of filtered) {
    for (const v of s.keyVocabulary) {
      const key = v.word.toLowerCase();
      if (seenFilteredVocab.has(key)) continue;
      seenFilteredVocab.add(key);
      filteredVocabPool.push({
        id: `pair-${key.replace(/[^a-z0-9]+/g, "-")}`,
        word: v.word,
        meaning: v.meaning,
        phonetic: v.phonetic,
      });
    }
  }

  const desiredCount = Math.max(1, Math.min(20, config.questionCount));
  filtered = shuffleArray(filtered);

  const questions: GeneratedQuizQuestion[] = [];

  for (let i = 0; i < desiredCount; i++) {
    const sentence = filtered[i % filtered.length];
    const lesson = lessonMap.get(sentence.lessonId);
    const subject = subjectMap.get(sentence.subjectId);
    const subjectName = subject?.name ?? lesson?.subjectName ?? "Môn học";
    const lessonTitle = lesson?.title ?? "Bài học";

    // Cycle through selected question types cleanly
    let qType = selectedTypes[i % selectedTypes.length];

    // If vocabulary matching requested but fewer than 3 unique terms exist globally, fallback gracefully
    if (qType === "vocabulary_matching" && allVocabPool.length < 3) {
      qType = "multiple_choice";
    }

    const qId = `quiz-q-${Date.now()}-${i}-${sentence.id}`;

    if (qType === "multiple_choice") {
      const distractors = buildDistractors(allViPool, sentence.vietnamese, 3);
      const options = shuffleArray([sentence.vietnamese, ...distractors]);
      questions.push({
        id: qId,
        type: "multiple_choice",
        subjectId: sentence.subjectId,
        subjectName,
        lessonId: sentence.lessonId,
        lessonTitle,
        level: sentence.level,
        sourceSentenceId: sentence.id,
        promptVietnamese: "Chọn nghĩa tiếng Việt đúng nhất cho câu tiếng Anh sau:",
        promptEnglish: sentence.english,
        audioText: sentence.english,
        options,
        correctAnswer: sentence.vietnamese,
        explanation: `${sentence.english} = "${sentence.vietnamese}". ${sentence.grammarTip}`,
        grammarTip: sentence.grammarTip,
      });
    } else if (qType === "fill_blank") {
      const { blanked, answer, hint } = pickBlankTarget(sentence);
      const otherWords = allVocabPool
        .map((v) => v.word)
        .filter((w) => w.toLowerCase() !== answer.toLowerCase());
      const wordBank = shuffleArray([
        answer,
        ...shuffleArray(otherWords).slice(0, 3),
      ]);

      questions.push({
        id: qId,
        type: "fill_blank",
        subjectId: sentence.subjectId,
        subjectName,
        lessonId: sentence.lessonId,
        lessonTitle,
        level: sentence.level,
        sourceSentenceId: sentence.id,
        promptVietnamese: `Điền từ/cụm từ còn thiếu để hoàn thành câu: "${sentence.vietnamese}"`,
        blankSentence: blanked,
        blankHint: hint,
        wordBank,
        audioText: sentence.english,
        correctAnswer: answer,
        explanation: `Đáp án đúng là "${answer}". Câu đầy đủ: "${sentence.english}". ${sentence.grammarTip}`,
        grammarTip: sentence.grammarTip,
      });
    } else if (qType === "sentence_ordering") {
      const orderedTokens = buildSentenceChunks(sentence.english);
      let shuffled = shuffleArray(orderedTokens);
      if (
        orderedTokens.length > 1 &&
        shuffled.join(" ") === orderedTokens.join(" ")
      ) {
        shuffled = [...orderedTokens.slice(1), orderedTokens[0]];
      }

      questions.push({
        id: qId,
        type: "sentence_ordering",
        subjectId: sentence.subjectId,
        subjectName,
        lessonId: sentence.lessonId,
        lessonTitle,
        level: sentence.level,
        sourceSentenceId: sentence.id,
        promptVietnamese: `Sắp xếp các mảnh từ sau thành câu tiếng Anh đúng cho nghĩa: "${sentence.vietnamese}"`,
        shuffledTokens: shuffled,
        audioText: sentence.english,
        correctAnswer: orderedTokens.join(" "),
        explanation: `Trật tự đúng: "${sentence.english}". ${sentence.sentencePattern ? `Cấu trúc: ${sentence.sentencePattern}` : sentence.grammarTip}`,
        grammarTip: sentence.grammarTip,
      });
    } else if (qType === "translation") {
      questions.push({
        id: qId,
        type: "translation",
        subjectId: sentence.subjectId,
        subjectName,
        lessonId: sentence.lessonId,
        lessonTitle,
        level: sentence.level,
        sourceSentenceId: sentence.id,
        promptVietnamese: "Dịch câu sau sang tiếng Anh (không cần quá lo về dấu câu):",
        promptEnglish: sentence.vietnamese,
        audioText: sentence.english,
        correctAnswer: sentence.english,
        explanation: `Câu tiếng Anh chuẩn: "${sentence.english}" (${sentence.phoneticHint}). ${sentence.grammarTip}`,
        grammarTip: sentence.grammarTip,
      });
    } else if (qType === "listening") {
      const distractors = buildDistractors(allEnPool, sentence.english, 3);
      const options = shuffleArray([sentence.english, ...distractors]);
      questions.push({
        id: qId,
        type: "listening",
        subjectId: sentence.subjectId,
        subjectName,
        lessonId: sentence.lessonId,
        lessonTitle,
        level: sentence.level,
        sourceSentenceId: sentence.id,
        promptVietnamese:
          "Nghe đoạn phát âm tiếng Anh (tốc độ chuẩn hoặc chậm) và chọn câu đúng:",
        audioText: sentence.english,
        options,
        correctAnswer: sentence.english,
        explanation: `Câu vừa phát là: "${sentence.english}" — Nghĩa: "${sentence.vietnamese}".`,
        grammarTip: sentence.grammarTip,
      });
    } else {
      // vocabulary_matching
      const sourcePool =
        filteredVocabPool.length >= 3 ? filteredVocabPool : allVocabPool;
      const pickedPairs = shuffleArray(sourcePool).slice(
        0,
        Math.min(4, sourcePool.length)
      );
      questions.push({
        id: qId,
        type: "vocabulary_matching",
        subjectId: sentence.subjectId,
        subjectName,
        lessonId: sentence.lessonId,
        lessonTitle,
        level: sentence.level,
        sourceSentenceId: sentence.id,
        promptVietnamese:
          "Ghép từng từ/thuật ngữ tiếng Anh ở cột trái với nghĩa tiếng Việt đúng ở cột phải:",
        matchingPairs: pickedPairs,
        correctAnswer: pickedPairs
          .map((p) => `${p.word} = ${p.meaning}`)
          .join(" | "),
        explanation: `Các cặp từ vựng chính xác: ${pickedPairs
          .map((p) => `${p.word} (${p.phonetic}): ${p.meaning}`)
          .join("; ")}.`,
      });
    }
  }

  return questions;
}

/**
 * Evaluates a user's answer for any of the 6 question types.
 */
export function gradeQuizQuestion(
  question: GeneratedQuizQuestion,
  userAnswer: string
): { isCorrect: boolean; scorePercent: number; feedback: string } {
  const trimmed = userAnswer.trim();

  if (question.type === "multiple_choice" || question.type === "listening") {
    const isCorrect = trimmed === question.correctAnswer.trim();
    return {
      isCorrect,
      scorePercent: isCorrect ? 100 : 0,
      feedback: isCorrect ? "Chính xác!" : "Chưa chính xác.",
    };
  }

  if (question.type === "fill_blank") {
    const normUser = trimmed.toLowerCase().replace(/[^a-z0-9\s'-]/g, "").trim();
    const normCorrect = question.correctAnswer
      .toLowerCase()
      .replace(/[^a-z0-9\s'-]/g, "")
      .trim();
    const isCorrect = normUser === normCorrect;
    return {
      isCorrect,
      scorePercent: isCorrect ? 100 : 0,
      feedback: isCorrect
        ? "Điền từ chính xác!"
        : `Đáp án đúng là "${question.correctAnswer}".`,
    };
  }

  if (question.type === "sentence_ordering") {
    const normUser = trimmed.toLowerCase().replace(/\s+/g, " ");
    const normCorrect = question.correctAnswer.toLowerCase().replace(/\s+/g, " ");
    const isCorrect = normUser === normCorrect;
    return {
      isCorrect,
      scorePercent: isCorrect ? 100 : 0,
      feedback: isCorrect
        ? "Sắp xếp trật tự câu hoàn toàn chính xác!"
        : "Trật tự câu chưa đúng, hãy xem lại cấu trúc bên dưới.",
    };
  }

  if (question.type === "translation") {
    const evalResult = evaluateEnglishAttempt(trimmed, question.correctAnswer);
    return {
      isCorrect: evalResult.passed,
      scorePercent: evalResult.score,
      feedback: evalResult.feedback,
    };
  }

  // vocabulary_matching: userAnswer is serialized "word=meaning | ..."
  if (question.type === "vocabulary_matching" && question.matchingPairs) {
    let matched = 0;
    const pairs = question.matchingPairs;
    const map = new Map<string, string>();
    for (const part of trimmed.split("|")) {
      const [w, m] = part.split("=").map((s) => s.trim());
      if (w && m) map.set(w, m);
    }
    for (const pair of pairs) {
      if (map.get(pair.word) === pair.meaning) {
        matched += 1;
      }
    }
    const scorePercent = Math.round((matched / Math.max(1, pairs.length)) * 100);
    const isCorrect = matched === pairs.length;
    return {
      isCorrect,
      scorePercent,
      feedback: isCorrect
        ? `Ghép chính xác toàn bộ ${pairs.length}/${pairs.length} cặp từ!`
        : `Bạn ghép đúng ${matched}/${pairs.length} cặp từ.`,
    };
  }

  return { isCorrect: false, scorePercent: 0, feedback: "Chưa có câu trả lời." };
}
