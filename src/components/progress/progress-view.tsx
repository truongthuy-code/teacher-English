import { Award, BookCheck, Clock, Flame } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  calculatePercent,
  formatMinutesToHours,
  LEARNING_LEVELS,
} from "@/lib/utils";
import type { DashboardStats, SubjectItem } from "@/types";

interface ProgressViewProps {
  stats: DashboardStats;
  subjects: SubjectItem[];
}

export function ProgressView({ stats, subjects }: ProgressViewProps) {
  const maxMinutes = Math.max(...stats.weeklyActivity.map((d) => d.minutes), 1);
  const activeSubjects = subjects.filter((subject) => subject.isSelected);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tiến độ học tập"
        description="Nhìn lại sự tiến bộ đều đặn của bạn qua từng ngày, từng cấp độ và từng môn giảng dạy."
      />

      {/* Top KPI summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Tổng câu đã thuộc</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.totalLearnedSentences}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Chuỗi ngày học</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.streakDays} ngày
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Flame className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Thời gian tuần này</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatMinutesToHours(stats.weeklyMinutes)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Bài học hoàn thành</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.completedLessonsCount} bài
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Weekly activity chart */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Thời gian học 7 ngày gần nhất</CardTitle>
            <CardDescription>
              Mỗi ngày 12–20 phút giúp duy trì phản xạ tiếng Anh tự nhiên
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 items-end gap-2 pt-4 sm:gap-4">
              {stats.weeklyActivity.map((item) => {
                const heightPercent = Math.max(
                  14,
                  Math.round((item.minutes / maxMinutes) * 100)
                );
                return (
                  <div
                    key={item.day}
                    className="flex flex-col items-center gap-2"
                  >
                    <span className="text-[11px] font-medium text-slate-500">
                      {item.minutes}p
                    </span>
                    <div className="flex h-36 w-full max-w-[44px] items-end rounded-lg bg-slate-100 p-1">
                      <div
                        className="w-full rounded-md bg-blue-600 transition-all"
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Mastery across 4 levels */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Mức độ thành thạo theo 4 cấp độ</CardTitle>
            <CardDescription>
              Lộ trình từ nền tảng CORE lên học thuật EXPANSION 3
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.levelMastery.map((item) => {
              const meta = LEARNING_LEVELS[item.level];
              const percent = calculatePercent(item.learned, item.total);
              return (
                <div key={item.level} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={meta.badgeVariant}>{meta.shortLabel}</Badge>
                      <span className="text-xs font-medium text-slate-700">
                        {meta.vietnameseTitle}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      {item.learned}/{item.total}
                    </span>
                  </div>
                  <Progress value={percent} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Subject mastery breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Tiến độ theo môn giảng dạy</CardTitle>
          <CardDescription>
            Số lượng mẫu câu và cấp độ hiện tại ở các môn bạn đang chọn
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {activeSubjects.map((subject) => {
            const percent = calculatePercent(
              subject.learnedSentences,
              subject.totalSentences
            );
            const meta = LEARNING_LEVELS[subject.currentLevel];

            return (
              <div
                key={subject.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {subject.name}
                  </p>
                  <Badge variant={meta.badgeVariant}>{meta.shortLabel}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {subject.documentCount} giáo án • {subject.lessonCount} bài học
                </p>
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>
                      {subject.learnedSentences}/{subject.totalSentences} câu
                    </span>
                    <span className="font-semibold text-blue-700">{percent}%</span>
                  </div>
                  <Progress value={percent} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
