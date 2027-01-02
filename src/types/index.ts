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

export type EducationLevel =
  | "Mầm non"
  | "Tiểu học"
  | "THCS"
  | "THPT"
  | "Đại học / Cao đẳng"
  | "Trung tâm / Khác";

export type EnglishProficiencyLevel =
  | "beginner"
  | "A1"
  | "A2"
  | "B1"
  | "B2"
  | "C1"
  | "unknown";

export type LearningGoalId =
  | "basic-communication"
  | "work-communication"
  | "subject-vocabulary"
  | "teach-in-english"
  | "presentation"
  | "read-materials"
  | "international-communication";

export type DailyStudyMinutesOption = 5 | 10 | 15 | 20 | 30;
export type UiLanguage = "vi" | "bilingual" | "en";
export type PreferredVoice = "en-US" | "en-GB" | "en-AU";
export type AuthMode = "supabase" | "demo";
export type UserRole = "teacher" | "admin" | "super_admin";
export type AccountStatus = "active" | "suspended" | "disabled";

export interface TeacherProfile {
  id: string;
  fullName: string;
  displayName: string;
  email: string;
  role?: UserRole;
  accountStatus?: AccountStatus;
  isProtectedRoot?: boolean;
  roleTitle: string;
  educationLevel: EducationLevel;
  schoolName: string;
  country: string;
  primarySubjectId: string;
  activeSubjectIds: string[];
  englishStartLevel: EnglishProficiencyLevel;
  learningGoals: LearningGoalId[];
  dailyGoalMinutes: DailyStudyMinutesOption;
  dailyGoalSentences: number;
  uiLanguage: UiLanguage;
  preferredVoice: PreferredVoice;
  preferredSpeechRate: number;
  onboardingCompleted: boolean;
  avatarInitials: string;
  createdAt: string;
}

export interface SupabaseProfileRow {
  id: string;
  email: string;
  display_name: string;
  full_name: string;
  education_level: EducationLevel;
  school_name: string;
  country: string;
  subjects: string[];
  english_level: EnglishProficiencyLevel;
  learning_goals: LearningGoalId[];
  daily_study_minutes: DailyStudyMinutesOption;
  ui_language: UiLanguage;
  preferred_voice: PreferredVoice;
  preferred_speech_rate: number;
  onboarding_completed: boolean;
  role?: UserRole;
  account_status?: AccountStatus;
  is_protected_root?: boolean;
  suspended_at?: string | null;
  suspended_reason?: string;
  suspended_by?: string | null;
  admin_notes?: string;
  last_active_at?: string | null;
  created_at: string;
  updated_at: string;
}

export type SubjectIconKey =
  | "laptop"
  | "calculator"
  | "atom"
  | "flask"
  | "dna"
  | "book"
  | "landmark"
  | "globe"
  | "languages"
  | "wrench"
  | "scale"
  | "sparkles";

export interface SubjectItem {
  id: string;
  slug: string;
  name: string;
  englishName: string;
  iconKey: SubjectIconKey;
  category:
    | "khoa-hoc-tu-nhien"
    | "khoa-hoc-xa-hoi"
    | "cong-nghe"
    | "ngon-ngu"
    | "khac";
  educationLevel: EducationLevel;
  description: string;
  courseCount: number;
  documentCount: number;
  lessonCount: number;
  learnedSentences: number;
  totalSentences: number;
  currentLevel: LearningLevel;
  isSelected: boolean;
  sampleTopics: string[];
  createdAt: string;
}

export interface CourseItem {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  gradeLevel: string;
  orderIndex: number;
  isActive: boolean;
  createdAt: string;
}

export interface TopicItem {
  id: string;
  courseId: string;
  subjectId: string;
  title: string;
  description: string;
  orderIndex: number;
  createdAt: string;
}

export type LessonStatus = "not_started" | "in_progress" | "completed";

export type DocumentFileType =
  | "PDF"
  | "DOCX"
  | "PPTX"
  | "TXT"
  | "JPG"
  | "PNG"
  | "WEBP";

export type DocumentProcessingStatus =
  | "uploaded"
  | "processing"
  | "completed"
  | "failed";

/** @deprecated Kept for Stage 1–4 compatibility; prefer DocumentProcessingStatus */
export type DocumentStatus = "ready" | "processing" | "draft";

