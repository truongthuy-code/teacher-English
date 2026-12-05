"use client";

import {
  AudioLines,
  BookOpen,
  CheckCircle2,
  Info,
  Lightbulb,
  MessageSquareText,
  Sparkles,
  Turtle,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { audioService } from "@/services/audio/audio-service";
import type { SpeakingAiFeedback, SpeakingFeedbackSection } from "@/types";

interface AiFeedbackPanelProps {
  feedback: SpeakingAiFeedback;
  preferredLang?: string;
}

function MetricBlock({
  title,
  section,
}: {
  title: string;
  section: SpeakingFeedbackSection;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-900">{title}</p>
        <Badge
          variant={
            section.score >= 85
              ? "success"
              : section.score >= 70
                ? "core"
                : "warning"
          }
        >
          {Math.round(section.score)}/100
        </Badge>
      </div>
      <Progress value={section.score} />
      <p className="text-xs leading-relaxed text-slate-700">{section.summary}</p>
      {section.issues.length > 0 ? (
        <ul className="space-y-1 text-xs text-amber-800">
          {section.issues.map((issue, idx) => (
            <li key={idx} className="flex items-start gap-1.5">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span>{issue}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {section.tips.length > 0 ? (
        <p className="text-[11px] font-medium text-blue-700">
          Gợi ý: {section.tips[0]}
        </p>
      ) : null}
    </div>
  );
}

export function AiFeedbackPanel({
  feedback,
  preferredLang = "en-US",
}: AiFeedbackPanelProps) {
  const speakSuggestion = (text: string, slow = false) => {
    if (slow) {
      audioService.playSlow(text, { lang: preferredLang });
    } else {
      audioService.playNormal(text, { lang: preferredLang });
    }
  };

  const suggestedLevels = [
    {
      key: "simple",
      badge: "Simple (Đơn giản)",
      variant: "core" as const,
      text: feedback.suggestedAnswers.simple,
    },
    {
      key: "natural",
      badge: "Natural (Tự nhiên)",
      variant: "expansion1" as const,
      text: feedback.suggestedAnswers.natural,
    },
    {
      key: "professional",
      badge: "Professional (Chuyên nghiệp)",
      variant: "expansion3" as const,
      text: feedback.suggestedAnswers.professional,
    },
  ];

  const pron = feedback.pronunciation;

  return (
    <Card className="border-blue-200/80 bg-blue-50/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-blue-600" />
          Nhận xét & Gợi ý cải thiện từ AI
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Warm Encouragement + Vietnamese Explanation */}
        <div className="space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-xs leading-relaxed text-emerald-950">
          <p className="flex items-start gap-2 font-semibold">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback.encouragementVi}</span>
          </p>
          <p className="pl-6 text-slate-700">{feedback.vietnameseExplanation}</p>
        </div>

        {/* 3-Level Suggested Answers (Simple / Natural / Professional) */}
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <Lightbulb className="h-3.5 w-3.5 text-blue-600" />
            Câu gợi ý viết lại theo 3 cấp độ (Nhấn để nghe mẫu)
          </p>

          <div className="space-y-2">
            {suggestedLevels.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-slate-200/80 bg-white p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={item.variant}>{item.badge}</Badge>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => speakSuggestion(item.text, false)}
                      className="h-7 px-2 text-xs text-blue-700"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => speakSuggestion(item.text, true)}
                      className="h-7 px-2 text-xs text-slate-600"
                    >
                      <Turtle className="h-3.5 w-3.5" />
                      Chậm
                    </Button>
                  </div>
                </div>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-900">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 5 Core Feedback Dimensions */}
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <MessageSquareText className="h-3.5 w-3.5 text-blue-600" />
            Phân tích 5 tiêu chí chuyên môn
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <MetricBlock title="Grammar (Ngữ pháp)" section={feedback.grammar} />
            <MetricBlock title="Vocabulary (Từ vựng)" section={feedback.vocabulary} />
            <MetricBlock title="Naturalness (Tự nhiên)" section={feedback.naturalness} />
            <MetricBlock title="Clarity (Dễ hiểu)" section={feedback.clarity} />
            <div className="sm:col-span-2">
              <MetricBlock
                title="Subject Accuracy (Chính xác chuyên môn)"
                section={feedback.subjectAccuracy}
              />
            </div>
          </div>
        </div>

        {/* Pronunciation & Delivery (with honest STT-only disclaimer) */}
        <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-800">
              <AudioLines className="h-3.5 w-3.5 text-blue-600" />
              Đánh giá phát âm & độ trôi chảy (Ước lượng)
            </p>
            {pron.fluency.wordsPerMinute ? (
              <Badge variant="outline">
                ~{pron.fluency.wordsPerMinute} từ/phút
              </Badge>
            ) : null}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] leading-relaxed text-amber-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{pron.disclaimer}</span>
          </div>

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="font-semibold text-slate-800">
                Pronunciation:{" "}
                <span className="text-blue-700">
                  {pron.pronunciation.score !== null
                    ? `${pron.pronunciation.score}/100`
                    : "Chưa đo (nhập chữ)"}
                </span>
              </p>
              <p className="mt-0.5 text-slate-600">{pron.pronunciation.note}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="font-semibold text-slate-800">
                Fluency:{" "}
                <span className="text-blue-700">
                  {pron.fluency.score !== null
                    ? `${pron.fluency.score}/100`
                    : "Cần ghi âm"}
                </span>
              </p>
              <p className="mt-0.5 text-slate-600">{pron.fluency.note}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="font-semibold text-slate-800">
                Intelligibility:{" "}
                <span className="text-blue-700">
                  {pron.intelligibility.score !== null
                    ? `${pron.intelligibility.score}%`
                    : "Ước lượng qua chữ"}
                </span>
              </p>
              <p className="mt-0.5 text-slate-600">{pron.intelligibility.note}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="font-semibold text-slate-800">Stress & Pauses</p>
              <p className="mt-0.5 text-slate-600">{pron.stress.note}</p>
              <p className="mt-1 text-slate-500">{pron.pauses.note}</p>
            </div>
          </div>

          {pron.stress.keyWords.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <BookOpen className="h-3 w-3" />
                Nhấn từ nghe trọng âm:
              </span>
              {pron.stress.keyWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => speakSuggestion(word, true)}
                  className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                >
                  {word}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
