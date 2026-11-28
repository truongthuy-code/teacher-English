import type { AiSuggestion, DashboardStats, TeacherProfile } from "@/types";

export const DEMO_TEACHER: TeacherProfile = {
  id: "teacher-demo-01",
  fullName: "Nguyễn Minh Anh",
  displayName: "Cô Minh Anh",
  email: "minhanh.teacher@edu.vn",
  roleTitle: "Giáo viên Tin học & Toán",
  schoolName: "THPT Nguyễn Huệ",
  primarySubjectId: "sub-informatics",
  activeSubjectIds: ["sub-informatics", "sub-math", "sub-physics"],
  englishStartLevel: "beginner",
  dailyGoalMinutes: 15,
  dailyGoalSentences: 8,
  preferredSpeechRate: 0.9,
  avatarInitials: "MA",
  createdAt: "2026-10-12",
};

export const DEMO_DASHBOARD_STATS: DashboardStats = {
  totalLearnedSentences: 128,
  totalTargetSentences: 240,
  streakDays: 9,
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
    id: "sug-01",
    title: "Ôn 5 câu CORE về Thuật toán tìm kiếm",
    reason: "Dựa trên giáo án Tin học 10 bạn vừa tải lên gần đây.",
    subjectName: "Tin học",
    level: "CORE",
    estimatedMinutes: 6,
    targetHref: "/learning?lesson=lesson-informatics-01&level=CORE",
  },
  {
    id: "sug-02",
    title: "Luyện nói giải thích Hàm số bậc hai",
    reason: "Bạn đã hoàn thành phần đọc hiểu, hãy thử nói chậm 3 câu mẫu.",
    subjectName: "Toán",
    level: "EXPANSION_1",
    estimatedMinutes: 8,
    targetHref: "/speaking?prompt=speak-02",
  },
  {
    id: "sug-03",
    title: "Mẫu câu mở đầu tiết học bằng tiếng Anh",
    reason: "Dễ áp dụng ngay trên lớp chỉ với 3–5 câu ngắn.",
    subjectName: "English for Teaching",
    level: "CORE",
    estimatedMinutes: 5,
    targetHref: "/teaching",
  },
];