export interface DocumentAiClassificationSuggestion {
  suggestedSubjectId?: string;
  suggestedSubjectName?: string;
  suggestedTopicTitle?: string;
  suggestedLessonTitle?: string;
  detectedKeywords: string[];
  confidenceNote: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  fileName: string;
  fileType: DocumentFileType;
  fileSizeBytes: number;
  fileSizeLabel: string;
  subjectId: string;
  subjectName: string;
  courseId?: string;
  courseTitle?: string;
  topicId?: string;
  topicTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  gradeLevel: string;
  storagePath?: string;
  previewUrl?: string;
  extractedText: string;
  pageCount?: number;
  uploadedAt: string;
  status: DocumentStatus;
  processingStatus: DocumentProcessingStatus;
  errorMessage?: string;
  aiSuggestion?: DocumentAiClassificationSuggestion;
  extractedSentences: number;
  generatedLevels: LearningLevel[];
  summary: string;
}

export interface VocabularyNote {
  word: string;
  phonetic: string;
  meaning: string;
  partOfSpeech: string;
  example?: string;
}

export type SentenceLearningStatus =
  | "new"
  | "learning"
  | "known"
  | "review_due";

export type LearningMode =
  | "study"
  | "listening"
  | "speaking"
  | "vi-to-en"
  | "review";

export interface SentenceProgressRecord {
  sentenceId: string;
  lessonId: string;
  status: SentenceLearningStatus;
  studyCount: number;
  correctCount: number;
  studyTimeSeconds: number;
  lastStudiedAt: string | null;
  personalNote: string;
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
  sentencePattern?: string;
  usageContext?: string;
  teacherNote?: string;
  example?: string;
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
  courseId: string;
  topicId: string;
  documentId: string;
  documentTitle: string;
  relatedDocumentIds: string[];
  description: string;
  objectives: string[];
  content: string;
  keywords: string[];
  status: LessonStatus;
  orderIndex: number;
  estimatedMinutes: number;
  completedSentences: number;
  totalSentences: number;
  recommendedLevel: LearningLevel;
  lastStudiedAt: string;
  lastSentenceId?: string;
  summary: string;
  createdAt: string;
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
  lessonTitle?: string;
  sourceFileName?: string;
  level: LearningLevel;
  scenario: string;
  teacherCueVietnamese: string;
  sampleAnswerEnglish: string;
  phoneticGuide: string;
  keyTips: string[];
  estimatedSeconds: number;
  contributorName?: string;
  createdBy?: string | null;
  isSystemSeed?: boolean;
  isOwnedByCurrentUser?: boolean;
  runtimeMode?: "ai" | "demo" | "seed";
  createdAt?: string;
}

// === Stage 9: AI Speaking & AI Teaching Practice ===

export type SpeakingModeId =
  | "live-scenario"
  | "practice-sentences"
  | "everyday-conversation"
  | "classroom-english"
  | "subject-conversation"
  | "teaching-practice"
  | "free-conversation";

export type SpeakingDifficulty = "beginner" | "A1" | "A2" | "B1" | "B2" | "C1";

export type TeachingScenarioType =
  | "introduce-lesson"
  | "explain-concept"
  | "classroom-qa"
  | "guide-practice"
  | "summarize-lesson";

export interface SpeakingFeedbackSection {
  score: number; // 0-100
  summary: string;
  issues: string[];
  tips: string[];
}

export interface PronunciationAssessment {
  isEstimatedFromSttOnly: boolean;
  disclaimer: string;
  pronunciation: { score: number | null; note: string };
  fluency: { score: number | null; wordsPerMinute: number | null; note: string };
  intelligibility: { score: number | null; note: string };
  stress: { note: string; keyWords: string[] };
  pauses: { note: string };
}

export interface SpeakingAiFeedback {
  grammar: SpeakingFeedbackSection;
  vocabulary: SpeakingFeedbackSection;
  naturalness: SpeakingFeedbackSection;
  clarity: SpeakingFeedbackSection;
  subjectAccuracy: SpeakingFeedbackSection;
  suggestedAnswers: {
    simple: string;
    natural: string;
    professional: string;
  };
  pronunciation: PronunciationAssessment;
  encouragementVi: string;
  vietnameseExplanation: string;
}

