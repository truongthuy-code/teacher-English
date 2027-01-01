import { z } from "zod";
import type {
  BilingualEnglishLevel,
  BilingualLayoutMode,
} from "@/types";

export const bilingualLayoutModeSchema = z.enum(["two_column", "interleaved"]);
export const bilingualEnglishLevelSchema = z.enum([
  "basic",
  "natural",
  "academic",
]);
export const bilingualBlockTypeSchema = z.enum([
  "heading",
  "paragraph",
  "bullet_list",
  "activity",
  "table",
  "slide",
]);

export const BILINGUAL_LAYOUT_MODES: Record<
  BilingualLayoutMode,
  { label: string; shortLabel: string; description: string }
> = {
  two_column: {
    label: "Bảng 2 cột song song (Việt | Anh)",
    shortLabel: "2 cột song song",
    description:
      "Cột trái Tiếng Việt, cột phải Tiếng Anh đối chiếu từng mục — chuẩn in ấn & nộp hồ sơ tổ chuyên môn.",
  },
  interleaved: {
    label: "Xen kẽ từng đoạn (Việt → Anh)",
    shortLabel: "Xen kẽ từng đoạn",
    description:
      "Đoạn Tiếng Việt phía trên, bản Tiếng Anh ngay bên dưới — dễ theo dõi trên điện thoại & khi đứng lớp.",
  },
};

export const BILINGUAL_ENGLISH_LEVELS: Record<
  BilingualEnglishLevel,
  { label: string; badge: string; description: string }
> = {
  basic: {
    label: "Cơ bản (A1–A2)",
    badge: "Dễ nói trên lớp",
    description:
      "Câu tiếng Anh ngắn gọn, từ vựng phổ thông, dễ đọc và dễ áp dụng ngay cho giáo viên mới dạy song ngữ.",
  },
  natural: {
    label: "Tự nhiên chuẩn sư phạm (B1)",
    badge: "Khuyên dùng",
    description:
      "Diễn đạt tự nhiên, rõ ràng, kết hợp chính xác thuật ngữ môn học và ngôn ngữ giảng dạy trên lớp.",
  },
  academic: {
    label: "Học thuật chuyên sâu (B2–C1 / CLIL)",
    badge: "Chuẩn CLIL / EMI",
    description:
      "Văn phong học thuật chuẩn mực cho giáo án song ngữ, báo cáo chuyên đề hoặc tiết dạy chuẩn quốc tế.",
  },
};

export const bilingualBlockTermSchema = z.object({
  termEn: z.string().min(1),
  termVi: z.string().min(1),
  ipa: z.string().optional().default(""),
});

export const bilingualBlockItemSchema = z.object({
  id: z.string().min(1),
  sectionKey: z.string().min(1),
  sectionTitleVi: z.string().min(1),
  sectionTitleEn: z.string().min(1),
  blockType: bilingualBlockTypeSchema.default("activity"),
  vietnamese: z.string().min(1),
  english: z.string().min(1),
  classroomCues: z.array(z.string()).default([]),
  keyTerms: z.array(bilingualBlockTermSchema).default([]),
  orderIndex: z.number().int().min(0).default(0),
});

export const bilingualGlossaryItemSchema = z.object({
  id: z.string().min(1),
  termEn: z.string().min(1),
  termVi: z.string().min(1),
  ipa: z.string().default(""),
  wordType: z.string().default("noun"),
  usageExample: z.string().default(""),
});

export const convertBilingualPlanRequestSchema = z.object({
  titleVi: z.string().trim().min(1).max(240),
  subjectId: z.string().default(""),
  subjectName: z.string().trim().min(1).max(120),
  gradeLevel: z.string().trim().max(80).default("THPT"),
  lessonId: z.string().optional(),
  lessonTitle: z.string().optional(),
  documentId: z.string().optional(),
  sourceFileName: z.string().trim().min(1).max(240),
  sourceFileType: z
    .enum(["PDF", "DOCX", "PPTX", "TXT", "JPG", "PNG", "WEBP", "TEXT"])
    .default("DOCX"),
  sourceText: z.string().trim().min(20, "Nội dung giáo án cần tối thiểu 20 ký tự để chuyển đổi song ngữ.").max(80_000),
  layoutMode: bilingualLayoutModeSchema.default("two_column"),
  englishLevel: bilingualEnglishLevelSchema.default("natural"),
  includeGlossary: z.boolean().default(true),
  includeClassroomCues: z.boolean().default(true),
  customInstruction: z.string().max(500).optional(),
});

export type ConvertBilingualPlanRequest = z.infer<
  typeof convertBilingualPlanRequestSchema
>;

