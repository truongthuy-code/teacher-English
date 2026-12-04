import type {
  DailyStudyMinutesOption,
  EducationLevel,
  EnglishProficiencyLevel,
  LearningGoalId,
  PreferredVoice,
  UiLanguage,
} from "@/types";

export const EDUCATION_LEVEL_OPTIONS: { value: EducationLevel; label: string }[] = [
  { value: "Mầm non", label: "Mầm non" },
  { value: "Tiểu học", label: "Tiểu học" },
  { value: "THCS", label: "Trung học cơ sở (THCS)" },
  { value: "THPT", label: "Trung học phổ thông (THPT)" },
  { value: "Đại học / Cao đẳng", label: "Đại học / Cao đẳng" },
  { value: "Trung tâm / Khác", label: "Trung tâm / Đào tạo nghề / Khác" },
];

export const COUNTRY_OPTIONS: string[] = [
  "Việt Nam",
  "Singapore",
  "Nhật Bản",
  "Hàn Quốc",
  "Úc",
  "Hoa Kỳ",
  "Vương quốc Anh",
  "Khác",
];

export const ENGLISH_LEVEL_OPTIONS: {
  value: EnglishProficiencyLevel;
  label: string;
  description: string;
  recommendedStartLevel: "CORE" | "EXPANSION_1" | "EXPANSION_2";
}[] = [
  {
    value: "beginner",
    label: "Beginner – Mất gốc",
    description: "Bắt đầu lại từ đầu với câu ngắn, từ vựng cơ bản và đọc chậm.",
    recommendedStartLevel: "CORE",
  },
  {
    value: "A1",
    label: "A1",
    description: "Hiểu vài từ quen thuộc, cần luyện câu ngắn dễ áp dụng.",
    recommendedStartLevel: "CORE",
  },
  {
    value: "A2",
    label: "A2",
    description: "Đọc được câu đơn giản, muốn nói tự tin hơn trên lớp.",
    recommendedStartLevel: "CORE",
  },
  {
    value: "B1",
    label: "B1",
    description: "Giao tiếp cơ bản được, muốn mở rộng câu giảng dạy chuyên môn.",
    recommendedStartLevel: "EXPANSION_1",
  },
  {
    value: "B2",
    label: "B2",
    description: "Khá tự tin, muốn giải thích kiến thức sâu và tự nhiên hơn.",
    recommendedStartLevel: "EXPANSION_2",
  },
  {
    value: "C1",
    label: "C1",
    description: "Thành thạo, muốn trau chuốt ngôn ngữ học thuật & thuyết trình.",
    recommendedStartLevel: "EXPANSION_2",
  },
  {
    value: "unknown",
    label: "Tôi chưa biết trình độ",
    description: "Không sao cả! Hệ thống sẽ bắt đầu nhẹ nhàng từ mức CORE.",
    recommendedStartLevel: "CORE",
  },
];

export const LEARNING_GOAL_OPTIONS: {
  id: LearningGoalId;
  label: string;
  description: string;
}[] = [
  {
    id: "basic-communication",
    label: "Giao tiếp cơ bản",
    description: "Tự tin chào hỏi và trò chuyện hằng ngày không áp lực.",
  },
  {
    id: "work-communication",
    label: "Giao tiếp công việc",
    description: "Trao đổi với đồng nghiệp, phụ huynh và đối tác giáo dục.",
  },
  {
    id: "subject-vocabulary",
    label: "Học từ vựng chuyên môn",
    description: "Nắm chắc thuật ngữ tiếng Anh của chính môn đang dạy.",
  },
  {
    id: "teach-in-english",
    label: "Dạy môn học bằng tiếng Anh",
    description: "Từng bước giảng dạy song ngữ hoặc tích hợp tiếng Anh trên lớp.",
  },
  {
    id: "presentation",
    label: "Thuyết trình",
    description: "Trình bày chuyên đề, báo cáo khoa học và tiết dạy minh họa.",
  },
  {
    id: "read-materials",
    label: "Đọc tài liệu chuyên môn",
    description: "Tiếp cận sách giáo khoa, bài báo và nguồn học liệu quốc tế.",
  },
  {
    id: "international-communication",
    label: "Giao tiếp quốc tế",
    description: "Tham gia hội thảo, giao lưu và hợp tác giáo dục toàn cầu.",
  },
];

export const DAILY_STUDY_MINUTES_OPTIONS: {
  value: DailyStudyMinutesOption;
  label: string;
  subtitle: string;
}[] = [
  { value: 5, label: "5 phút", subtitle: "Khởi động nhẹ nhàng mỗi ngày" },
  { value: 10, label: "10 phút", subtitle: "Duy trì thói quen đều đặn" },
  { value: 15, label: "15 phút", subtitle: "Khuyên dùng cho giáo viên bận rộn" },
  { value: 20, label: "20 phút", subtitle: "Tiến bộ rõ rệt sau mỗi tuần" },
  { value: 30, label: "30 phút", subtitle: "Tăng tốc giảng dạy song ngữ" },
];

export const UI_LANGUAGE_OPTIONS: { value: UiLanguage; label: string }[] = [
  { value: "vi", label: "Tiếng Việt (Mặc định)" },
  { value: "bilingual", label: "Song ngữ Việt – Anh" },
  { value: "en", label: "English (Beta)" },
];

export const PREFERRED_VOICE_OPTIONS: {
  value: PreferredVoice;
  label: string;
  sampleText: string;
}[] = [
  {
    value: "en-US",
    label: "Tiếng Anh – Mỹ (US English)",
    sampleText: "Today we learn a new topic together.",
  },
  {
    value: "en-GB",
    label: "Tiếng Anh – Anh (UK English)",
    sampleText: "Please open your notebooks and look at the board.",
  },
  {
    value: "en-AU",
    label: "Tiếng Anh – Úc (Australian English)",
    sampleText: "Great question! Let's explain this step by step.",
  },
];

export function getEnglishLevelLabel(level: EnglishProficiencyLevel): string {
  return (
    ENGLISH_LEVEL_OPTIONS.find((item) => item.value === level)?.label ??
    "Beginner – Mất gốc"
  );
}

export function getGoalLabel(goalId: LearningGoalId): string {
  return (
    LEARNING_GOAL_OPTIONS.find((item) => item.id === goalId)?.label ?? goalId
  );
}
