"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  HelpCircle,
  Keyboard,
  RefreshCw,
  SkipForward,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SentenceLearningStatus } from "@/types";

interface LearningControlsProps {
  status: SentenceLearningStatus;
  isFavorite: boolean;
  canGoPrev: boolean;
  canGoNext: boolean;
  currentIndex: number;
  totalCount: number;
  onMarkKnown: () => void;
  onMarkNotYet: () => void;
  onMarkReviewDue: () => void;
  onToggleFavorite: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
}

const KEYBOARD_SHORTCUTS = [
  { key: "Space", action: "Phát / Tạm dừng audio" },
  { key: "S", action: "Nghe chậm (0.7x)" },
  { key: "R", action: "Nghe lại câu" },
  { key: "← / →", action: "Câu trước / Câu tiếp" },
  { key: "1", action: "Tôi đã nhớ" },
  { key: "2", action: "Chưa nhớ" },
  { key: "3", action: "Đánh dấu ôn lại" },
  { key: "F", action: "Yêu thích" },
  { key: "V", action: "Bật / tắt nghĩa tiếng Việt" },
  { key: "N", action: "Bỏ qua câu này" },
];

export function LearningControls({
  status,
  isFavorite,
  canGoPrev,
  canGoNext,
  currentIndex,
  totalCount,
  onMarkKnown,
  onMarkNotYet,
  onMarkReviewDue,
  onToggleFavorite,
  onPrev,
  onNext,
  onSkip,
}: LearningControlsProps) {
  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <div className="space-y-3">
      {/* Primary thumb-friendly Learning Status Controls */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Button
          type="button"
          size="lg"
          onClick={onMarkKnown}
          className={cn(
            "h-12 text-sm font-semibold transition-all",
            status === "known"
              ? "bg-emerald-600 text-white hover:bg-emerald-700"
              : "bg-blue-600 text-white hover:bg-blue-700"
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Tôi đã nhớ</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onMarkNotYet}
          className={cn(
            "h-12 text-sm font-semibold transition-all",
            status === "learning"
              ? "border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100"
              : "bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50/60"
          )}
        >
          <HelpCircle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>Chưa nhớ</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onMarkReviewDue}
          className={cn(
            "h-12 text-sm font-semibold transition-all",
            status === "review_due"
              ? "border-blue-500 bg-blue-50 text-blue-800 hover:bg-blue-100"
              : "bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/60"
          )}
        >
          <RefreshCw className="h-4 w-4 shrink-0 text-blue-600" />
          <span>Ôn lại</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onToggleFavorite}
          className={cn(
            "h-12 text-sm font-semibold transition-all",
            isFavorite
              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "bg-white text-slate-700 hover:border-rose-200 hover:bg-rose-50/50"
          )}
        >
          <Heart
            className={cn(
              "h-4 w-4 shrink-0",
              isFavorite ? "fill-rose-500 text-rose-500" : "text-rose-500"
            )}
          />
          <span>{isFavorite ? "Đã thích" : "Yêu thích"}</span>
        </Button>
      </div>

      {/* Navigation row: Prev / Skip / Next */}
      <div className="grid grid-cols-3 gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={!canGoPrev}
          onClick={onPrev}
          className="h-11 bg-white text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="truncate">Câu trước</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="lg"
          disabled={totalCount <= 1}
          onClick={onSkip}
          className="h-11 border border-slate-200/80 bg-slate-50/70 text-sm text-slate-600 hover:bg-slate-100"
        >
          <SkipForward className="h-4 w-4" />
          <span className="truncate">Bỏ qua</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={!canGoNext}
          onClick={onNext}
          className="h-11 bg-white text-sm font-semibold text-blue-700 hover:bg-blue-50"
        >
          <span className="truncate">Câu tiếp</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Progress indicator & Desktop Keyboard Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
        <span>
          Đang ở câu <strong className="text-slate-700">{currentIndex + 1}</strong> /{" "}
          {totalCount}
        </span>

        <button
          type="button"
          onClick={() => setShowShortcuts((prev) => !prev)}
          className="hidden items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 sm:inline-flex"
        >
          <Keyboard className="h-3.5 w-3.5 text-blue-600" />
          {showShortcuts ? "Ẩn phím tắt" : "Phím tắt bàn phím"}
        </button>
      </div>

      {showShortcuts ? (
        <div className="hidden rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 sm:block">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 md:grid-cols-3">
            {KEYBOARD_SHORTCUTS.map((sc) => (
              <div
                key={sc.key}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-slate-600">{sc.action}</span>
                <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 shadow-sm">
                  {sc.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
