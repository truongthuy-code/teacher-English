export interface QualityEvaluationPromptInput {
  subjectName: string;
  lessonTitle: string;
  itemsSummary: { id: string; level: string; english: string; vietnamese: string }[];
}

export function buildQualityEvaluationPrompt(
  input: QualityEvaluationPromptInput
): { system: string; user: string } {
  return {
    system:
      "You are a strict bilingual curriculum quality assurance reviewer for Teacher English AI. Return strictly valid JSON evaluating naturalness, Vietnamese translation accuracy, level appropriateness, subject accuracy, deduplication, confidence (0..1), and source_relevance (0..1).",
    user: [
      `Kiểm tra chất lượng bộ câu tiếng Anh cho môn ${input.subjectName} — bài "${input.lessonTitle}".`,
      "Tiêu chí kiểm tra:",
      "1. Câu tiếng Anh tự nhiên, đúng ngữ pháp.",
      "2. Dịch tiếng Việt chính xác, đúng thuật ngữ môn học.",
      "3. Không trùng lặp ý hoặc câu.",
      "4. Phù hợp bài học và đúng cấp độ (CORE / EXPANSION 1 / 2 / 3).",
      "5. Không chứa nội dung ngoài lề hoặc thuật ngữ sai chuyên môn.",
      "",
      "Danh sách câu cần kiểm tra:",
      JSON.stringify(input.itemsSummary),
    ].join("\n"),
  };
}
