"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, Sparkles, Volume2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { speakEnglishText } from "@/lib/speech";
import { cn, LEARNING_LEVELS } from "@/lib/utils";
import type { TeachingPhrase } from "@/types";

interface TeachingViewProps {
  phrases: TeachingPhrase[];
}

const PHASES: { id: "all" | TeachingPhrase["phase"]; label: string }[] = [
  { id: "all", label: "Tất cả hoạt động" },
  { id: "warm-up", label: "Mở đầu tiết học" },
  { id: "instruction", label: "Hướng dẫn hoạt động" },
  { id: "explanation", label: "Giải thích kiến thức" },
  { id: "qa", label: "Hỏi đáp & Khích lệ" },
  { id: "wrap-up", label: "Tổng kết & Giao bài" },
];

export function TeachingView({ phrases }: TeachingViewProps) {
  const [selectedPhase, setSelectedPhase] = useState<"all" | TeachingPhrase["phase"]>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      selectedPhase === "all"
        ? phrases
        : phrases.filter((phrase) => phrase.phase === selectedPhase),
    [phrases, selectedPhase]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="English for Teaching"
        description="Bộ mẫu câu đứng lớp thiết thực giúp giáo viên ứng dụng tiếng Anh tự nhiên trong từng hoạt động tiết học."
        action={
          <Button asChild size="sm">
            <Link href="/teaching-assistant">
              <Sparkles className="h-4 w-4" />
              Tạo kịch bản giảng dạy AI
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {PHASES.map((phase) => (
          <button
            key={phase.id}
            type="button"
            onClick={() => setSelectedPhase(phase.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              selectedPhase === phase.id
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"
            )}
          >
            {phase.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((phrase) => {
          const levelMeta = LEARNING_LEVELS[phrase.level];
          const isCopied = copiedId === phrase.id;

          return (
            <Card key={phrase.id} className="flex flex-col justify-between">
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">{phrase.phaseLabel}</Badge>
                  <Badge variant={levelMeta.badgeVariant}>{levelMeta.shortLabel}</Badge>
                </div>

                <div>
                  <p className="text-base font-bold leading-relaxed text-slate-900">
                    {phrase.english}
                  </p>
                  <p className="mt-1 text-xs font-medium text-blue-600">
                    {phrase.phoneticHint}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">{phrase.vietnamese}</p>
                </div>

                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  {phrase.usageNote}
                </p>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => speakEnglishText(phrase.english, { rate: 0.9 })}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Nghe phát âm
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(phrase.id, phrase.english)}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Đã chép
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Sao chép
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
