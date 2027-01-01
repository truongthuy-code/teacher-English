import { z } from "zod";
import type { TeachingScriptLevel, TeachingScriptSectionId } from "@/types";

export const TEACHING_SCRIPT_LEVELS: Record<
  TeachingScriptLevel,
  {
    id: TeachingScriptLevel;
    label: string;
    shortLabel: string;
    vietnameseDescription: string;
    englishRatioHint: string;
  }
> = {
  LEVEL_1: {
    id: "LEVEL_1",
    label: "Level 1: Basic classroom English",
    shortLabel: "Level 1 • Cơ bản",
    vietnameseDescription:
      "Các câu ngắn, đơn giản, dễ đọc, phù hợp giáo viên mới bắt đầu đưa tiếng Anh vào lớp.",
    englishRatioHint: "~30% tiếng Anh trên lớp",
  },
  LEVEL_2: {
    id: "LEVEL_2",
    label: "Level 2: Natural teacher English",
    shortLabel: "Level 2 • Tự nhiên",
    vietnameseDescription:
      "Câu giao tiếp tự nhiên, thân thiện khi điều phối hoạt động và tương tác với học sinh.",
    englishRatioHint: "~55% tiếng Anh trên lớp",
  },
  LEVEL_3: {
    id: "LEVEL_3",
    label: "Level 3: Professional teaching English",
    shortLabel: "Level 3 • Chuyên nghiệp",
    vietnameseDescription:
      "Ngôn ngữ sư phạm chuyên nghiệp, diễn đạt thuật ngữ chuyên môn mạch lạc và chính xác.",
    englishRatioHint: "~80% tiếng Anh trên lớp",
  },
  LEVEL_4: {
    id: "LEVEL_4",
    label: "Level 4: Full English lesson",
    shortLabel: "Level 4 • Toàn bài tiếng Anh",
    vietnameseDescription:
      "Kịch bản đầy đủ chi tiết để giảng dạy gần như hoàn toàn bằng tiếng Anh (song ngữ / quốc tế).",
    englishRatioHint: "95–100% tiếng Anh trên lớp",
  },
};

export const TEACHING_SCRIPT_LEVEL_ORDER: TeachingScriptLevel[] = [
  "LEVEL_1",
  "LEVEL_2",
  "LEVEL_3",
  "LEVEL_4",
];

export interface ScriptSectionMeta {
  id: TeachingScriptSectionId;
  label: string;
  vietnameseLabel: string;
  description: string;
}

export const TEACHING_SCRIPT_SECTIONS: ScriptSectionMeta[] = [
  {
    id: "opening",
    label: "Opening",
    vietnameseLabel: "Chào lớp, ổn định lớp",
    description: "Chào hỏi, kiểm tra sĩ số và tạo không khí tích cực đầu tiết.",
  },
  {
    id: "warm_up",
    label: "Warm-up",
    vietnameseLabel: "Câu hỏi khởi động",
    description: "Đặt câu hỏi gợi mở gần gũi kết nối trải nghiệm học sinh.",
  },
  {
    id: "review",
    label: "Review",
    vietnameseLabel: "Ôn bài cũ",
    description: "Nhắc lại nhanh kiến thức nền từ tiết trước.",
  },
  {
    id: "introduction",
    label: "Introduction",
    vietnameseLabel: "Giới thiệu bài mới",
    description: "Nêu tên bài học và mục tiêu chính của tiết hôm nay.",
  },
  {
    id: "explanation",
    label: "Explanation",
    vietnameseLabel: "Giải thích kiến thức",
    description: "Trình bày khái niệm cốt lõi bám sát nội dung chuyên môn gốc.",
  },
  {
    id: "instructions",
    label: "Instructions",
    vietnameseLabel: "Hướng dẫn hoạt động",
    description: "Giao việc nhóm, thực hành máy tính hoặc làm bài tập rõ ràng.",
  },
  {
    id: "questions",
    label: "Questions",
    vietnameseLabel: "Câu hỏi dành cho học sinh",
    description: "Đặt câu hỏi kiểm tra mức độ hiểu bài trong lúc giảng.",
  },
  {
    id: "classroom_interaction",
    label: "Classroom interaction",
    vietnameseLabel: "Phản hồi học sinh",
    description: "Khen ngợi, gợi ý nhẹ nhàng khi học sinh trả lời đúng hoặc chưa đúng.",
  },
  {
    id: "transition",
    label: "Transition",
    vietnameseLabel: "Chuyển hoạt động",
    description: "Dẫn dắt mượt mà sang phần thực hành hoặc mục kiến thức tiếp theo.",
  },
  {
    id: "assessment",
    label: "Assessment",
    vietnameseLabel: "Kiểm tra kiến thức",
    description: "Kiểm tra nhanh cuối hoạt động để xác nhận học sinh nắm bài.",
  },
  {
    id: "summary",
    label: "Summary",
    vietnameseLabel: "Tổng kết bài",
    description: "Chốt lại các điểm trọng tâm học sinh cần ghi nhớ.",
  },
  {
    id: "homework",
    label: "Homework",
    vietnameseLabel: "Giao nhiệm vụ về nhà",
    description: "Dặn dò bài tập về nhà và chuẩn bị cho tiết học kế tiếp.",
  },
];

