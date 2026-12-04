export type LearningLevel =
  | "CORE"
  | "EXPANSION_1"
  | "EXPANSION_2"
  | "EXPANSION_3";

export interface LearningLevelMeta {
  id: LearningLevel;
  label: string;
  shortLabel: string;
  vietnameseTitle: string;
  description: string;
  targetAudience: string;
  badgeVariant: "core" | "expansion1" | "expansion2" | "expansion3";
}

export interface TeacherProfile {
  id: string;
  fullName: string;
  displayName: string;
  email: string;
  roleTitle: string;
  schoolName: string;
  primarySubjectId: string;
  activeSubjectIds: string[];
  englishStartLevel: "beginner" | "elementary" | "intermediate";
  dailyGoalMinutes: number;
  dailyGoalSentences: number;
  preferredSpeechRate: number;
  avatarInitials: string;
  createdAt: string;
}

export interface SubjectItem {
  id: string;
  slug: string;
  name: string;
  englishName: string;
  category:
    | "khoa-hoc-tu-nhien"
    | "khoa-hoc-xa-hoi"
    | "cong-nghe"
    | "ngon-ngu"
    | "khac";
  description: string;
  documentCount: number;
  lessonCount: number;
  learnedSentences: number;
  totalSentences: number;
  currentLevel: LearningLevel;
  isSelected: boolean;
  sampleTopics: string[];
}

export type DocumentFileType = "PDF" | "DOCX" | "PPTX" | "TXT";
export type DocumentStatus = "ready" | "processing" | "draft";

export interface DocumentItem {
  id: string;
  title: string;
  fileName: string;
  fileType: DocumentFileType;
  fileSizeLabel: string;
  subjectId: string;
  subjectName: string;
  gradeLevel: string;
  uploadedAt: string;
  status: DocumentStatus;
  extractedSentences: number;
  generatedLevels: LearningLevel[];
  summary: string;
}

export interface VocabularyNote {
  word: string;
  phonetic: string;
  meaning: string;
  partOfSpeech: string;
}

export interface SentenceItem {
  id: string;
  lessonId: string;
  subjectId: string;
  level: LearningLevel;
  english: string;
  vietnamese: string;
  phoneticHint: string;
  teachingContext: string;
  grammarTip: string;
  keyVocabulary: VocabularyNote[];
  isLearned: boolean;
  isBookmarked: boolean;
}

export interface LessonItem {
  id: string;
  title: string;
  englishTitle: string;
  subjectId: string;
  subjectName: string;
  documentId: string;
  documentTitle: string;
  estimatedMinutes: number;
  completedSentences: number;
  totalSentences: number;
  recommendedLevel: LearningLevel;
  lastStudiedAt: string;
  lastSentenceId?: string;
  summary: string;
}

export interface LearningResumeState {
  lessonId: string;
  level: LearningLevel;
  sentenceId: string;
  sentenceIndex: number;
}

export interface SpeakingPrompt {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  level: LearningLevel;
  scenario: string;
  teacherCueVietnamese: string;
  sampleAnswerEnglish: string;
  phoneticGuide: string;
  keyTips: string[];
  estimatedSeconds: number;
}

export interface TeachingPhrase {
  id: string;
  phase: "warm-up" | "instruction" | "explanation" | "qa" | "wrap-up";
  phaseLabel: string;
  english: string;
  vietnamese: string;
  phoneticHint: string;
  level: LearningLevel;
  usageNote: string;
}

export interface QuizQuestion {
  id: string;
  subjectId: string;
  subjectName: string;
  level: LearningLevel;
  type: "meaning" | "classroom-use" | "fill-blank";
  promptVietnamese: string;
  promptEnglish?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DashboardStats {
  totalLearnedSentences: number;
  totalTargetSentences: number;
  totalLearnedWords: number;
  streakDays: number;
  totalStudyMinutes: number;
  weeklyMinutes: number;
  weeklyGoalMinutes: number;
  completedLessonsCount: number;
  weeklyActivity: {
    day: string;
    minutes: number;
    sentences: number;
  }[];
  levelMastery: {
    level: LearningLevel;
    learned: number;
    total: number;
  }[];
}

export type AiSuggestionCategory =
  | "continue"
  | "review"
  | "upcoming"
  | "quick-15m";

export interface AiSuggestion {
  id: string;
  category: AiSuggestionCategory;
  categoryLabel: string;
  title: string;
  reason: string;
  subjectName: string;
  level: LearningLevel;
  estimatedMinutes: number;
  targetHref: string;
}
