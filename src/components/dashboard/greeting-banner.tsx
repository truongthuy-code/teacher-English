"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Mic,
  Sparkles,
  Target,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LearningResumeState, TeacherProfile } from "@/types";

interface GreetingBannerProps {
  teacher: TeacherProfile;
  resumeState: LearningResumeState;
  todayLearnedCount: number;
  onOpenUpload: () => void;
}

function getVietnameseGreeting(hour: number): string {
  if (hour < 12) return "Chào buổi sáng";
  if (hour < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

function formatVietnameseDate(date: Date): string {
  const formatted = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function GreetingBanner({
  teacher,
  resumeState,
  todayLearnedCount,
  onOpenUpload,
}: GreetingBannerProps) {
  const [greeting, setGreeting] = useState("Xin chào");
  const [todayLabel, setTodayLabel] = useState("Hôm nay");

  useEffect(() => {
    const now = new Date();
    setGreeting(getVietnameseGreeting(now.getHours()));
    setTodayLabel(formatVietnameseDate(now));
  }, []);

  const startHref = `/learning?lesson=${resumeState.lessonId}&level=${resumeState.level}&sentence=${resumeState.sentenceId}`;

  return (
    <section
      aria-label="Khu vực chào mừng"
      className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-600 via-blue-600 to-blue-700 p-5 text-white shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium text-white">
              <CalendarDays className="h-3.5 w-3.5" />
              {todayLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium text-blue-50">
              <Target className="h-3.5 w-3.5" />
              Mục tiêu hôm nay: {teacher.dailyGoalMinutes} phút •{" "}
              {teacher.dailyGoalSentences} câu ({Math.min(todayLearnedCount, teacher.dailyGoalSentences)}/
              {teacher.dailyGoalSentences} câu)
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-blue-100">
              {greeting}, {teacher.roleTitle}
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {teacher.fullName}
            </h2>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-blue-100">
            Học tiếng Anh từ chính giáo án bạn đang giảng dạy — mỗi ngày chỉ cần{" "}
            <span className="font-semibold text-white">
              {teacher.dailyGoalMinutes} phút
            </span>{" "}
            để ghi nhớ câu chuyên môn nhẹ nhàng và tự tin hơn trên lớp.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:flex-col lg:items-stretch xl:min-w-[230px]">
          <Button
            asChild
            size="lg"
            className="bg-white text-blue-700 shadow-sm hover:bg-blue-50"
          >
            <Link href={startHref}>
              <Sparkles className="h-4 w-4" />
              Bắt đầu học hôm nay
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>

          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onOpenUpload}
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="truncate">Tải lên</span>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/speaking">
                <Mic className="h-3.5 w-3.5" />
                <span className="truncate">Luyện nói</span>
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/progress">
                <BarChart3 className="h-3.5 w-3.5" />
                <span className="truncate">Tiến độ</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
