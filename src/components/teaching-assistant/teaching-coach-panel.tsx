"use client";

import { useMemo, useState } from "react";
import {
  AudioLines,
  CheckCircle2,
  Gauge,
  Info,
  Lightbulb,
  Sparkles,
  Volume2,
} from "lucide-react";
import { VoiceRecorderPanel } from "@/components/speaking/voice-recorder-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ErrorBanner } from "@/components/ui/state-banner";
import { TEACHING_SCRIPT_SECTIONS } from "@/lib/ai/teaching-script/schemas";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type {
  TeachingCoachFeedback,
  TeachingScriptRecord,
  TeachingScriptSectionId,
} from "@/types";

interface TeachingCoachPanelProps {
  script: TeachingScriptRecord;
  lessonKeywords: string[];
  preferredLang?: string;
}

export function TeachingCoachPanel({
  script,
  lessonKeywords,
  preferredLang = "en-US",
}: TeachingCoachPanelProps) {
  const [practiceMode, setPracticeMode] = useState<
    "read-script" | "free-teaching"
  >("read-script");
  const [selectedSection, setSelectedSection] = useState<
    TeachingScriptSectionId | "full"
  >("explanation");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<TeachingCoachFeedback | null>(null);

  const referenceScriptText = useMemo(() => {
    if (practiceMode === "free-teaching") return "";
    const targetLines =
      selectedSection === "full"
        ? script.lines.slice(0, 6)
        : script.lines.filter((l) => l.section === selectedSection);
    return targetLines.map((l) => l.english).join(" ");
  }, [practiceMode, selectedSection, script.lines]);

  const handleSubmitPractice = async (payload: {
    text: string;
    inputMethod: "voice" | "text";
    durationSeconds: number;
  }) => {
    setCoachError(null);
    setIsEvaluating(true);

    try {
      const res = await fetch("/api/teaching-scripts/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptTitle: script.title,
          subjectName: script.subjectName,
          lessonTitle: script.lessonTitle,
          scriptLevel: script.scriptLevel,
          practiceMode,
          referenceScriptText,
          keywords: lessonKeywords,
          transcript: payload.text,
          inputMethod: payload.inputMethod,
          durationSeconds: payload.durationSeconds,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        feedback?: TeachingCoachFeedback;
      };

      if (!res.ok || !data.ok || !data.feedback) {
        throw new Error(
          data.error ?? "Không nhận được phản hồi từ AI Teaching Coach."
        );
      }

      setFeedback(data.feedback);
    } catch (err) {
      setCoachError(
        err instanceof Error ? err.message : "Lỗi khi chấm phần tập giảng."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode & Target Section Selector */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-blue-600" />
            AI Teaching Coach — Thực hành giảng bài & Nhận xét 6 tiêu chí
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPracticeMode("read-script")}
              className={cn(
                "rounded-xl border p-3.5 text-left transition-all",
                practiceMode === "read-script"
                  ? "border-blue-600 bg-blue-50/70"
                  : "border-slate-200 bg-white hover:border-blue-200"
              )}
            >
              <p className="text-xs font-bold text-slate-900">
                1. Thực hành đọc kịch bản
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Đọc theo một phần kịch bản (hoặc toàn bài) để AI đo độ khớp, tốc độ và sự tự nhiên.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPracticeMode("free-teaching")}
              className={cn(
                "rounded-xl border p-3.5 text-left transition-all",
                practiceMode === "free-teaching"
                  ? "border-blue-600 bg-blue-50/70"
                  : "border-slate-200 bg-white hover:border-blue-200"
              )}
            >
              <p className="text-xs font-bold text-slate-900">
                2. Giảng tự do theo giáo án
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Tự diễn đạt kiến thức bài học theo cách của bạn — AI chấm nội dung, ngôn ngữ và độ dễ hiểu.
              </p>
            </button>
          </div>

          {practiceMode === "read-script" ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="coach-section"
                  className="text-xs font-medium text-slate-700"
                >
                  Chọn phần kịch bản để tập đọc
                </label>
                {referenceScriptText ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() =>
                      audioService.playNormal(referenceScriptText, {
                        lang: preferredLang,
                      })
                    }
                  >
                    <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                    Nghe mẫu đoạn này
                  </Button>
                ) : null}
              </div>

              <select
                id="coach-section"
                value={selectedSection}
                onChange={(e) =>
                  setSelectedSection(
                    e.target.value as TeachingScriptSectionId | "full"
                  )
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900"
              >
                {TEACHING_SCRIPT_SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} — {s.vietnameseLabel}
                  </option>
                ))}
                <option value="full">Đoạn tổng hợp (6 câu đầu kịch bản)</option>
              </select>

              {referenceScriptText ? (
                <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                    Đoạn kịch bản mẫu để thực hành đọc
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-900">
                    {referenceScriptText}
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700">
              <strong>Nhiệm vụ giảng tự do:</strong> Hãy thử giảng đoạn kiến thức cốt lõi của bài{" "}
              <span className="font-semibold text-blue-700">
                “{script.lessonTitle}”
              </span>{" "}
              trong 30–60 giây bằng giọng tự nhiên nhất của bạn.
            </div>
          )}
        </CardContent>
      </Card>

      {coachError ? (
        <ErrorBanner title="Không thể đánh giá phần tập giảng" description={coachError} />
      ) : null}

      {/* Voice Recorder / Transcript Input */}
      <VoiceRecorderPanel
        lang={preferredLang}
        isSubmitting={isEvaluating}
        quickStarterPhrase={referenceScriptText || undefined}
        placeholder="Nhấn nút Micro để tập đọc kịch bản hoặc giảng tự do, sau đó gửi AI Teaching Coach nhận xét..."
        onSubmitTurn={(payload) => void handleSubmitPractice(payload)}
      />

      {/* 6-Dimension AI Teaching Coach Feedback */}
      {feedback ? (
        <Card className="border-blue-200/80 bg-blue-50/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Phản hồi chi tiết từ AI Teaching Coach
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs font-medium text-emerald-950">
              {feedback.encouragementVi}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {/* 1. Nội dung */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    1. Nội dung chuyên môn
                  </span>
                  <Badge variant="core">{feedback.content.score}/100</Badge>
                </div>
                <Progress value={feedback.content.score} />
                <p className="text-xs font-medium text-slate-800">
                  {feedback.content.summary}
                </p>
                <p className="text-[11px] text-slate-500">
                  {feedback.content.note}
                </p>
              </div>

              {/* 2. Ngôn ngữ */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    2. Ngôn ngữ lớp học
                  </span>
                  <Badge variant="core">{feedback.language.score}/100</Badge>
                </div>
                <Progress value={feedback.language.score} />
                <p className="text-xs font-medium text-slate-800">
                  {feedback.language.summary}
                </p>
                <p className="text-[11px] text-slate-500">
                  {feedback.language.note}
                </p>
              </div>

              {/* 3. Mức độ dễ hiểu */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    3. Mức độ dễ hiểu
                  </span>
                  <Badge variant="success">{feedback.clarity.score}/100</Badge>
                </div>
                <Progress value={feedback.clarity.score} />
                <p className="text-xs font-medium text-slate-800">
                  {feedback.clarity.summary}
                </p>
                <p className="text-[11px] text-slate-500">
                  {feedback.clarity.note}
                </p>
              </div>

              {/* 4. Phát âm */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:col-span-2 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <AudioLines className="h-3.5 w-3.5 text-blue-600" />
                    4. Phát âm (Ước lượng)
                  </span>
                  <Badge variant="outline">
                    {feedback.pronunciation.score !== null
                      ? `${feedback.pronunciation.score}/100`
                      : "Cần ghi âm"}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-slate-800">
                  {feedback.pronunciation.summary}
                </p>
                <p className="text-[11px] text-slate-600">
                  {feedback.pronunciation.note}
                </p>
                <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-900">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{feedback.pronunciation.disclaimer}</span>
                </p>
              </div>

              {/* 5. Tốc độ */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Gauge className="h-3.5 w-3.5 text-blue-600" />
                    5. Tốc độ giảng
                  </span>
                  <Badge variant="outline">
                    {feedback.pacing.wordsPerMinute !== null
                      ? `${feedback.pacing.wordsPerMinute} từ/phút`
                      : "Chưa đo"}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-slate-800">
                  {feedback.pacing.summary}
                </p>
                <p className="text-[11px] text-slate-500">
                  {feedback.pacing.note}
                </p>
              </div>
            </div>

            {/* 6. Đề xuất cải thiện + Câu giảng mẫu mượt hơn */}
            <div className="space-y-3 rounded-xl border border-blue-200/80 bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800">
                <Lightbulb className="h-3.5 w-3.5 text-blue-600" />
                6. Đề xuất cải thiện
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {feedback.improvements.map((imp, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl bg-blue-50/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-blue-700">
                    Gợi ý câu giảng mượt mà hơn
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs text-blue-700"
                    onClick={() =>
                      audioService.playNormal(feedback.polishedSuggestion, {
                        lang: preferredLang,
                      })
                    }
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe câu gợi ý
                  </Button>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {feedback.polishedSuggestion}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
