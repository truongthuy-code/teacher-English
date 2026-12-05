"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  BookCheck,
  Brain,
  ClipboardCheck,
  Clock,
  Flame,
  Languages,
  MessageCircle,
  Presentation,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { formatStudyDuration } from "@/components/learning/room/learning-helpers";
import { AnalyticsCharts } from "@/components/progress/analytics-charts";
import { DailyPlanCard } from "@/components/progress/daily-plan-card";
import { LearningProfileCard } from "@/components/progress/learning-profile-card";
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
import { computeRealLearningAnalytics } from "@/services/analytics/learning-analytics";

export function ProgressView() {
  const {
    authMode,
    teacher,
    subjects,
    lessons,
    sentences,
    sentenceProgress,
    reviewSchedule,
    vocabularyProgress,
    quizAttempts,
    recentWrongSentenceIds,
    speakingSessions,
    teachingScripts,
    resumeState,
  } = useDemoStore();

  const analytics = useMemo(
    () =>
      computeRealLearningAnalytics({
        teacher,
        subjects,
        lessons,
        sentences,
        sentenceProgress,
        reviewSchedule,
        vocabularyProgress,
        quizAttempts,
        recentWrongSentenceIds,
        speakingSessions,
        teachingScripts,
      }),
    [
      teacher,
      subjects,
      lessons,
      sentences,
      sentenceProgress,
      reviewSchedule,
      vocabularyProgress,
      quizAttempts,
      recentWrongSentenceIds,
      speakingSessions,
      teachingScripts,
    ]
  );

  const kpiCards = [
    {
      label: "Thời gian học",
      value: formatStudyDuration(analytics.totalStudySeconds),
      sub: `Tuần này: ${analytics.weeklyStudyMinutes}/${analytics.weeklyGoalMinutes} phút`,
      icon: Clock,
    },
    {
      label: "Số ngày học liên tục",
      value: `${analytics.streakDays} ngày`,
      sub:
        analytics.streakDays > 0
          ? "Nhịp học đều đặn đáng khen"
          : "Bắt đầu phiên 5 phút hôm nay",
      icon: Flame,
    },
    {
      label: "Số câu đã học",
      value: `${analytics.learnedSentences}/${analytics.totalSentences}`,
      sub: "Tính từ tiến độ học câu thật",
      icon: BookCheck,
    },
    {
      label: "Số từ vựng đã học",
      value: `${analytics.learnedVocabulary}/${analytics.totalVocabulary}`,
      sub: "Theo dõi qua Vocabulary Progress",
      icon: Languages,
    },
    {
      label: "Số bài đã hoàn thành",
      value: `${analytics.completedLessons}/${analytics.totalLessons}`,
      sub: "Bài học đạt 100% câu nhớ",
      icon: Award,
    },
    {
      label: "Tỷ lệ ghi nhớ",
      value: `${analytics.retentionRatePercent}%`,
      sub: "Dựa trên độ chính xác & SM-2",
      icon: Brain,
    },
    {
      label: "Điểm kiểm tra",
      value:
        analytics.averageQuizScore !== null
          ? `${analytics.averageQuizScore}%`
          : "Chưa làm bài",
      sub:
        analytics.quizAttemptsCount > 0
          ? `Trung bình ${analytics.quizAttemptsCount} bài Quiz thật`
          : "Làm Quiz để ghi nhận điểm thật",
      icon: ClipboardCheck,
    },
    {
      label: "Khả năng giao tiếp",
      value:
        analytics.communicationScore !== null
          ? `${analytics.communicationScore}/100`
          : "Chưa luyện nói",
      sub:
        analytics.speakingTurnsCount > 0
          ? `Từ ${analytics.speakingTurnsCount} lượt AI Speaking`
          : "Thử 1 phiên nói ngắn 3 phút",
      icon: MessageCircle,
    },
    {
      label: "Tiến độ luyện giảng",
      value: `${analytics.teachingReadinessPercent}%`,
      sub: `${analytics.teachingScriptsCount} kịch bản • ${analytics.teachingPracticeSessionsCount} phiên tập giảng`,
      icon: Presentation,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Phân tích học tập & Lộ trình cá nhân hóa"
        description="Toàn bộ số liệu bên dưới được tổng hợp trực tiếp từ dữ liệu học tập thật của bạn — không gây áp lực, tập trung hỗ trợ tiến bộ từng ngày."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="core">
              <Sparkles className="mr-1 h-3 w-3" />
              {authMode === "supabase"
                ? "Dữ liệu thật (Supabase)"
                : "Dữ liệu học thực tế của bạn"}
            </Badge>
            <Button asChild size="sm">
              <Link href="/flashcards?session=daily-5m">Ôn tập 5 phút</Link>
            </Button>
          </div>
        }
      />

      {/* 1. 9 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">{item.sub}</p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 2. Daily Learning Plan (5 / 10 / 15 / 20 minutes) */}
      <DailyPlanCard
        analytics={analytics}
        fallbackLessonId={resumeState.lessonId}
      />

      {/* 3. 6 Real-Data Charts */}
      <AnalyticsCharts analytics={analytics} />

      {/* 4. AI Learning Profile + 5 Adaptive Rules + 6 Personalized Recommendations */}
      <LearningProfileCard analytics={analytics} />

      {/* 5. In-App Notifications Summary Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-blue-600" />
            Thông báo nhắc học trong ứng dụng
          </CardTitle>
          <CardDescription>
            Hiển thị nhẹ nhàng ngay trong ứng dụng (chưa bật email hoặc push notification ngoài khi chưa cấu hình)
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {analytics.notifications.map((notif) => (
            <Link
              key={notif.id}
              href={notif.targetHref}
              className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
            >
              <div>
                <p className="text-xs font-bold text-slate-900">{notif.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {notif.message}
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-700">
                {notif.actionLabel} →
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
