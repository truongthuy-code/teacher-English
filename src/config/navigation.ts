import {
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Home,
  Mic,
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
  "/quizzes": {
    title: "Kiểm tra nhanh",
    subtitle: "Ôn tập ngắn gọn các mẫu câu chuyên môn đã học",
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
