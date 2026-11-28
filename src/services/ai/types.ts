import type { LearningLevel, SentenceItem } from "@/types";

/**
 * Server-side AI service contract.
 * Stage 1 defines strict interfaces so AI logic stays decoupled from UI components.
 * Server-side API routes will implement these interfaces in upcoming stages.
 */
export interface LessonAnalysisRequest {
  documentId: string;
  subjectName: string;
  rawText: string;
  targetLevels: LearningLevel[];
}

export interface LessonAnalysisResponse {
  lessonTitle: string;
  englishTitle: string;
  summary: string;
  sentences: Omit<SentenceItem, "id" | "lessonId" | "subjectId" | "isLearned" | "isBookmarked">[];
}

export interface AiAssistantReply {
  answerVietnamese: string;
  suggestedEnglish: string;
  phoneticHint: string;
  level: LearningLevel;
}
