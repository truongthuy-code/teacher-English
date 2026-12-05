"use client";

import Link from "next/link";
import { ClipboardCheck, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import { formatMinutesToHours, LEARNING_LEVELS } from "@/lib/utils";
import type { RealLearningAnalytics } from "@/types";

interface AnalyticsChartsProps {
  analytics: RealLearningAnalytics;
}

export function AnalyticsCharts({ analytics }: AnalyticsChartsProps) {
  const maxWeeklyMinutes = Math.max(
    ...analytics.weeklyStudySeries.map((d) => d.minutes),
    1
  );
  const maxDailySentences = Math.max(
    ...analytics.dailySentencesSeries.map((d) => d.count),
    1
  );

  // SVG Donut ring geometry for Retention Rate
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (analytics.retentionRatePercent / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Row 1: Chart 1 (Weekly Study Time) + Chart 2 (Daily Sentences Studied) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              1. Thời gian học theo tuần (7 ngày gần nhất)
            </CardTitle>
            <CardDescription>
              Tuần này: {formatMinutesToHours(analytics.weeklyStudyMinutes)} /{" "}
              {formatMinutesToHours(analytics.weeklyGoalMinutes)} (tính từ lịch sử học thật)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 items-end gap-2 pt-4 sm:gap-3">
              {analytics.weeklyStudySeries.map((item) => {
                const heightPercent =
                  item.minutes === 0
                    ? 6
                    : Math.max(
                        16,
                        Math.round((item.minutes / maxWeeklyMinutes) * 100)
                      );
                return (
                  <div
                    key={item.dateKey}
                    className="flex flex-col items-center gap-2"
                  >
                    <span className="text-[11px] font-semibold text-slate-600">
                      {item.minutes}p
                    </span>
                    <div className="flex h-32 w-full max-w-[40px] items-end rounded-lg bg-slate-100 p-1">
                      <div
                        className={
                          item.minutes > 0
                            ? "w-full rounded-md bg-blue-600 transition-all"
                            : "w-full rounded-md bg-slate-300/70 transition-all"
                        }
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">
                      {item.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              2. Số câu học theo ngày (7 ngày gần nhất)
            </CardTitle>
            <CardDescription>
              Số câu đã luyện và hoàn thành theo từng ngày hoạt động
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 items-end gap-2 pt-4 sm:gap-3">
              {analytics.dailySentencesSeries.map((item) => {
                const heightPercent =
                  item.count === 0
                    ? 6
                    : Math.max(
                        16,
                        Math.round((item.count / maxDailySentences) * 100)
                      );
                return (
                  <div
                    key={item.dateKey}
                    className="flex flex-col items-center gap-2"
                  >
                    <span className="text-[11px] font-semibold text-slate-600">
                      {item.count}
                    </span>
                    <div className="flex h-32 w-full max-w-[40px] items-end rounded-lg bg-emerald-50 p-1">
                      <div
                        className={
                          item.count > 0
                            ? "w-full rounded-md bg-emerald-600 transition-all"
                            : "w-full rounded-md bg-slate-300/70 transition-all"
                        }
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">
                      {item.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Chart 3 (Retention Rate Donut) + Chart 5 (4 Levels Progress) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              3. Biểu đồ Tỷ lệ ghi nhớ (SM-2)
            </CardTitle>
            <CardDescription>
              Tổng hợp từ độ chính xác khi học câu và trạng thái lặp lại ngắt quãng
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4 sm:flex-row sm:justify-around">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 108 108">
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="10"
                />
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-2xl font-bold text-slate-900">
                  {analytics.retentionRatePercent}%
                </p>
                <p className="text-[10px] font-medium text-slate-500">Ghi nhớ</p>
              </div>
            </div>

            <div className="w-full space-y-2 text-xs sm:max-w-[200px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  Mastered (Thành thạo)
                </span>
                <strong className="text-slate-900">
                  {analytics.retentionDistribution.mastered}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  Review (Định kỳ)
                </span>
                <strong className="text-slate-900">
                  {analytics.retentionDistribution.review}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Learning (Đang học)
                </span>
                <strong className="text-slate-900">
                  {analytics.retentionDistribution.learning}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  New (Mới)
                </span>
                <strong className="text-slate-900">
                  {analytics.retentionDistribution.fresh}
                </strong>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              4. Tiến độ theo 4 cấp độ (CORE → EXPANSION 3)
            </CardTitle>
            <CardDescription>
              Số câu đã đánh dấu nhớ trên tổng số câu thực tế ở từng cấp độ
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics.levelProgressSeries.map((item) => {
              const meta = LEARNING_LEVELS[item.level];
              return (
                <div key={item.level} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={meta.badgeVariant}>
                        {meta.shortLabel}
                      </Badge>
                      <span className="text-xs font-medium text-slate-700">
                        {meta.vietnameseTitle}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      {item.learned}/{item.total} câu ({item.percent}%)
                    </span>
                  </div>
                  <Progress value={item.percent} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Chart 5 (Subject Progress) + Chart 6 (Real Quiz Results) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">5. Tiến độ từng môn học</CardTitle>
            <CardDescription>
              Tính theo số câu đã ghi nhớ trên tổng số câu hiện có của từng môn
            </CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.subjectProgressSeries.length === 0 ? (
              <EmptyState
                title="Chưa có môn học nào"
                description="Hãy thêm môn giảng dạy để theo dõi tiến độ theo bộ môn."
                action={
                  <Button asChild size="sm">
                    <Link href="/subjects">
                      <Plus className="h-4 w-4" />
                      Thêm môn học
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3.5">
                {analytics.subjectProgressSeries.map((sub) => {
                  const Icon = getSubjectIcon(sub.slug);
                  return (
                    <Link
                      key={sub.subjectId}
                      href={`/subjects/${sub.subjectId}`}
                      className="block rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 transition-colors hover:border-blue-200 hover:bg-blue-50/30"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-bold text-slate-900">
                            {sub.subjectName}
                          </span>
                          <span className="text-xs text-slate-500">
                            ({sub.lessonsCount} bài học)
                          </span>
                        </div>
                        <span className="text-xs font-bold text-blue-700">
                          {sub.learned}/{sub.total} câu ({sub.percent}%)
                        </span>
                      </div>
                      <div className="mt-2">
                        <Progress value={sub.percent} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              6. Biểu đồ kết quả Quiz (Dữ liệu thật)
            </CardTitle>
            <CardDescription>
              Điểm số các bài kiểm tra bạn đã hoàn thành gần đây
            </CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.quizResultsSeries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Chưa có kết quả bài kiểm tra nào
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hoàn thành một bài kiểm tra ngắn để biểu đồ hiển thị điểm thật (không dùng số liệu giả lập).
                </p>
                <Button asChild size="sm" className="mt-3">
                  <Link href="/quizzes">
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Làm bài Quiz đầu tiên
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex h-36 items-end justify-around gap-2 pt-3">
                  {analytics.quizResultsSeries.map((q) => (
                    <div
                      key={q.attemptId}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-[11px] font-bold text-blue-700">
                        {q.scorePercent}%
                      </span>
                      <div className="flex h-24 w-full max-w-[36px] items-end rounded-lg bg-slate-100 p-1">
                        <div
                          className={
                            q.scorePercent >= 80
                              ? "w-full rounded-md bg-emerald-600"
                              : q.scorePercent >= 55
                                ? "w-full rounded-md bg-blue-600"
                                : "w-full rounded-md bg-amber-500"
                          }
                          style={{
                            height: `${Math.max(12, q.scorePercent)}%`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500">
                        {q.label}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-center text-xs text-slate-500">
                  Điểm trung bình thực tế:{" "}
                  <strong className="text-slate-900">
                    {analytics.averageQuizScore}%
                  </strong>{" "}
                  ({analytics.quizAttemptsCount} bài làm)
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