export const TEACHING_SECTION_MAP = Object.fromEntries(
  TEACHING_SCRIPT_SECTIONS.map((s) => [s.id, s])
) as Record<TeachingScriptSectionId, ScriptSectionMeta>;

export const teachingScriptLevelSchema = z.enum([
  "LEVEL_1",
  "LEVEL_2",
  "LEVEL_3",
  "LEVEL_4",
]);

export const teachingScriptSectionSchema = z.enum([
  "opening",
  "warm_up",
  "review",
  "introduction",
  "explanation",
  "instructions",
  "questions",
  "classroom_interaction",
  "transition",
  "assessment",
  "summary",
  "homework",
]);

export const teachingScriptVocabSchema = z.object({
  word: z.string().min(1),
  phonetic: z.string().default(""),
  meaning: z.string().min(1),
  partOfSpeech: z.string().default("thuật ngữ"),
});

export const teachingScriptLineSchema = z.object({
  id: z.string().min(1),
  section: teachingScriptSectionSchema,
  slideNumber: z.number().int().min(1).max(60).optional(),
  slideTitle: z.string().optional(),
  english: z.string().min(2),
  vietnamese: z.string().min(2),
  ipa: z.string().default(""),
  teachingContext: z.string().min(2),
  alternativeExpressions: z.array(z.string().min(2)).default([]),
  vocabulary: z.array(teachingScriptVocabSchema).default([]),
  level: teachingScriptLevelSchema,
});

export const teachingSlideBlockSchema = z.object({
  slideNumber: z.number().int().min(1),
  slideTitle: z.string().min(1),
  sourceSlideSummary: z.string().default(""),
  sections: z.array(teachingScriptSectionSchema).default([]),
});

export const generateScriptRequestSchema = z.object({
  action: z.enum(["generate", "regenerate-section"]).default("generate"),
  subjectId: z.string().min(1),
  subjectName: z.string().min(1),
  lessonId: z.string().min(1),
  lessonTitle: z.string().min(1),
  lessonEnglishTitle: z.string().optional(),
  documentId: z.string().optional(),
  documentTitle: z.string().optional(),
  documentFileType: z.string().optional(),
  sourceText: z
    .string()
    .max(150_000)
    .default("")
    .transform((s) => s.slice(0, 24_000)),
  keywords: z.array(z.string()).max(25).default([]),
  teacherEnglishLevel: z
    .enum(["beginner", "A1", "A2", "B1", "B2", "C1"])
    .default("beginner"),
  scriptLevel: teachingScriptLevelSchema.default("LEVEL_2"),
  enableSlideMode: z.boolean().default(false),
  targetSection: teachingScriptSectionSchema.optional(),
  existingLinesInSection: z.array(z.string()).default([]),
});

export type GenerateScriptRequest = z.infer<typeof generateScriptRequestSchema>;

export const coachRequestSchema = z.object({
  scriptTitle: z.string().min(1).max(240),
  subjectName: z.string().min(1).max(120),
  lessonTitle: z.string().min(1).max(240),
  scriptLevel: teachingScriptLevelSchema.default("LEVEL_2"),
  practiceMode: z.enum(["read-script", "free-teaching"]).default("read-script"),
  referenceScriptText: z.string().max(4000).default(""),
  keywords: z.array(z.string()).max(25).default([]),
  transcript: z.string().min(1).max(4000),
  inputMethod: z.enum(["voice", "text"]).default("text"),
  durationSeconds: z.number().min(0).max(1200).default(0),
});

export type TeachingCoachRequest = z.infer<typeof coachRequestSchema>;

export const aiScriptModelResponseSchema = z.object({
  lines: z.array(teachingScriptLineSchema).min(1),
  slides: z.array(teachingSlideBlockSchema).default([]),
});

export const TEACHING_SCRIPT_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["lines", "slides"],
  properties: {
    slides: {
      type: "array",
      items: {
        type: "object",
        required: ["slideNumber", "slideTitle", "sourceSlideSummary", "sections"],
        properties: {
          slideNumber: { type: "number" },
          slideTitle: { type: "string" },
          sourceSlideSummary: { type: "string" },
          sections: { type: "array", items: { type: "string" } },
        },
      },
    },
    lines: {
      type: "array",
      items: {
        type: "object",
        required: [
          "id",
          "section",
          "english",
          "vietnamese",
          "ipa",
          "teachingContext",
          "alternativeExpressions",
          "vocabulary",
          "level",
        ],
        properties: {
          id: { type: "string" },
          section: { type: "string" },
          slideNumber: { type: "number" },
          slideTitle: { type: "string" },
          english: { type: "string" },
          vietnamese: { type: "string" },
          ipa: { type: "string" },
          teachingContext: { type: "string" },
          alternativeExpressions: { type: "array", items: { type: "string" } },
          vocabulary: {
            type: "array",
            items: {
              type: "object",
              required: ["word", "phonetic", "meaning", "partOfSpeech"],
              properties: {
                word: { type: "string" },
                phonetic: { type: "string" },
                meaning: { type: "string" },
                partOfSpeech: { type: "string" },
              },
            },
          },
          level: { type: "string" },
        },
      },
    },
  },
};
