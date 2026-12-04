import { DEMO_COURSES, DEMO_TOPICS } from "@/data/curriculum";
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
  CourseItem,
  DashboardStats,
  DocumentItem,
  LessonItem,
  QuizQuestion,
  SentenceItem,
  SpeakingPrompt,
  SubjectItem,
  TeacherProfile,
  TeachingPhrase,
  TopicItem,
} from "@/types";

/**
 * Separated local/mock data layer for Stage 1–4.
 * When Supabase credentials are configured, server API routes and Supabase queries take over cleanly.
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
  getCourses(): CourseItem[] {
    return DEMO_COURSES;
  },
  getTopics(): TopicItem[] {
    return DEMO_TOPICS;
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