export const regenerateBlockRequestSchema = z.object({
  subjectName: z.string().trim().min(1).max(120),
  gradeLevel: z.string().trim().max(80).default("THPT"),
  englishLevel: bilingualEnglishLevelSchema.default("natural"),
  includeClassroomCues: z.boolean().default(true),
  sectionTitleVi: z.string().min(1).max(240),
  vietnamese: z.string().min(5).max(8000),
  blockType: bilingualBlockTypeSchema.default("activity"),
  customInstruction: z.string().max(400).optional(),
});

export type RegenerateBlockRequest = z.infer<
  typeof regenerateBlockRequestSchema
>;

export const saveBilingualPlanSchema = z.object({
  id: z.string().min(1).max(160),
  titleVi: z.string().min(1).max(240),
  titleEn: z.string().default(""),
  subjectId: z.string().default(""),
  subjectName: z.string().default(""),
  gradeLevel: z.string().default("THPT"),
  lessonId: z.string().optional(),
  lessonTitle: z.string().optional(),
  documentId: z.string().optional(),
  sourceFileName: z.string().default(""),
  sourceFileType: z
    .enum(["PDF", "DOCX", "PPTX", "TXT", "JPG", "PNG", "WEBP", "TEXT"])
    .default("DOCX"),
  layoutMode: bilingualLayoutModeSchema.default("two_column"),
  englishLevel: bilingualEnglishLevelSchema.default("natural"),
  includeGlossary: z.boolean().default(true),
  includeClassroomCues: z.boolean().default(true),
  blocks: z.array(bilingualBlockItemSchema).min(1),
  glossary: z.array(bilingualGlossaryItemSchema).default([]),
  runtimeMode: z.enum(["ai", "demo"]).default("demo"),
  provider: z.string().default("demo"),
  model: z.string().default("demo-bilingual-converter"),
});

export const exportBilingualDocxRequestSchema = z.object({
  layoutMode: bilingualLayoutModeSchema,
  plan: saveBilingualPlanSchema.extend({
    createdAt: z.string().default(""),
    updatedAt: z.string().default(""),
  }),
});

export const aiBatchResponseSchema = z.object({
  titleEn: z.string().optional().default(""),
  blocks: z
    .array(
      z.object({
        sectionKey: z.string().min(1),
        sectionTitleEn: z.string().min(1),
        english: z.string().min(1),
        classroomCues: z.array(z.string()).optional().default([]),
        keyTerms: z
          .array(
            z.object({
              termEn: z.string().min(1),
              termVi: z.string().min(1),
              ipa: z.string().optional().default(""),
            })
          )
          .optional()
          .default([]),
      })
    )
    .min(1),
  glossary: z
    .array(
      z.object({
        termEn: z.string().min(1),
        termVi: z.string().min(1),
        ipa: z.string().optional().default(""),
        wordType: z.string().optional().default("noun"),
        usageExample: z.string().optional().default(""),
      })
    )
    .optional()
    .default([]),
});

export const aiSingleBlockResponseSchema = z.object({
  sectionTitleEn: z.string().min(1),
  english: z.string().min(1),
  classroomCues: z.array(z.string()).optional().default([]),
  keyTerms: z
    .array(
      z.object({
        termEn: z.string().min(1),
        termVi: z.string().min(1),
        ipa: z.string().optional().default(""),
      })
    )
    .optional()
    .default([]),
});

export const BILINGUAL_BATCH_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["blocks"],
  properties: {
    titleEn: { type: "string" },
    blocks: {
      type: "array",
      items: {
        type: "object",
        required: ["sectionKey", "sectionTitleEn", "english"],
        properties: {
          sectionKey: { type: "string" },
          sectionTitleEn: { type: "string" },
          english: { type: "string" },
          classroomCues: { type: "array", items: { type: "string" } },
          keyTerms: {
            type: "array",
            items: {
              type: "object",
              required: ["termEn", "termVi"],
              properties: {
                termEn: { type: "string" },
                termVi: { type: "string" },
                ipa: { type: "string" },
              },
            },
          },
        },
      },
    },
    glossary: {
      type: "array",
      items: {
        type: "object",
        required: ["termEn", "termVi", "ipa", "wordType", "usageExample"],
        properties: {
          termEn: { type: "string" },
          termVi: { type: "string" },
          ipa: { type: "string" },
          wordType: { type: "string" },
          usageExample: { type: "string" },
        },
      },
    },
  },
};

export const BILINGUAL_SINGLE_BLOCK_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  required: ["sectionTitleEn", "english"],
  properties: {
    sectionTitleEn: { type: "string" },
    english: { type: "string" },
    classroomCues: { type: "array", items: { type: "string" } },
    keyTerms: {
      type: "array",
      items: {
        type: "object",
        required: ["termEn", "termVi"],
        properties: {
          termEn: { type: "string" },
          termVi: { type: "string" },
          ipa: { type: "string" },
        },
      },
    },
  },
};
