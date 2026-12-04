import { z } from "zod";
import type { LearningLevel } from "@/types";

export const AI_GENERATOR_GOALS = [
  "Giao tiếp",
  "Dạy học",
  "Học thuật",
  "Thuật ngữ",
  "Thuyết trình",
] as const;

export type AiGeneratorGoal = (typeof AI_GENERATOR_GOALS)[number];

export const DEFAULT_LEVEL_COUNTS: Record<LearningLevel, number> = {
  CORE: 20,
  EXPANSION_1: 15,
  EXPANSION_2: 10,
  EXPANSION_3: 10,
};

export const aiVocabularySchema = z.object({
  word: z.string().min(1),
  ipa: z.string().default(""),
  vietnamese_meaning: z.string().min(1),
  word_type: z.string().default("noun"),
  example: z.string().default(""),
});

export type AiVocabularyItem = z.infer<typeof aiVocabularySchema>;

export const aiLearningItemSchema = z.object({
  id: z.string().min(1),
  english_sentence: z.string().min(3),
  vietnamese_translation: z.string().min(2),
  ipa: z.string().default(""),
  vocabulary: z.array(aiVocabularySchema).default([]),
  grammar_explanation: z.string().default(""),
  sentence_pattern: z.string().default(""),
  usage_context: z.string().default(""),
  teaching_context: z.string().default(""),
  level: z.enum(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]),
  difficulty: z.enum(["easy", "medium", "challenging"]).default("easy"),
  tags: z.array(z.string()).default([]),
  source_lesson: z.string().default(""),
  source_reference: z.string().default(""),
  example: z.string().default(""),
  teacher_note: z.string().default(""),
  confidence: z.number().min(0).max(1).default(0.9),
  source_relevance: z.number().min(0).max(1).default(0.9),
  is_favorite: z.boolean().default(false),
});

export type AiLearningItem = z.infer<typeof aiLearningItemSchema>;

export const documentAnalysisSchema = z.object({
  lesson_title: z.string().min(1),
  english_title: z.string().min(1),
  core_concepts: z.array(z.string()).min(1),
  key_terms: z
    .array(
      z.object({
        term: z.string(),
        vietnamese: z.string(),
      })
    )
    .default([]),
  classroom_situations: z.array(z.string()).default([]),
});

export type DocumentAnalysisOutput = z.infer<typeof documentAnalysisSchema>;

export const generatedItemsBatchSchema = z.object({
  items: z.array(aiLearningItemSchema),
});

export interface AiQualityReport {
  totalGenerated: number;
  duplicatesRemoved: number;
  averageConfidence: number;
  averageSourceRelevance: number;
  passedChecks: string[];
  warnings: string[];
}

export interface AiSentencePatternSummary {
  pattern: string;
  explanation: string;
  level: LearningLevel;
  example: string;
}

export interface AiGenerationResponsePayload {
  generationId: string;
  mode: "ai" | "demo";
  provider: string;
  model: string;
  analysis: DocumentAnalysisOutput;
  items: AiLearningItem[];
  sentencePatterns: AiSentencePatternSummary[];
  qualityReport: AiQualityReport;
  notice?: string;
}

// JSON Schema definitions for Structured Output APIs (Gemini Interactions / OpenAI)
export const DOCUMENT_ANALYSIS_JSON_SCHEMA = {
  type: "object",
  properties: {
    lesson_title: { type: "string" },
    english_title: { type: "string" },
    core_concepts: { type: "array", items: { type: "string" } },
    key_terms: {
      type: "array",
      items: {
        type: "object",
        properties: {
          term: { type: "string" },
          vietnamese: { type: "string" },
        },
        required: ["term", "vietnamese"],
      },
    },
    classroom_situations: { type: "array", items: { type: "string" } },
  },
  required: [
    "lesson_title",
    "english_title",
    "core_concepts",
    "key_terms",
    "classroom_situations",
  ],
};

export const LEARNING_ITEMS_JSON_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          english_sentence: { type: "string" },
          vietnamese_translation: { type: "string" },
          ipa: { type: "string" },
          vocabulary: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                ipa: { type: "string" },
                vietnamese_meaning: { type: "string" },
                word_type: { type: "string" },
                example: { type: "string" },
              },
              required: [
                "word",
                "ipa",
                "vietnamese_meaning",
                "word_type",
                "example",
              ],
            },
          },
          grammar_explanation: { type: "string" },
          sentence_pattern: { type: "string" },
          usage_context: { type: "string" },
          teaching_context: { type: "string" },
          level: {
            type: "string",
            enum: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
          },
          difficulty: {
            type: "string",
            enum: ["easy", "medium", "challenging"],
          },
          tags: { type: "array", items: { type: "string" } },
          source_lesson: { type: "string" },
          source_reference: { type: "string" },
          example: { type: "string" },
          teacher_note: { type: "string" },
          confidence: { type: "number" },
          source_relevance: { type: "number" },
        },
        required: [
          "id",
          "english_sentence",
          "vietnamese_translation",
          "ipa",
          "vocabulary",
          "grammar_explanation",
          "sentence_pattern",
          "usage_context",
          "teaching_context",
          "level",
          "difficulty",
          "tags",
          "source_lesson",
          "source_reference",
          "example",
          "teacher_note",
          "confidence",
          "source_relevance",
        ],
      },
    },
  },
  required: ["items"],
};
