import { buildLessonExtractionPrompt } from "@/lib/ai/prompts/lesson-extraction";
import { buildGrammarAnalysisGuideline } from "@/lib/ai/prompts/grammar-analysis";
import { buildTranslationGuideline } from "@/lib/ai/prompts/translation";
import type { LevelGenerationPromptInput } from "@/lib/ai/prompts/core-generation";

export function buildExpansion1Prompt(
  input: LevelGenerationPromptInput
): { system: string; user: string } {
  const lessonBlueprint = buildLessonExtractionPrompt(input);
  return {
    system: [
      "You are an expert English teacher-trainer helping Vietnamese subject teachers communicate naturally in class.",
      "Generate strictly valid JSON matching the schema. Keep sentences natural, practical, and accurate to the subject.",
      buildTranslationGuideline(),
      buildGrammarAnalysisGuideline(),
    ].join("\n"),
    user: [
      lessonBlueprint,
      "",
      `Nhiệm vụ: Tạo đúng ${input.count} câu tiếng Anh cấp độ EXPANSION 1 (mở rộng & giao tiếp lớp học).`,
      `- Trình độ giáo viên: ${input.englishLevel}`,
      `- Mục tiêu ưu tiên: ${input.learningGoal}`,
      `- Nguồn tham chiếu: ${input.sourceReference}`,
      "",
      "Tiêu chuẩn bắt buộc cho EXPANSION 1:",
      "- Mở rộng từ ý CORE thành câu hoàn chỉnh tự nhiên (10–16 từ).",
      "- Bao gồm giải thích khái niệm đơn giản, câu hỏi – đáp với học sinh và hướng dẫn hoạt động lớp học.",
      "- Đa dạng biến thể câu CORE, không tạo câu khó gượng ép.",
      input.existingSentences?.length
        ? `- KHÔNG lặp lại các câu đã có sau: ${input.existingSentences.slice(0, 25).join(" | ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
