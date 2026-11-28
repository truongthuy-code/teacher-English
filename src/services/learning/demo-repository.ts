import { DEMO_DOCUMENTS } from "@/data/documents";
import { DEMO_LESSONS, DEMO_SENTENCES } from "@/data/lessons";
import { DEMO_QUIZ_QUESTIONS } from "@/data/quizzes";
import { DEMO_SPEAKING_PROMPTS } from "@/data/speaking";
import { DEMO_SUBJECTS } from "@/data/subjects";
import {
  DEMO_AI_SUGGESTIONS,
  DEMO_DASHBOARD_STATS,
  DEMO_TEACHER,
} from "@/data/teacher";
import { DEMO_TEACHING_PHRASES } from "@/data/teaching-phrases";
import type {
  AiSuggestion,
  DashboardStats,
  DocumentItem,
  LessonItem,
  QuizQuestion,
  SentenceItem,
  SpeakingPrompt,
  SubjectItem,
  TeacherProfile,
  TeachingPhrase,
} from "@/types";

/**
 * Data access layer for Stage 1 (backed by structured demo data).
 * Keeping reads behind repository functions makes swapping to Supabase in Stage 2+ straightforward.
 */
export const learningRepository = {
  getTeacherProfile(): TeacherProfile {
    return DEMO_TEACHER;
  },
  getDashboardStats(): DashboardStats {
    return DEMO_DASHBOARD_STATS;
  },
  getAiSuggestions(): AiSuggestion[] {
    return DEMO_AI_SUGGESTIONS;
  },
  getSubjects(): SubjectItem[] {
    return DEMO_SUBJECTS;
  },
  getDocuments(): DocumentItem[] {
    return DEMO_DOCUMENTS;
  },
  getLessons(): LessonItem[] {
    return DEMO_LESSONS;
  },
  getSentences(): SentenceItem[] {
    return DEMO_SENTENCES;
  },
  getSpeakingPrompts(): SpeakingPrompt[] {
    return DEMO_SPEAKING_PROMPTS;
  },
  getTeachingPhrases(): TeachingPhrase[] {
    return DEMO_TEACHING_PHRASES;
  },
  getQuizQuestions(): QuizQuestion[] {
    return DEMO_QUIZ_QUESTIONS;
  },
};
