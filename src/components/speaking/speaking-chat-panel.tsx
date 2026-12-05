"use client";

import { useState } from "react";
import {
  Bot,
  Eye,
  EyeOff,
  Mic,
  Sparkles,
  Turtle,
  User,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type { SpeakingMessageItem } from "@/types";

interface SpeakingChatPanelProps {
  messages: SpeakingMessageItem[];
  preferredLang?: string;
  autoShowViHelper?: boolean;
  selectedFeedbackMessageId: string | null;
  onSelectFeedbackMessage: (messageId: string) => void;
}

export function SpeakingChatPanel({
  messages,
  preferredLang = "en-US",
  autoShowViHelper = true,
  selectedFeedbackMessageId,
  onSelectFeedbackMessage,
}: SpeakingChatPanelProps) {
  const [hiddenViIds, setHiddenViIds] = useState<string[]>([]);
  const [shownViIds, setShownViIds] = useState<string[]>([]);

  const isViVisible = (id: string) => {
    if (autoShowViHelper) return !hiddenViIds.includes(id);
    return shownViIds.includes(id);
  };

  const toggleVi = (id: string) => {
    if (autoShowViHelper) {
      setHiddenViIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else {
      setShownViIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    }
  };

  const playMessage = (text: string, speed: number) => {
    audioService.play(text, { lang: preferredLang, rate: speed });
  };

  return (
    <div className="space-y-3">
      {messages.map((msg) => {
        const isAi = msg.role === "ai";
        const viVisible = isViVisible(msg.id);
        const isSelectedFeedback = selectedFeedbackMessageId === msg.id;

        return (
          <div
            key={msg.id}
            className={cn(
              "flex gap-2.5",
              isAi ? "justify-start" : "justify-end"
            )}
          >
            {isAi ? (
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                <Bot className="h-4 w-4" />
              </div>
            ) : null}

            <div
              className={cn(
                "max-w-[88%] space-y-2 rounded-2xl border px-4 py-3 sm:max-w-[80%]",
                isAi
                  ? "border-blue-100 bg-white text-slate-900 shadow-sm"
                  : "border-blue-600 bg-blue-600 text-white"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span
                  className={cn(
                    "font-semibold",
                    isAi ? "text-blue-700" : "text-blue-100"
                  )}
                >
                  {msg.speakerLabel}
                </span>
                {!isAi && msg.inputMethod ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-white">
                    {msg.inputMethod === "voice" ? (
                      <>
                        <Mic className="h-2.5 w-2.5" />
                        Giọng nói
                        {msg.durationSeconds ? ` (${msg.durationSeconds}s)` : ""}
                      </>
                    ) : (
                      "Văn bản"
                    )}
                  </span>
                ) : null}
              </div>

              <p className="text-sm font-medium leading-relaxed sm:text-[15px]">
                {msg.text}
              </p>

              {/* AI helper translation & audio playback controls */}
              {isAi ? (
                <div className="space-y-2 pt-1">
                  {msg.vietnameseHelper && viVisible ? (
                    <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                      {msg.vietnameseHelper}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        playMessage(msg.text, msg.suggestedSpeed ?? 0.9)
                      }
                      className="h-7 px-2 text-[11px]"
                    >
                      <Volume2 className="h-3 w-3 text-blue-600" />
                      Nghe AI
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => playMessage(msg.text, 0.72)}
                      className="h-7 px-2 text-[11px] text-slate-600"
                    >
                      <Turtle className="h-3 w-3" />
                      Chậm (0.7x)
                    </Button>
                    {msg.vietnameseHelper ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleVi(msg.id)}
                        className="h-7 px-2 text-[11px] text-slate-600"
                      >
                        {viVisible ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            Ẩn dịch
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            Dịch tiếng Việt
                          </>
                        )}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : msg.feedback ? (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectFeedbackMessage(msg.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      isSelectedFeedback
                        ? "bg-white text-blue-700"
                        : "bg-white/15 text-white hover:bg-white/25"
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    {isSelectedFeedback ? "Đang xem nhận xét" : "Xem nhận xét AI"}
                  </button>
                </div>
              ) : null}
            </div>

            {!isAi ? (
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                <User className="h-4 w-4" />
              </div>
            ) : null}
          </div>
        );
      })}

      {messages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          Chưa có tin nhắn nào trong phiên này. Hãy nhấn Micro hoặc gõ câu tiếng Anh để bắt đầu!
        </div>
      ) : null}
    </div>
  );
}

export function SpeakingModeStatusBadge({
  mode,
}: {
  mode: "ai" | "demo";
}) {
  return (
    <Badge variant={mode === "ai" ? "success" : "warning"}>
      {mode === "ai"
        ? "AI Speaking đang hoạt động"
        : "Chế độ Demo minh họa (Chưa cấu hình AI API key)"}
    </Badge>
  );
}
