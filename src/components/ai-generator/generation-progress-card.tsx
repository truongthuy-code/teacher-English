"use client";

import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const AI_GENERATION_STEPS = [
  { id: 0, label: "Đang đọc tài liệu", detail: "Trích xuất ngữ cảnh, tiêu đề và từ khóa nguồn" },
  { id: 1, label: "Đang phân tích bài học", detail: "Xác định kiến thức trọng tâm, thuật ngữ & tình huống lớp học" },
  { id: 2, label: "Đang tạo câu Core", detail: "Xây dựng các mẫu câu ngắn, dễ nhớ cho người mới bắt đầu" },
  { id: 3, label: "Đang tạo mở rộng", detail: "Phát triển câu Expansion 1, 2 và 3 theo mục tiêu đã chọn" },
  { id: 4, label: "Đang kiểm tra nội dung", detail: "Kiểm tra JSON schema, độ chính xác thuật ngữ & loại câu trùng lặp" },
] as const;

interface GenerationProgressCardProps {
  currentStepIndex: number;
}

export function GenerationProgressCard({
  currentStepIndex,
}: GenerationProgressCardProps) {
  const percent = Math.min(
    95,
    Math.round(((currentStepIndex + 1) / AI_GENERATION_STEPS.length) * 95)
  );

  return (
    <Card className="border-blue-200 bg-blue-50/40">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <p className="text-sm font-bold text-slate-900">
              AI đang xử lý bài học của bạn...
            </p>
          </div>
          <span className="text-xs font-semibold text-blue-700">{percent}%</span>
        </div>

        <Progress value={percent} />

        <div className="grid gap-2 sm:grid-cols-5">
          {AI_GENERATION_STEPS.map((step) => {
            const isDone = step.id < currentStepIndex;
            const isActive = step.id === currentStepIndex;

            return (
              <div
                key={step.id}
                className={cn(
                  "rounded-xl border p-3 transition-all",
                  isActive
                    ? "border-blue-600 bg-white shadow-sm"
                    : isDone
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-slate-200/70 bg-white/60 opacity-70"
                )}
              >
                <div className="flex items-center gap-1.5">
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : isActive ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <span className="text-xs font-semibold text-slate-900">
                    {step.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  {step.detail}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
