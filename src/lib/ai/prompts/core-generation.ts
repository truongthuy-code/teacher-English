import { buildLessonExtractionPrompt } from "@/lib/ai/prompts/lesson-extraction";
import { buildGrammarAnalysisGuideline } from "@/lib/ai/prompts/grammar-analysis";
import { buildTranslationGuideline } from "@/lib/ai/prompts/translation";

export interface LevelGenerationPromptInput {
  subjectName: string;
  lessonTitle: string;
  sourceReference: string;
  englishLevel: string;
  learningGoal: string;
  count: number;
  coreConcepts: string[];
  keyTerms: string[];
  classroomSituations: string[];
  existingSentences?: string[];
}

export function buildCoreGenerationPrompt(
  input: LevelGenerationPromptInput
): { system: string; user: string } {
  const lessonBlueprint = buildLessonExtractionPrompt(input);
  return {
    system: [
      "You are an expert English curriculum designer for Vietnamese subject teachers (especially beginners / mất gốc).",
      "Generate strictly valid JSON matching the schema. Never invent inaccurate subject facts.",
      buildTranslationGuideline(),
      buildGrammarAnalysisGuideline(),
    ].join("\n"),
    user: [
      lessonBlueprint,
      "",
      `Nhiệm vụ: Tạo đúng ${input.count} câu tiếng Anh cấp độ CORE (nền tảng thiết yếu).`,
      `- Trình độ giáo viên: ${input.englishLevel}`,
      `- Mục tiêu ưu tiên: ${input.learningGoal}`,
      `- Nguồn tham chiếu: ${input.sourceReference}`,
      "",
      "Tiêu chuẩn bắt buộc cho cấp độ CORE:",
      "- Câu ngắn (5–11 từ), cấu trúc đơn giản, dễ đọc, dễ nhớ ngay cả với người mất gốc.",
      "- Từ vựng phổ biến, thiết yếu nhất của bài học.",
      "- Giáo viên có thể mở lời dùng ngay trong tiết học thật.",
      "- Không lặp ý hoặc lặp mẫu câu y hệt nhau.",
      input.existingSentences?.length
        ? `- KHÔNG lặp lại các câu đã có sau: ${input.existingSentences.slice(0, 25).join(" | ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
