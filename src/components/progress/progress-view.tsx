"use client";

import Link from "next/link";
import { Award, BookCheck, Clock, Flame, Languages, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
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
import {
  calculatePercent,
  formatMinutesToHours,
  LEARNING_LEVELS,
} from "@/lib/utils";

export function ProgressView() {
  const { stats, subjects } = useDemoStore();
  const maxMinutes = Math.max(...stats.weeklyActivity.map((d) => d.minutes), 1);
  const activeSubjects = subjects.filter((subject) => subject.isSelected);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tiến độ học tập"
        description="Nhìn lại sự tiến bộ đều đặn của bạn qua từng ngày, từng cấp độ và từng môn giảng dạy."
      />

      {/* Top KPI summary (all 5 key metrics) */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Tổng câu đã học</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.totalLearnedSentences}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Số từ đã học</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.totalLearnedWords}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Languages className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Chuỗi ngày học</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.streakDays} ngày
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Flame className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Tổng thời gian</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatMinutesToHours(stats.totalStudyMinutes)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Clock className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Bài hoàn thành</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stats.completedLessonsCount} bài
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Award className="h-4 w-4" />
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
              Tuần này đạt {formatMinutesToHours(stats.weeklyMinutes)} /{" "}
              {formatMinutesToHours(stats.weeklyGoalMinutes)}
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
        <CardContent>
          {activeSubjects.length === 0 ? (
            <EmptyState
              title="Chưa có môn học nào được chọn"
              description="Bạn chưa tạo môn học nào. Hãy thêm môn học để bắt đầu xây dựng lộ trình tiếng Anh."
              action={
                <Button asChild>
                  <Link href="/subjects">
                    <Plus className="h-4 w-4" />
                    Thêm môn học ngay
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {activeSubjects.map((subject) => {
                const percent = calculatePercent(
                  subject.learnedSentences,
                  subject.totalSentences
                );
                const meta = LEARNING_LEVELS[subject.currentLevel];
                const Icon = getSubjectIcon(subject.slug);

                return (
                  <div
                    key={subject.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-blue-600" />
                        <p className="text-sm font-semibold text-slate-900">
                          {subject.name}
                        </p>
                      </div>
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
                        <span className="font-semibold text-blue-700">
                          {percent}%
                        </span>
                      </div>
                      <Progress value={percent} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
