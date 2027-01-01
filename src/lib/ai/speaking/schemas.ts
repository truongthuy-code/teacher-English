import { z } from "zod";

export const speakingModeSchema = z.enum([
  "live-scenario",
  "practice-sentences",
  "everyday-conversation",
  "classroom-english",
  "subject-conversation",
  "teaching-practice",
  "free-conversation",
]);

export const speakingDifficultySchema = z.enum([
  "beginner",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
]);

export const speakingHistoryItemSchema = z.object({
  role: z.enum(["ai", "user"]),
  text: z.string().min(1).max(1500),
});

export const speakingRespondRequestSchema = z.object({
  mode: speakingModeSchema,
  difficulty: speakingDifficultySchema.default("beginner"),
  topic: z.string().max(240).default("Classroom English"),
  subjectName: z.string().max(120).optional(),
  lessonTitle: z.string().max(240).optional(),
  lessonKeywords: z.array(z.string().max(80)).max(20).default([]),
  teachingTask: z.string().max(600).optional(),
  targetSentence: z.string().max(500).optional(),
  bilingualPlanTitle: z.string().max(240).optional(),
  bilingualSectionTitle: z.string().max(240).optional(),
  bilingualReferenceVi: z.string().max(3200).optional(),
  bilingualReferenceEn: z.string().max(3200).optional(),
  bilingualClassroomCues: z.array(z.string().max(300)).max(6).optional(),
  scenarioRole: z.string().max(160).optional(),
  scenarioContext: z.string().max(600).optional(),
  uploadedContentTitle: z.string().max(240).optional(),
  uploadedContentText: z
    .string()
    .max(150_000)
    .optional()
    .transform((s) => (s ? s.slice(0, 6_000) : undefined)),
  sessionDurationMinutes: z.number().int().min(1).max(30).optional(),
  remainingSeconds: z.number().int().min(0).max(1800).optional(),
  spokenLanguage: z.enum(["en", "vi", "auto"]).default("auto"),
  userMessage: z.string().min(1).max(1500),
  inputMethod: z.enum(["voice", "text"]).default("text"),
  durationSeconds: z.number().min(0).max(600).default(0),
  history: z.array(speakingHistoryItemSchema).max(16).default([]),
});

export type SpeakingRespondRequest = z.infer<
  typeof speakingRespondRequestSchema
>;

export const feedbackSectionSchema = z.object({
  score: z.number().min(0).max(100),
  summary: z.string().min(1),
  issues: z.array(z.string()).default([]),
  tips: z.array(z.string()).default([]),
});

export const speakingAiModelOutputSchema = z.object({
  aiReply: z.string().min(1),
  speakerLabel: z.string().min(1).default("AI Coach"),
  vietnameseHelper: z.string().min(1),
  suggestedSpeed: z.number().min(0.6).max(1.2).default(0.85),
  isVietnameseHelpTurn: z.boolean().optional().default(false),
  repeatTargetEnglish: z.string().optional().default(""),
  feedback: z.object({
    grammar: feedbackSectionSchema,
    vocabulary: feedbackSectionSchema,
    naturalness: feedbackSectionSchema,
    clarity: feedbackSectionSchema,
    subjectAccuracy: feedbackSectionSchema,
    suggestedAnswers: z.object({
      simple: z.string().min(1),
      natural: z.string().min(1),
      professional: z.string().min(1),
    }),
    encouragementVi: z.string().min(1),
    vietnameseExplanation: z.string().min(1),
  }),
});

export type SpeakingAiModelOutput = z.infer<typeof speakingAiModelOutputSchema>;

export const SPEAKING_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "aiReply",
    "speakerLabel",
    "vietnameseHelper",
    "suggestedSpeed",
    "isVietnameseHelpTurn",
    "repeatTargetEnglish",
    "feedback",
  ],
  properties: {
    aiReply: { type: "string" },
    speakerLabel: { type: "string" },
    vietnameseHelper: { type: "string" },
    suggestedSpeed: { type: "number" },
    isVietnameseHelpTurn: { type: "boolean" },
    repeatTargetEnglish: { type: "string" },
    feedback: {
      type: "object",
      additionalProperties: false,
      required: [
        "grammar",
        "vocabulary",
        "naturalness",
        "clarity",
        "subjectAccuracy",
        "suggestedAnswers",
        "encouragementVi",
        "vietnameseExplanation",
      ],
      properties: {
        grammar: {
          type: "object",
          required: ["score", "summary", "issues", "tips"],
          properties: {
            score: { type: "number" },
            summary: { type: "string" },
            issues: { type: "array", items: { type: "string" } },
            tips: { type: "array", items: { type: "string" } },
          },
        },
        vocabulary: {
          type: "object",
          required: ["score", "summary", "issues", "tips"],
          properties: {
            score: { type: "number" },
            summary: { type: "string" },
            issues: { type: "array", items: { type: "string" } },
            tips: { type: "array", items: { type: "string" } },
          },
        },
        naturalness: {
          type: "object",
          required: ["score", "summary", "issues", "tips"],
          properties: {
            score: { type: "number" },
            summary: { type: "string" },
            issues: { type: "array", items: { type: "string" } },
            tips: { type: "array", items: { type: "string" } },
          },
        },
        clarity: {
          type: "object",
          required: ["score", "summary", "issues", "tips"],
          properties: {
            score: { type: "number" },
            summary: { type: "string" },
            issues: { type: "array", items: { type: "string" } },
            tips: { type: "array", items: { type: "string" } },
          },
        },
        subjectAccuracy: {
          type: "object",
          required: ["score", "summary", "issues", "tips"],
          properties: {
            score: { type: "number" },
            summary: { type: "string" },
            issues: { type: "array", items: { type: "string" } },
            tips: { type: "array", items: { type: "string" } },
          },
        },
        suggestedAnswers: {
          type: "object",
          required: ["simple", "natural", "professional"],
          properties: {
            simple: { type: "string" },
            natural: { type: "string" },
            professional: { type: "string" },
          },
        },
        encouragementVi: { type: "string" },
        vietnameseExplanation: { type: "string" },
      },
    },
  },
};