export interface SpeakingMessageItem {
  id: string;
  role: "ai" | "user";
  speakerLabel: string; // e.g., "AI Student", "AI Coach", "Giáo viên"
  text: string;
  vietnameseHelper?: string;
  suggestedSpeed?: number;
  createdAt: string;
  inputMethod?: "voice" | "text";
  durationSeconds?: number;
  feedback?: SpeakingAiFeedback;
}

export interface SpeakingSessionRecord {
  id: string;
  mode: SpeakingModeId;
  title: string;
  topic: string;
  difficulty: SpeakingDifficulty;
  subjectId?: string;
  subjectName?: string;
  lessonId?: string;
  lessonTitle?: string;
  teachingTask?: string;
  runtimeMode: "ai" | "demo";
  createdAt: string;
  updatedAt: string;
  messages: SpeakingMessageItem[];
}

// === Stage 10: AI English Teaching Script Generator ===

export type TeachingScriptLevel =
  | "LEVEL_1"
  | "LEVEL_2"
  | "LEVEL_3"
  | "LEVEL_4";

export type TeachingScriptSectionId =
  | "opening"
  | "warm_up"
  | "review"
  | "introduction"
  | "explanation"
  | "instructions"
  | "questions"
  | "classroom_interaction"
  | "transition"
  | "assessment"
  | "summary"
  | "homework";

export interface TeachingScriptLine {
  id: string;
  section: TeachingScriptSectionId;
  slideNumber?: number;
  slideTitle?: string;
  english: string;
  vietnamese: string;
  ipa: string;
  teachingContext: string;
  alternativeExpressions: string[];
  vocabulary: VocabularyNote[];
  level: TeachingScriptLevel;
}

export interface TeachingSlideBlock {
  slideNumber: number;
  slideTitle: string;
  sourceSlideSummary: string;
  sections: TeachingScriptSectionId[];
}

export interface TeachingScriptRecord {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  lessonId: string;
  lessonTitle: string;
  documentId?: string;
  documentTitle?: string;
  documentFileType?: DocumentFileType;
  teacherEnglishLevel: SpeakingDifficulty;
  scriptLevel: TeachingScriptLevel;
  hasSlideMode: boolean;
  slides: TeachingSlideBlock[];
  lines: TeachingScriptLine[];
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingCoachMetric {
  score: number;
  summary: string;
  note: string;
}

export interface TeachingCoachFeedback {
  content: TeachingCoachMetric;
  language: TeachingCoachMetric;
  pronunciation: {
    score: number | null;
    summary: string;
    note: string;
    disclaimer: string;
    keyStressWords: string[];
  };
  pacing: {
    score: number | null;
    wordsPerMinute: number | null;
    summary: string;
    note: string;
  };
  clarity: TeachingCoachMetric;
  improvements: string[];
  polishedSuggestion: string;
  encouragementVi: string;
}

// === Stage 11: Learning Analytics & Personalized Learning ===

export type DailyPlanDuration = 5 | 10 | 15 | 20;

export interface DailyPlanStep {
  id: string;
  title: string;
  minutes: number;
  description: string;
  href: string;
  ctaLabel: string;
  category: "review" | "new-sentences" | "listening-speaking" | "conversation";
}

export interface AdaptiveRuleSignal {
  id:
    | "reduce-difficulty"
    | "increase-difficulty"
    | "split-lesson"
    | "suggest-speaking"
    | "prioritize-upcoming";
  triggered: boolean;
  title: string;
  reason: string;
  actionLabel: string;
  targetHref: string;
  tone: "blue" | "emerald" | "amber";
}

export interface PersonalizedRecommendationItem {
  id: string;
  category:
    | "review-sentences"
    | "next-lesson"
    | "recommended-level"
    | "speaking-sentence"
    | "upcoming-priority"
    | "recommended-time";
  label: string;
  title: string;
  detail: string;
  targetHref: string;
  ctaLabel: string;
}

export interface InAppNotificationItem {
  id: string;
  type: "study-time" | "due-review" | "new-lesson" | "weekly-goal";
  title: string;
  message: string;
  targetHref: string;
  actionLabel: string;
  priority: "normal" | "highlight";
}

export interface RealLearningAnalytics {
  // 9 Core KPIs derived strictly from real user records
  totalStudySeconds: number;
  weeklyStudyMinutes: number;
  weeklyGoalMinutes: number;
  streakDays: number;
  learnedSentences: number;
  totalSentences: number;
  learnedVocabulary: number;
  totalVocabulary: number;
  completedLessons: number;
  totalLessons: number;
  retentionRatePercent: number;
  averageQuizScore: number | null;
  quizAttemptsCount: number;
  communicationScore: number | null;
  speakingTurnsCount: number;
  teachingScriptsCount: number;
  teachingPracticeSessionsCount: number;
  teachingReadinessPercent: number;

