import type { AiSuggestion, DashboardStats, TeacherProfile } from "@/types";

export const DEMO_TEACHER: TeacherProfile = {
  id: "teacher-demo-01",
  fullName: "Nguyễn Minh Anh",
  displayName: "Cô Minh Anh",
  email: "minhanh.teacher@edu.vn",
  roleTitle: "Giáo viên Tin học & Toán",
  educationLevel: "THPT",
  schoolName: "THPT Nguyễn Huệ",
  country: "Việt Nam",
  primarySubjectId: "sub-informatics",
  activeSubjectIds: ["sub-informatics", "sub-math", "sub-physics"],
  englishStartLevel: "beginner",
  learningGoals: [
    "basic-communication",
    "subject-vocabulary",
    "teach-in-english",
  ],
  dailyGoalMinutes: 15,
  dailyGoalSentences: 8,
  uiLanguage: "vi",
  preferredVoice: "en-US",
  preferredSpeechRate: 0.9,
  onboardingCompleted: true,
  avatarInitials: "MA",
  createdAt: "2026-10-12",
};

export const DEMO_DASHBOARD_STATS: DashboardStats = {
  totalLearnedSentences: 128,
  totalTargetSentences: 240,
  totalLearnedWords: 342,
  streakDays: 9,
  totalStudyMinutes: 760,
  weeklyMinutes: 115,
  weeklyGoalMinutes: 150,
  completedLessonsCount: 7,
  weeklyActivity: [
    { day: "T2", minutes: 18, sentences: 8 },
    { day: "T3", minutes: 15, sentences: 6 },
    { day: "T4", minutes: 22, sentences: 10 },
    { day: "T5", minutes: 12, sentences: 5 },
    { day: "T6", minutes: 20, sentences: 9 },
    { day: "T7", minutes: 14, sentences: 6 },
    { day: "CN", minutes: 14, sentences: 7 },
  ],
  levelMastery: [
    { level: "CORE", learned: 64, total: 80 },
    { level: "EXPANSION_1", learned: 38, total: 65 },
    { level: "EXPANSION_2", learned: 19, total: 55 },
    { level: "EXPANSION_3", learned: 7, total: 40 },
  ],
};

export const DEMO_AI_SUGGESTIONS: AiSuggestion[] = [
  {
    id: "sug-continue",
    category: "continue",
    categoryLabel: "Học tiếp bài dang dở",
    title: "Tiếp tục bài Vòng lặp trong Python (câu 5/8)",
    reason:
      "Bạn đã hoàn thành phần CORE, chỉ còn 3 câu mở rộng để chốt trọn bài giảng Tin học 10.",
    subjectName: "Tin học",
    level: "EXPANSION_1",
    estimatedMinutes: 8,
    targetHref:
      "/learning?lesson=lesson-informatics-01&level=EXPANSION_1&sentence=sent-inf-05",
  },
  {
    id: "sug-review",
    category: "review",
    categoryLabel: "Ôn lại câu chưa nhớ",
    title: "Ôn nhanh 5 câu chưa đánh dấu thuộc",
    reason:
      "Tập trung vào các câu giải thích điều kiện dừng vòng lặp và đồ thị Parabol.",
    subjectName: "Tin học & Toán",
    level: "EXPANSION_1",
    estimatedMinutes: 6,
    targetHref: "/learning?lesson=lesson-informatics-01&filter=unlearned",
  },
  {
    id: "sug-upcoming",
    category: "upcoming",
    categoryLabel: "Học bài sắp giảng",
    title: "Chuẩn bị bài Hàm số bậc hai và Đồ thị Parabol",
    reason:
      "Gợi ý làm quen trước 4 mẫu câu chỉ bảng và mô tả đỉnh parabol cho tiết Toán sắp tới.",
    subjectName: "Toán",
    level: "CORE",
    estimatedMinutes: 10,
    targetHref: "/learning?lesson=lesson-math-01&level=CORE",
  },
  {
    id: "sug-15m",
    category: "quick-15m",
    categoryLabel: "Gợi ý học 15 phút",
    title: "Phiên 15 phút: Nghe chậm & Luyện nói đứng lớp",
    reason:
      "Kết hợp 10 phút đọc câu mẫu và 5 phút thực hành nói mở đầu tiết học không áp lực.",
    subjectName: "Luyện nói với AI",
    level: "CORE",
    estimatedMinutes: 15,
    targetHref: "/speaking?prompt=speak-01",
  },
];
