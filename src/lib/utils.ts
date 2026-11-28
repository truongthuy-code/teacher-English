import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { LearningLevel, LearningLevelMeta } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const LEARNING_LEVELS: Record<LearningLevel, LearningLevelMeta> = {
  CORE: {
    id: "CORE",
    label: "CORE",
    shortLabel: "CORE",
    vietnameseTitle: "Nền tảng thiết yếu",
    description: "Câu ngắn, từ vựng cốt lõi dễ nhớ, phù hợp cả khi bắt đầu lại từ đầu.",
    targetAudience: "Giáo viên mới bắt đầu / mất gốc",
    badgeVariant: "core",
  },
  EXPANSION_1: {
    id: "EXPANSION_1",
    label: "EXPANSION 1",
    shortLabel: "EXP 1",
    vietnameseTitle: "Mở rộng giao tiếp cơ bản",
    description: "Câu giao tiếp lớp học và diễn giải khái niệm ngắn gọn, rõ ràng.",
    targetAudience: "Giao tiếp và hướng dẫn học sinh cơ bản",
    badgeVariant: "expansion1",
  },
  EXPANSION_2: {
    id: "EXPANSION_2",
    label: "EXPANSION 2",
    shortLabel: "EXP 2",
    vietnameseTitle: "Chuyên môn & giải thích sâu",
    description: "Diễn đạt kiến thức môn học mạch lạc, giải thích quy trình và ví dụ.",
    targetAudience: "Giảng dạy song ngữ theo chủ đề",
    badgeVariant: "expansion2",
  },
  EXPANSION_3: {
    id: "EXPANSION_3",
    label: "EXPANSION 3",
    shortLabel: "EXP 3",
    vietnameseTitle: "Học thuật & thuyết trình",
    description: "Ngôn ngữ học thuật, báo cáo chuyên đề, hội thảo và trao đổi chuyên nghiệp.",
    targetAudience: "Thuyết trình, hội thảo & hợp tác quốc tế",
    badgeVariant: "expansion3",
  },
};

export const LEARNING_LEVEL_ORDER: LearningLevel[] = [
  "CORE",
  "EXPANSION_1",
  "EXPANSION_2",
  "EXPANSION_3",
];

export function formatMinutesToHours(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} phút`;
  }
  const hours = Math.floor(minutes / 60);
  const remain = minutes % 60;
  return remain > 0 ? `${hours}g ${remain}p` : `${hours} giờ`;
}

export function calculatePercent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((value / total) * 100));
}
