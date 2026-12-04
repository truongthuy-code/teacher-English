import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookCheck,
  Clock,
  Flame,
  Languages,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { calculatePercent, formatMinutesToHours } from "@/lib/utils";
import type { DashboardStats } from "@/types";

interface StatsGridProps {
  stats: DashboardStats;
}

export function StatsGrid({ stats }: StatsGridProps) {
  const sentencesPercent = calculatePercent(
    stats.totalLearnedSentences,
    stats.totalTargetSentences
  );

  const items = [
    {
      id: "sentences",
      label: "Tổng số câu đã học",
      value: `${stats.totalLearnedSentences}`,
      subtext: `Mục tiêu ${stats.totalTargetSentences} câu (${sentencesPercent}%)`,
      icon: BookCheck,
    },
    {
      id: "words",
      label: "Số từ đã học",
      value: `${stats.totalLearnedWords}`,
      subtext: "Từ vựng chuyên môn & đứng lớp",
      icon: Languages,
    },
    {
      id: "streak",
      label: "Số ngày học liên tục",
      value: `${stats.streakDays} ngày`,
      subtext: "Duy trì thói quen mỗi ngày",
      icon: Flame,
    },
    {
      id: "time",
      label: "Tổng thời gian học",
      value: formatMinutesToHours(stats.totalStudyMinutes),
      subtext: `Tuần này: ${formatMinutesToHours(stats.weeklyMinutes)}`,
      icon: Clock,
    },
    {
      id: "lessons",
      label: "Số bài đã hoàn thành",
      value: `${stats.completedLessonsCount} bài`,
      subtext: "Từ giáo án đã tải lên",
      icon: Award,
    },
  ];

  return (
    <section aria-label="Thống kê học tập" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Thống kê học tập
          </h3>
          <p className="text-xs text-slate-500">
            Cập nhật tự động khi bạn đánh dấu câu đã thuộc
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="text-blue-600">
          <Link href="/progress">
            Xem tiến độ
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.id}
              className="transition-colors hover:border-blue-200"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    {item.label}
                  </span>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {item.value}
                </p>
                <p className="mt-1 truncate text-[11px] text-slate-500">
                  {item.subtext}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
