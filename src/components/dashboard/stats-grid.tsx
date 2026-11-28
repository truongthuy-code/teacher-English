import { BookCheck, Clock, Flame, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
  const weeklyPercent = calculatePercent(
    stats.weeklyMinutes,
    stats.weeklyGoalMinutes
  );

  return (
    <section
      aria-label="Thống kê học tập"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Tổng số câu đã học</p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                {stats.totalLearnedSentences}
                <span className="ml-1 text-sm font-normal text-slate-400">
                  / {stats.totalTargetSentences} câu
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <Progress value={sentencesPercent} />
            <p className="text-xs text-slate-500">
              Hoàn thành {sentencesPercent}% mục tiêu học kỳ này
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Chuỗi ngày học</p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                {stats.streakDays}{" "}
                <span className="text-sm font-normal text-slate-500">ngày liên tiếp</span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Flame className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-600">
            <TrendingUp className="h-3.5 w-3.5 text-blue-600" />
            <span>Duy trì đều đặn giúp ghi nhớ từ vựng chuyên môn tốt hơn</span>
          </div>
        </CardContent>
      </Card>

      <Card className="sm:col-span-2 lg:col-span-1">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">Thời gian học tuần này</p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                {formatMinutesToHours(stats.weeklyMinutes)}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <Progress value={weeklyPercent} />
            <p className="text-xs text-slate-500">
              Đạt {weeklyPercent}% mục tiêu {formatMinutesToHours(stats.weeklyGoalMinutes)}/tuần
            </p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
