"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { speakEnglishText } from "@/lib/speech";
import { cn, LEARNING_LEVELS, LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type { LearningLevel } from "@/types";

const HERO_PREVIEW_SENTENCES: Record<
  LearningLevel,
  { english: string; vietnamese: string; phonetic: string; context: string }
> = {
  CORE: {
    english: "Today we learn about loops in Python.",
    vietnamese: "Hôm nay chúng ta học về vòng lặp trong Python.",
    phonetic: "/təˈdeɪ wiː lɜːrn əˈbaʊt luːps ɪn ˈpaɪθɒn/",
    context: "Câu nền tảng ngắn gọn — dễ nói ngay cả khi mới bắt đầu lại.",
  },
  EXPANSION_1: {
    english: "We use a for loop when we know the number of steps.",
    vietnamese: "Chúng ta dùng vòng lặp for khi biết trước số bước lặp.",
    phonetic: "/wiː juːz ə fɔːr luːp wen wiː noʊ ðə ˈnʌmbər əv steps/",
    context: "Mở rộng giải thích khái niệm đơn giản trong tiết học.",
  },
  EXPANSION_2: {
    english:
      "If the stopping condition is never met, the program enters an infinite loop.",
    vietnamese:
      "Nếu điều kiện dừng không bao giờ đạt được, chương trình sẽ rơi vào vòng lặp vô hạn.",
    phonetic: "/ɪf ðə ˈstɒpɪŋ kənˈdɪʃən ɪz ˈnevər met.../",
    context: "Diễn đạt chuyên môn sâu hơn khi hướng dẫn bài tập thực hành.",
  },
  EXPANSION_3: {
    english:
      "Choosing an appropriate iterative structure significantly improves both readability and algorithmic efficiency.",
    vietnamese:
      "Lựa chọn cấu trúc lặp phù hợp giúp cải thiện đáng kể cả tính dễ đọc lẫn hiệu năng thuật toán.",
    phonetic: "/ˈtʃuːzɪŋ ən əˈproʊpriət ˈɪtərətɪv ˈstrʌktʃər.../",
    context: "Ngôn ngữ học thuật dùng cho báo cáo chuyên đề và hội thảo.",
  },
};

export function HeroSection() {
  const [selectedLevel, setSelectedLevel] = useState<LearningLevel>("CORE");
  const [speaking, setSpeaking] = useState(false);

  const activePreview = HERO_PREVIEW_SENTENCES[selectedLevel];
  const levelMeta = LEARNING_LEVELS[selectedLevel];

  const handleListen = () => {
    speakEnglishText(activePreview.english, {
      rate: 0.9,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-blue-50/70 via-white to-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <Badge variant="default" className="gap-1.5 px-3 py-1 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            Nền tảng học tiếng Anh chuyên môn bằng AI cho giáo viên
          </Badge>

          <div className="space-y-3">
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              Teach Your Subject. Learn English with AI.
            </p>
            <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Học tiếng Anh từ chính{" "}
              <span className="text-blue-600">giáo án & môn học</span> bạn đang giảng dạy
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Tải lên giáo án PDF, Word hoặc PowerPoint của môn Tin học, Toán, Vật lí, Ngữ văn...
              AI tự động chuyển hóa thành bài học tiếng Anh 4 cấp độ — nhẹ nhàng, dễ hiểu ngay cả
              khi bạn bắt đầu lại từ đầu.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/dashboard">
                Bắt đầu học ngay
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link href="/learning">Xem bài học mẫu 4 cấp độ</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-2 text-sm text-slate-600 sm:grid-cols-2">
            {[
              "Không áp lực, phù hợp giáo viên mất gốc",
              "Học đúng từ vựng môn mình giảng dạy",
              "Lộ trình 4 cấp độ CORE → EXPANSION 3",
              "Luyện nghe – nói ngắn gọn mỗi ngày 15 phút",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive 4-level lesson preview card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-lg shadow-blue-950/[0.04] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Giáo án đã phân tích • Tin học 10
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    Bai12_VongLapPython.docx
                  </p>
                </div>
              </div>
              <Badge variant="success">AI đã tạo 4 cấp độ</Badge>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {LEARNING_LEVEL_ORDER.map((lvl) => {
                const isActive = lvl === selectedLevel;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all",
                      isActive
                        ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-200 hover:bg-blue-50/60"
                    )}
                  >
                    {LEARNING_LEVELS[lvl].shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
                <span className="text-xs text-slate-500">{levelMeta.vietnameseTitle}</span>
              </div>

              <p className="mt-3 text-lg font-semibold leading-relaxed text-slate-900">
                {activePreview.english}
              </p>
              <p className="mt-1 text-xs font-medium text-blue-600">
                {activePreview.phonetic}
              </p>
              <p className="mt-2.5 text-sm text-slate-600">{activePreview.vietnamese}</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3">
                <p className="text-xs text-slate-500">{activePreview.context}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleListen}
                  className="shrink-0"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {speaking ? "Đang đọc..." : "Nghe phát âm"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
