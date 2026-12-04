import { buildLessonExtractionPrompt } from "@/lib/ai/prompts/lesson-extraction";
import { buildGrammarAnalysisGuideline } from "@/lib/ai/prompts/grammar-analysis";
import { buildTranslationGuideline } from "@/lib/ai/prompts/translation";
import type { LevelGenerationPromptInput } from "@/lib/ai/prompts/core-generation";

export function buildExpansion2Prompt(
  input: LevelGenerationPromptInput
): { system: string; user: string } {
  const lessonBlueprint = buildLessonExtractionPrompt(input);
  return {
    system: [
      "You are an expert bilingual subject-matter instructor creating professional English sentences for Vietnamese teachers.",
      "Generate strictly valid JSON matching the schema. Prioritize domain accuracy and clear explanation of mechanisms and principles.",
      buildTranslationGuideline(),
      buildGrammarAnalysisGuideline(),
    ].join("\n"),
    user: [
      lessonBlueprint,
      "",
      `Nhiệm vụ: Tạo đúng ${input.count} câu tiếng Anh cấp độ EXPANSION 2 (chuyên môn & giải thích sâu).`,
      `- Trình độ giáo viên: ${input.englishLevel}`,
      `- Mục tiêu ưu tiên: ${input.learningGoal}`,
      `- Nguồn tham chiếu: ${input.sourceReference}`,
      "",
      "Tiêu chuẩn bắt buộc cho EXPANSION 2:",
      "- Sử dụng thuật ngữ chuyên ngành chính xác của môn học.",
      "- Giải thích nguyên lý, mối quan hệ nhân quả, phân tích quy trình và ví dụ cụ thể.",
      "- Câu mạch lạc (14–22 từ), KHÔNG cố làm câu khó hay rườm rà chỉ để tăng độ dài.",
      input.existingSentences?.length
        ? `- KHÔNG lặp lại các câu đã có sau: ${input.existingSentences.slice(0, 25).join(" | ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
