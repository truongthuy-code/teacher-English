"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SuccessBanner } from "@/components/ui/state-banner";
import { speakEnglishText } from "@/lib/speech";
import { cn, LEARNING_LEVELS } from "@/lib/utils";
import type { SpeakingPrompt } from "@/types";

interface SpeakingViewProps {
  prompts: SpeakingPrompt[];
  initialPromptId?: string;
}

export function SpeakingView({ prompts, initialPromptId }: SpeakingViewProps) {
  const validPromptId =
    initialPromptId && prompts.some((p) => p.id === initialPromptId)
      ? initialPromptId
      : (prompts[0]?.id ?? "");

  const [selectedId, setSelectedId] = useState(validPromptId);
  const [isRecording, setIsRecording] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [feedbackScore, setFeedbackScore] = useState<number | null>(null);
  const [isListeningModel, setIsListeningModel] = useState(false);

  const activePrompt =
    prompts.find((item) => item.id === selectedId) ?? prompts[0];
  const levelMeta = LEARNING_LEVELS[activePrompt.level];

  const handleSelectPrompt = (id: string) => {
    setSelectedId(id);
    setIsRecording(false);
    setFeedbackScore(null);
  };

  const handlePlaySample = (slow = false) => {
    speakEnglishText(activePrompt.sampleAnswerEnglish, {
      rate: slow ? 0.72 : 0.92,
      onStart: () => setIsListeningModel(true),
      onEnd: () => setIsListeningModel(false),
      onError: () => setIsListeningModel(false),
    });
  };

  const handleTogglePractice = () => {
    if (isRecording) {
      setIsRecording(false);
      const demoScore = 88;
      setFeedbackScore(demoScore);
      setCompletedIds((prev) =>
        prev.includes(activePrompt.id) ? prev : [...prev, activePrompt.id]
      );
      return;
    }

    setFeedbackScore(null);
    setIsRecording(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Luyện nói với AI"
        description="Thực hành nói từng câu ngắn theo tình huống lớp học. Không chấm gắt, tập trung giúp bạn mở lời tự tin."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Scenario list */}
        <div className="space-y-3 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Tình huống giảng dạy ({prompts.length})
          </p>
          <div className="space-y-2.5">
            {prompts.map((prompt) => {
              const active = prompt.id === activePrompt.id;
              const done = completedIds.includes(prompt.id);
              const meta = LEARNING_LEVELS[prompt.level];

              return (
                <button
                  key={prompt.id}
                  type="button"
                  onClick={() => handleSelectPrompt(prompt.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition-all",
                    active
                      ? "border-blue-600 bg-blue-50/70 shadow-sm"
                      : "border-slate-200 bg-white hover:border-blue-200"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={meta.badgeVariant}>{meta.shortLabel}</Badge>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        ~{prompt.estimatedSeconds}s
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {prompt.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {prompt.subjectName}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active speaking studio */}
        <div className="space-y-4 lg:col-span-8">
          <Card className="border-blue-100">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
                  <Badge variant="outline">{activePrompt.subjectName}</Badge>
                </div>
                <span className="text-xs text-slate-500">
                  Thời lượng gợi ý: ~{activePrompt.estimatedSeconds} giây
                </span>
              </div>
              <CardTitle className="pt-1 text-lg">{activePrompt.title}</CardTitle>
              <CardDescription>{activePrompt.scenario}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Ý cần diễn đạt (Tiếng Việt)
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  “{activePrompt.teacherCueVietnamese}”
                </p>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Câu mẫu tiếng Anh gợi ý
                </p>
                <p className="mt-2 text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
                  {activePrompt.sampleAnswerEnglish}
                </p>
                <p className="mt-1.5 text-xs font-medium text-blue-700">
                  {activePrompt.phoneticGuide}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handlePlaySample(false)}
                  >
                    <Volume2 className="h-4 w-4" />
                    {isListeningModel ? "Đang phát mẫu..." : "Nghe câu mẫu"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePlaySample(true)}
                  >
                    <Volume2 className="h-4 w-4 text-blue-600" />
                    Nghe chậm từng cụm
                  </Button>
                </div>
              </div>

              {/* Microphone / Practice Control */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center">
                <button
                  type="button"
                  onClick={handleTogglePractice}
                  className={cn(
                    "flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200",
                    isRecording
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-blue-600 hover:bg-blue-700"
                  )}
                  aria-label={isRecording ? "Dừng luyện nói" : "Bắt đầu luyện nói"}
                >
                  {isRecording ? (
                    <Square className="h-6 w-6 fill-white" />
                  ) : (
                    <Mic className="h-7 w-7" />
                  )}
                </button>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {isRecording
                    ? "Đang lắng nghe... Hãy đọc chậm và nhấn nút đỏ khi nói xong"
                    : "Nhấn nút micro để bắt đầu luyện đọc câu trên"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Giai đoạn 1 mô phỏng phản hồi tức thì • Phân tích phát âm AI bằng giọng nói thật sẽ kết nối ở giai đoạn sau
                </p>
              </div>

              {feedbackScore !== null ? (
                <SuccessBanner
                  title={`Rất tốt! Độ rõ ràng ước tính: ${feedbackScore}/100 (Chế độ Demo)`}
                  description="Nhịp đọc ổn định và dễ nghe. Hãy thử nói lại thêm 1 lần nữa mà không nhìn phiên âm nhé."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFeedbackScore(null)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Luyện lại
                    </Button>
                  }
                />
              ) : null}

              <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  Gợi ý phát âm & ngắt nhịp từ AI
                </p>
                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-600">
                  {activePrompt.keyTips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
