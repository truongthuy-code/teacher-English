"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Presentation,
  Turtle,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TEACHING_SECTION_MAP } from "@/lib/ai/teaching-script/schemas";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type { TeachingScriptRecord, TeachingSlideBlock } from "@/types";

interface SlidePresentationPanelProps {
  script: TeachingScriptRecord;
  preferredLang?: string;
}

export function SlidePresentationPanel({
  script,
  preferredLang = "en-US",
}: SlidePresentationPanelProps) {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const slides: TeachingSlideBlock[] =
    script.slides.length > 0
      ? script.slides
      : [
          {
            slideNumber: 1,
            slideTitle: `Slide 1: Opening & Introduction — ${script.lessonTitle}`,
            sourceSlideSummary: "Giới thiệu mục tiêu bài học và khởi động lớp.",
            sections: ["opening", "warm_up", "introduction"],
          },
          {
            slideNumber: 2,
            slideTitle: "Slide 2: Explain the Concept",
            sourceSlideSummary: "Ôn bài cũ và giải thích khái niệm trọng tâm.",
            sections: ["review", "explanation"],
          },
          {
            slideNumber: 3,
            slideTitle: "Slide 3: Ask Students",
            sourceSlideSummary: "Đặt câu hỏi tương tác và phản hồi học sinh.",
            sections: ["questions", "classroom_interaction"],
          },
          {
            slideNumber: 4,
            slideTitle: "Slide 4: Group Activity",
            sourceSlideSummary: "Chuyển tiếp hoạt động nhóm và kiểm tra nhanh.",
            sections: ["transition", "instructions", "assessment"],
          },
          {
            slideNumber: 5,
            slideTitle: "Slide 5: Summary",
            sourceSlideSummary: "Tổng kết kiến thức và giao bài về nhà.",
            sections: ["summary", "homework"],
          },
        ];

  const safeIdx = Math.min(activeSlideIdx, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIdx];

  const slideLines = script.lines.filter((line) => {
    if (line.slideNumber) return line.slideNumber === currentSlide.slideNumber;
    return currentSlide.sections.includes(line.section);
  });

  const handlePlaySlideScript = () => {
    const combined = slideLines.map((l) => l.english).join(". ");
    if (!combined) return;
    audioService.playNormal(combined, { lang: preferredLang });
  };

  return (
    <div className="space-y-4">
      {/* Slide Navigator Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {slides.map((slide, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={slide.slideNumber}
              type="button"
              onClick={() => setActiveSlideIdx(idx)}
              className={cn(
                "min-w-[160px] shrink-0 rounded-xl border p-3 text-left transition-all",
                active
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
              )}
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span>SLIDE {slide.slideNumber}</span>
                <Presentation className="h-3.5 w-3.5" />
              </div>
              <p
                className={cn(
                  "mt-1 line-clamp-1 text-xs font-semibold",
                  active ? "text-white" : "text-slate-900"
                )}
              >
                {slide.slideTitle.replace(/^Slide \d+:\s*/i, "")}
              </p>
            </button>
          );
        })}
      </div>

      {/* Presenter Slide Canvas + Teacher Script Notes */}
      <Card className="border-blue-200/80 shadow-sm">
        <CardContent className="space-y-5 p-5 sm:p-6">
          {/* Simulated Slide Stage */}
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 via-blue-600 to-blue-700 p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                Slide {currentSlide.slideNumber} / {slides.length} •{" "}
                {script.subjectName}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {currentSlide.sections.map((secId) => (
                  <span
                    key={secId}
                    className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium"
                  >
                    {TEACHING_SECTION_MAP[secId]?.label ?? secId}
                  </span>
                ))}
              </div>
            </div>

            <h3 className="mt-4 text-xl font-bold sm:text-2xl">
              {currentSlide.slideTitle}
            </h3>
            {currentSlide.sourceSlideSummary ? (
              <p className="mt-2 max-w-2xl text-sm text-blue-100">
                {currentSlide.sourceSlideSummary}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handlePlaySlideScript}
                className="bg-white text-blue-700 hover:bg-blue-50"
              >
                <Play className="h-3.5 w-3.5" />
                Nghe toàn bộ lời giảng Slide {currentSlide.slideNumber}
              </Button>
            </div>
          </div>

          {/* Presenter Notes / Lines for this Slide */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Lời giảng tiếng Anh cho Slide {currentSlide.slideNumber} (
              {slideLines.length} câu)
            </p>
            {slideLines.map((line) => (
              <div
                key={line.id}
                className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="core">
                    {TEACHING_SECTION_MAP[line.section]?.label ?? line.section}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 bg-white px-2 text-xs"
                      onClick={() =>
                        audioService.playNormal(line.english, {
                          lang: preferredLang,
                        })
                      }
                    >
                      <Volume2 className="h-3 w-3 text-blue-600" />
                      Nghe
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() =>
                        audioService.playSlow(line.english, {
                          lang: preferredLang,
                        })
                      }
                    >
                      <Turtle className="h-3 w-3" />
                      Chậm
                    </Button>
                  </div>
                </div>

                <p className="text-base font-bold text-slate-900">
                  {line.english}
                </p>
                {line.ipa ? (
                  <p className="text-xs font-medium text-blue-600">{line.ipa}</p>
                ) : null}
                <p className="text-sm text-slate-700">{line.vietnamese}</p>
                <p className="text-xs text-slate-500">
                  Ghi chú đứng lớp: {line.teachingContext}
                </p>
              </div>
            ))}
          </div>

          {/* Slide Navigation Controls */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={safeIdx === 0}
              onClick={() => setActiveSlideIdx((prev) => Math.max(0, prev - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Slide trước
            </Button>
            <span className="text-xs font-semibold text-slate-500">
              Slide {currentSlide.slideNumber} / {slides.length}
            </span>
            <Button
              type="button"
              variant="outline"
              disabled={safeIdx >= slides.length - 1}
              onClick={() =>
                setActiveSlideIdx((prev) =>
                  Math.min(slides.length - 1, prev + 1)
                )
              }
            >
              Slide tiếp theo
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
