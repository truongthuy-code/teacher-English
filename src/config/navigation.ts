import {
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Home,
  Languages,
  Layers,
  Mic,
  Presentation,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  href: string;
  icon: LucideIcon;
  section: "main" | "practice" | "system";
  showInMobileBar?: boolean;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Trang chủ",
    shortLabel: "Trang chủ",
    href: "/dashboard",
    icon: Home,
    section: "main",
    showInMobileBar: true,
  },
  {
    id: "subjects",
    label: "Môn học của tôi",
    shortLabel: "Môn học",
    href: "/subjects",
    icon: BookMarked,
    section: "main",
  },
  {
    id: "documents",
    label: "Tài liệu",
    shortLabel: "Tài liệu",
    href: "/documents",
    icon: FileText,
    section: "main",
    showInMobileBar: true,
  },
  {
    id: "learning",
    label: "Học tiếng Anh",
    shortLabel: "Học tập",
    href: "/learning",
    icon: BookOpen,
    section: "practice",
    showInMobileBar: true,
  },
  {
    id: "speaking",
    label: "Luyện nói với AI",
    shortLabel: "Luyện nói",
    href: "/speaking",
    icon: Mic,
    section: "practice",
    showInMobileBar: true,
  },
  {
    id: "teaching",
    label: "English for Teaching",
    shortLabel: "Giảng dạy",
    href: "/teaching",
    icon: GraduationCap,
    section: "practice",
  },
  {
    id: "teaching-assistant",
    label: "Trợ lý kịch bản AI",
    shortLabel: "Kịch bản AI",
    href: "/teaching-assistant",
    icon: Presentation,
    section: "practice",
  },
  {
    id: "bilingual-lesson-plans",
    label: "Giáo án song ngữ",
    shortLabel: "Song ngữ",
    href: "/bilingual-lesson-plans",
    icon: Languages,
    section: "practice",
  },
  {
    id: "flashcards",
    label: "Flashcards & Ôn tập",
    shortLabel: "Flashcards",
    href: "/flashcards",
    icon: Layers,
    section: "practice",
  },
  {
    id: "quizzes",
    label: "Kiểm tra",
    shortLabel: "Kiểm tra",
    href: "/quizzes",
    icon: ClipboardCheck,
    section: "practice",
  },
  {
    id: "progress",
    label: "Tiến độ",
    shortLabel: "Tiến độ",
    href: "/progress",
    icon: BarChart3,
    section: "system",
    showInMobileBar: true,
  },
  {
    id: "settings",
    label: "Cài đặt",
    shortLabel: "Cài đặt",
    href: "/settings",
    icon: Settings,
    section: "system",
  },
];

export const PAGE_TITLE_MAP: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Trang chủ",
    subtitle: "Tổng quan tiến độ và bài học tiếng Anh hôm nay",
  },
  "/subjects": {
    title: "Môn học của tôi",
    subtitle: "Chọn môn giảng dạy để cá nhân hóa từ vựng và mẫu câu",
  },
  "/documents": {
    title: "Kho tài liệu",
    subtitle: "Tải lên giáo án PDF, Word, PowerPoint để AI tạo bài học",
  },
  "/learning": {
    title: "Khu vực học tập",
    subtitle: "Học tiếng Anh theo 4 cấp độ từ chính giáo án của bạn",
  },
  "/speaking": {
    title: "Luyện nói với AI",
    subtitle: "Thực hành phát âm và giao tiếp giảng dạy không áp lực",
  },
  "/teaching": {
    title: "English for Teaching",
    subtitle: "Mẫu câu tiếng Anh đứng lớp theo từng hoạt động tiết học",
  },
  "/teaching-assistant": {
    title: "AI Teaching Script Generator",
    subtitle: "Chuyển giáo án thành kịch bản giảng dạy tiếng Anh 12 phần, Slide Mode & AI Teaching Coach",
  },
  "/bilingual-lesson-plans": {
    title: "Giáo án song ngữ",
    subtitle: "Tải lên giáo án Word, PowerPoint, PDF và chuyển sang giáo án song ngữ Việt – Anh chuẩn giảng dạy",
  },
  "/flashcards": {
    title: "Flashcards & Ôn tập SM-2",
    subtitle: "Lật thẻ 5 chế độ, nghe phát âm và ôn tập 5 phút theo lịch lặp lại ngắt quãng",
  },
  "/quizzes": {
    title: "Kiểm tra & Đánh giá",
    subtitle: "Tạo đề kiểm tra 6 dạng câu hỏi, lưu kết quả thật và đồng bộ lịch ôn SM-2",
  },
  "/progress": {
    title: "Tiến độ học tập",
    subtitle: "Theo dõi chuỗi ngày học, thời gian và mức độ thành thạo",
  },
  "/settings": {
    title: "Cài đặt",
    subtitle: "Tùy chỉnh mục tiêu học, tốc độ đọc và hồ sơ giáo viên",
  },
  "/ai-generator": {
    title: "AI Lesson Generator",
    subtitle: "Phân tích giáo án và tạo bài học tiếng Anh 4 cấp độ bằng AI",
  },
};
