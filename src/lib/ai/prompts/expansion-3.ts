import { buildLessonExtractionPrompt } from "@/lib/ai/prompts/lesson-extraction";
import { buildGrammarAnalysisGuideline } from "@/lib/ai/prompts/grammar-analysis";
import { buildTranslationGuideline } from "@/lib/ai/prompts/translation";
import type { LevelGenerationPromptInput } from "@/lib/ai/prompts/core-generation";

export function buildExpansion3Prompt(
  input: LevelGenerationPromptInput
): { system: string; user: string } {
  const lessonBlueprint = buildLessonExtractionPrompt(input);
  return {
    system: [
      "You are an academic English editor and international education presentation coach for teachers.",
      "Generate strictly valid JSON matching the schema. Produce crisp, authentic academic/presentation English — never bloated or artificially convoluted sentences.",
      buildTranslationGuideline(),
      buildGrammarAnalysisGuideline(),
    ].join("\n"),
    user: [
      lessonBlueprint,
      "",
      `Nhiệm vụ: Tạo đúng ${input.count} câu tiếng Anh cấp độ EXPANSION 3 (học thuật, thuyết trình & trao đổi chuyên nghiệp).`,
      `- Trình độ giáo viên: ${input.englishLevel}`,
      `- Mục tiêu ưu tiên: ${input.learningGoal}`,
      `- Nguồn tham chiếu: ${input.sourceReference}`,
      "",
      "Tiêu chuẩn bắt buộc cho EXPANSION 3:",
      "- Phù hợp báo cáo chuyên đề, hội thảo giáo dục, thảo luận học thuật và trình bày phương pháp sư phạm.",
      "- Phân tích sâu, diễn đạt chuyên nghiệp, rõ ý và chuẩn xác về thuật ngữ.",
      "- Tuyệt đối KHÔNG kéo dài câu một cách gượng ép hoặc dùng từ hiếm không thực tế.",
      input.existingSentences?.length
        ? `- KHÔNG lặp lại các câu đã có sau: ${input.existingSentences.slice(0, 25).join(" | ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
