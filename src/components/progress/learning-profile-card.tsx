"use client";

import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Mic,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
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
import { cn } from "@/lib/utils";
import type { RealLearningAnalytics } from "@/types";

interface LearningProfileCardProps {
  analytics: RealLearningAnalytics;
}

export function LearningProfileCard({ analytics }: LearningProfileCardProps) {
  const { learningProfile, adaptiveSignals, recommendations } = analytics;
  const activeSignals = adaptiveSignals.filter((s) => s.triggered);

  return (
    <div className="space-y-6">
      {/* === 3. AI LEARNING PROFILE (6 Insights) === */}
      <Card className="border-blue-200/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Brain className="h-4 w-4 text-blue-600" />
                AI Learning Profile — Hồ sơ năng lực học tập của bạn
              </CardTitle>
              <CardDescription>
                Phân tích nhẹ nhàng, tích cực từ dữ liệu học câu, quiz, flashcard và luyện nói thực tế
              </CardDescription>
            </div>
            <Badge variant="core">{learningProfile.confidenceLabel}</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Mức độ tự tin (Confidence — Positive & Encouraging) */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                <HeartHandshake className="h-4 w-4 text-emerald-600" />
                Mức độ tự tin ước tính: {learningProfile.confidenceScore}/100 —{" "}
                {learningProfile.confidenceLabel}
              </p>
            </div>
            <div className="mt-2">
              <Progress value={learningProfile.confidenceScore} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-emerald-900">
              {learningProfile.confidenceMessageVi}
            </p>
          </div>

          {/* 5 Detailed Diagnostic Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Câu thường quên */}
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Câu thường quên ({learningProfile.frequentlyForgottenSentences.length})
              </p>
              {learningProfile.frequentlyForgottenSentences.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Rất tốt! Chưa có câu nào bị quên lặp lại nhiều lần.
                </p>
              ) : (
                <div className="space-y-2">
                  {learningProfile.frequentlyForgottenSentences.map((item) => (
                    <div
                      key={item.sentenceId}
                      className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">
                          {item.english}
                        </p>
                        <p className="text-slate-500">{item.vietnamese}</p>
                      </div>
                      {item.lessonId ? (
                        <Link
                          href={`/learning/${item.lessonId}?sentence=${item.sentenceId}`}
                          className="shrink-0 font-semibold text-blue-600 hover:underline"
                        >
                          Ôn →
                        </Link>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Từ khó */}
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Từ vựng cần củng cố ({learningProfile.difficultVocabulary.length})
              </p>
              {learningProfile.difficultVocabulary.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Tuyệt vời! Bạn đang nắm rất chắc các từ vựng đã học.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {learningProfile.difficultVocabulary.map((v) => (
                    <Link
                      key={v.vocabKey}
                      href="/flashcards?session=daily-5m&focus=due-vocab"
                      className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs hover:bg-amber-100"
                    >
                      <strong className="text-slate-900">{v.word}</strong>{" "}
                      <span className="text-slate-600">— {v.meaning}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Ngữ pháp thường mắc lỗi */}
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Điểm ngữ pháp cần lưu ý
              </p>
              {learningProfile.commonGrammarIssues.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Chưa ghi nhận lỗi ngữ pháp lặp lại từ các phiên luyện nói hoặc Quiz. Khi bạn luyện thêm, AI sẽ tự tổng hợp tại đây.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {learningProfile.commonGrammarIssues.map((issue, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Câu phát âm khó */}
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Câu phát âm nên luyện chậm
                </p>
                <Link
                  href="/speaking?mode=practice-sentences"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Mic className="h-3 w-3" />
                  Luyện nói
                </Link>
              </div>
              <div className="space-y-2">
                {learningProfile.trickyPronunciationSentences.map((item) => (
                  <div
                    key={item.sentenceId}
                    className="rounded-lg bg-slate-50 p-2.5 text-xs"
                  >
                    <p className="font-semibold text-slate-900">
                      {item.english}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Chủ đề chưa thành thạo */}
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4 md:col-span-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Chủ đề / Bài học chưa thành thạo ({learningProfile.unmasteredTopics.length})
              </p>
              {learningProfile.unmasteredTopics.length === 0 ? (
                <p className="text-xs text-emerald-700">
                  ✓ Chúc mừng! Bạn đã hoàn thành tất cả bài học hiện có.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {learningProfile.unmasteredTopics.map((topic) => (
                    <Link
                      key={topic.lessonId}
                      href={`/learning/${topic.lessonId}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">
                          {topic.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {topic.subjectName}
                        </p>
                      </div>
                      <Badge variant="outline" className="shrink-0">
                        {topic.percent}%
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* === 4. ADAPTIVE LEARNING SIGNALS (5 Rules) === */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <SlidersHorizontal className="h-4 w-4 text-blue-600" />
            Adaptive Learning — Tự động điều chỉnh lộ trình theo nhịp học của bạn
          </CardTitle>
          <CardDescription>
            Đang kích hoạt {activeSignals.length}/5 tín hiệu thích nghi dựa trên tiến độ hiện tại
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {adaptiveSignals.map((sig) => (
            <div
              key={sig.id}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-xl border p-3.5",
                sig.triggered
                  ? sig.tone === "emerald"
                    ? "border-emerald-200 bg-emerald-50/50"
                    : sig.tone === "amber"
                      ? "border-amber-200 bg-amber-50/50"
                      : "border-blue-200 bg-blue-50/50"
                  : "border-slate-200/70 bg-slate-50/40 opacity-80"
              )}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{sig.title}</p>
                  <Badge variant={sig.triggered ? "core" : "outline"}>
                    {sig.triggered ? "Đang đề xuất" : "Ổn định"}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {sig.reason}
                </p>
              </div>
              {sig.triggered ? (
                <Button asChild size="sm" variant="outline" className="w-fit bg-white text-xs">
                  <Link href={sig.targetHref}>
                    {sig.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Đang ở trạng thái cân bằng
                </span>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* === 5. PERSONALIZED RECOMMENDATIONS (6 Items) === */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Compass className="h-4 w-4 text-blue-600" />
            Gợi ý cá nhân hóa cho bạn hôm nay
          </CardTitle>
          <CardDescription>
            Trả lời nhanh 6 câu hỏi: ôn câu nào, học bài nào, cấp độ nào, luyện nói gì, chuẩn bị bài nào và học bao lâu
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                  <Sparkles className="h-3 w-3" />
                  {rec.label}
                </span>
                <p className="text-sm font-bold text-slate-900">{rec.title}</p>
                <p className="text-xs leading-relaxed text-slate-600">
                  {rec.detail}
                </p>
              </div>

              <Button asChild size="sm" variant="outline" className="w-full">
                <Link href={rec.targetHref}>
                  {rec.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