  // 6 Chart Datasets
  weeklyStudySeries: { dayLabel: string; dateKey: string; minutes: number }[];
  dailySentencesSeries: { dayLabel: string; dateKey: string; count: number }[];
  retentionDistribution: {
    mastered: number;
    review: number;
    learning: number;
    fresh: number;
  };
  subjectProgressSeries: {
    subjectId: string;
    subjectName: string;
    slug: string;
    learned: number;
    total: number;
    percent: number;
    lessonsCount: number;
  }[];
  levelProgressSeries: {
    level: LearningLevel;
    learned: number;
    total: number;
    percent: number;
  }[];
  quizResultsSeries: {
    attemptId: string;
    label: string;
    scorePercent: number;
    correctCount: number;
    totalQuestions: number;
    completedAt: string;
  }[];

  // AI Learning Profile (6 Insights)
  learningProfile: {
    frequentlyForgottenSentences: {
      sentenceId: string;
      lessonId: string;
      english: string;
      vietnamese: string;
      lapses: number;
    }[];
    difficultVocabulary: {
      vocabKey: string;
      word: string;
      meaning: string;
      wrongCount: number;
    }[];
    commonGrammarIssues: string[];
    trickyPronunciationSentences: {
      sentenceId: string;
      lessonId: string;
      english: string;
      reason: string;
    }[];
    unmasteredTopics: {
      lessonId: string;
      title: string;
      subjectName: string;
      percent: number;
    }[];
    confidenceScore: number;
    confidenceLabel: string;
    confidenceMessageVi: string;
  };

  // Adaptive Learning & Personalized Recommendations
  recommendedLevel: LearningLevel;
  recommendedDailyMinutes: DailyPlanDuration;
  adaptiveSignals: AdaptiveRuleSignal[];
  recommendations: PersonalizedRecommendationItem[];
  notifications: InAppNotificationItem[];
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

// === Stage 8: Flashcards, Dynamic Quizzes & Spaced Repetition ===

export type FlashcardMode =
  | "en-to-vi"
  | "vi-to-en"
  | "vocabulary"
  | "sentence"
  | "listening";

export type SrsStatus = "new" | "learning" | "review" | "mastered";

export type SrsRating = "forgot" | "hard" | "remembered";

export interface ReviewScheduleRecord {
  id: string;
  itemType: "sentence" | "vocabulary";
  itemId: string;
  lessonId: string;
  subjectId: string;
  label: string;
  meaning: string;
  phonetic?: string;
  status: SrsStatus;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  difficultyRating: "normal" | "hard";
  nextReviewAt: string;
  lastReviewedAt: string | null;
  lastOutcome: SrsRating | null;
}

export interface VocabularyProgressRecord {
  vocabKey: string;
  word: string;
  phonetic: string;
  meaning: string;
  partOfSpeech: string;
  lessonId: string;
  subjectId: string;
  sentenceId: string;
  status: SrsStatus;
  reviewCount: number;
  correctCount: number;
  wrongCount: number;
  nextReviewAt: string;
  lastReviewedAt: string | null;
}

export type DynamicQuizQuestionType =
  | "multiple_choice"
  | "fill_blank"
  | "sentence_ordering"
  | "translation"
  | "listening"
  | "vocabulary_matching";

export interface QuizConfig {
  subjectId: string; // "all" or subjectId
  lessonId: string; // "all" or lessonId
  level: LearningLevel | "all";
  questionCount: number;
  questionTypes: DynamicQuizQuestionType[];
}

export interface VocabularyMatchPair {
  id: string;
  word: string;
  meaning: string;
  phonetic: string;
}

export interface GeneratedQuizQuestion {
  id: string;
  type: DynamicQuizQuestionType;
  subjectId: string;
  subjectName: string;
  lessonId: string;
  lessonTitle: string;
  level: LearningLevel;
  sourceSentenceId: string;
  promptVietnamese: string;
  promptEnglish?: string;
  audioText?: string;
  options?: string[];
  correctAnswer: string;
  blankSentence?: string;
  blankHint?: string;
  wordBank?: string[];
  shuffledTokens?: string[];
  matchingPairs?: VocabularyMatchPair[];
  explanation: string;
  grammarTip?: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  questionType: DynamicQuizQuestionType;
  sourceSentenceId: string;
  lessonId: string;
  promptVietnamese: string;
  promptEnglish?: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  scorePercent: number;
  explanation: string;
}

export interface QuizAttemptRecord {
  id: string;
  subjectId: string;
  subjectName: string;
  lessonId: string;
  lessonTitle: string;
  level: LearningLevel | "all";
  questionTypes: DynamicQuizQuestionType[];
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  scorePercent: number;
  durationSeconds: number;
  completedAt: string;
  answers: QuizAnswerRecord[];
  recommendations: string[];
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

// =============================================================================
// Super Admin Subsystem Types (Step 1)
// =============================================================================

export type AdminAuditTargetType = "user" | "document" | "ai" | "system" | "auth";

export interface AdminAuditLogRecord {
  id: string;
  actorId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: AdminAuditTargetType;
  targetId: string | null;
  targetLabel: string;
  reason: string;
  metadata: Record<string, unknown>;
  ipAddress: string;
  createdAt: string;
}

export interface SystemSettingsMap {
  registration_enabled: boolean;
  maintenance_mode: boolean;
  max_upload_mb: number;
  ai_generate_rate_limit_10m: number;
  ai_speaking_rate_limit_10m: number;
  announcement_banner: string | null;
}

export type AiUsageFeature =
  | "lesson_generator"
  | "speaking"
  | "teaching_script"
  | "teaching_coach"
  | "bilingual_lesson_plan";

export type AiUsageStatus = "success" | "failed" | "rate_limited";

export interface AiUsageLogRecord {
  id: string;
  userId: string | null;
  feature: AiUsageFeature;
  provider: string;
  model: string;
  runtimeMode: "ai" | "demo";
  status: AiUsageStatus;
  latencyMs: number;
  inputChars: number;
  outputItemsCount: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  displayName: string;
  fullName: string;
  schoolName: string;
  educationLevel: string;
  englishLevel: string;
  role: UserRole;
  accountStatus: AccountStatus;
  isProtectedRoot: boolean;
  onboardingCompleted: boolean;
  emailVerified: boolean;
  suspendedAt: string | null;
  suspendedReason: string;
  adminNotes: string;
  lastActiveAt: string | null;
  lastSignInAt: string | null;
  createdAt: string;
  stats: {
    subjectsCount: number;
    lessonsCount: number;
    documentsCount: number;
    aiGenerationsCount: number;
    learnedSentencesCount: number;
  };
}

// =============================================================================
// Bilingual Lesson Plan Converter Types (Giáo án song ngữ)
// =============================================================================

export type BilingualLayoutMode = "two_column" | "interleaved";

export type BilingualEnglishLevel = "basic" | "natural" | "academic";

export type BilingualBlockType =
  | "heading"
  | "paragraph"
  | "bullet_list"
  | "activity"
  | "table"
  | "slide";

export interface BilingualBlockTerm {
  termEn: string;
  termVi: string;
  ipa?: string;
}

export interface BilingualBlockItem {
  id: string;
  sectionKey: string;
  sectionTitleVi: string;
  sectionTitleEn: string;
  blockType: BilingualBlockType;
  vietnamese: string;
  english: string;
  classroomCues: string[];
  keyTerms: BilingualBlockTerm[];
  orderIndex: number;
}

export interface BilingualGlossaryItem {
  id: string;
  termEn: string;
  termVi: string;
  ipa: string;
  wordType: string;
  usageExample: string;
}

export interface BilingualLessonPlanRecord {
  id: string;
  titleVi: string;
  titleEn: string;
  subjectId: string;
  subjectName: string;
  gradeLevel: string;
  lessonId?: string;
  lessonTitle?: string;
  documentId?: string;
  sourceFileName: string;
  sourceFileType: DocumentFileType | "TEXT";
  layoutMode: BilingualLayoutMode;
  englishLevel: BilingualEnglishLevel;
  includeGlossary: boolean;
  includeClassroomCues: boolean;
  blocks: BilingualBlockItem[];
  glossary: BilingualGlossaryItem[];
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  createdAt: string;
  updatedAt: string;
}
