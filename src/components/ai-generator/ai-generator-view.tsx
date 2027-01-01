"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  FileText,
  Info,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AI_GENERATION_STEPS,
  GenerationProgressCard,
} from "@/components/ai-generator/generation-progress-card";
import { ReviewItemsWorkspace } from "@/components/ai-generator/review-items-workspace";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/state-banner";
import { ENGLISH_LEVEL_OPTIONS } from "@/config/profile-options";
import type { SafeAiRuntimeInfo } from "@/lib/ai/config";
import {
  AI_GENERATOR_GOALS,
  DEFAULT_LEVEL_COUNTS,
  type AiGenerationResponsePayload,
  type AiGeneratorGoal,
  type AiLearningItem,
} from "@/lib/ai/schemas";
import { cn, LEARNING_LEVELS, LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type { LearningLevel, SentenceItem } from "@/types";

interface AiGeneratorViewProps {
  aiRuntime: SafeAiRuntimeInfo;
  initialSubjectId?: string;
  initialLessonId?: string;
  initialDocumentId?: string;
}

export function AiGeneratorView({
  aiRuntime,
  initialSubjectId,
  initialLessonId,
  initialDocumentId,
}: AiGeneratorViewProps) {
  const {
    teacher,
    subjects,
    lessons,
    documents,
    saveGeneratedSentences,
  } = useDemoStore();

  const initialDoc = documents.find((d) => d.id === initialDocumentId);
  const initialLesson =
    lessons.find((l) => l.id === initialLessonId) ??
    (initialDoc?.lessonId
      ? lessons.find((l) => l.id === initialDoc.lessonId)
      : undefined);

  const defaultSubjectId =
    initialSubjectId ??
    initialLesson?.subjectId ??
    initialDoc?.subjectId ??
    subjects[0]?.id ??
    "sub-informatics";

  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [lessonId, setLessonId] = useState(
    initialLesson?.id ??
      lessons.find((l) => l.subjectId === defaultSubjectId)?.id ??
      lessons[0]?.id ??
      ""
  );
  const [documentId, setDocumentId] = useState(
    initialDoc?.id ??
      documents.find((d) => d.subjectId === defaultSubjectId)?.id ??
      ""
  );
  const [englishLevel, setEnglishLevel] = useState<string>(
    teacher.englishStartLevel || "beginner"
  );
  const [learningGoal, setLearningGoal] = useState<AiGeneratorGoal>("Dạy học");
  const [selectedLevels, setSelectedLevels] = useState<LearningLevel[]>([
    "CORE",
    "EXPANSION_1",
    "EXPANSION_2",
    "EXPANSION_3",
  ]);
  const [levelCounts, setLevelCounts] = useState<Record<LearningLevel, number>>({
    ...DEFAULT_LEVEL_COUNTS,
  });

  // Generation progress & output state
  const [isGenerating, setIsGenerating] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generation, setGeneration] =
    useState<AiGenerationResponsePayload | null>(null);
  const [reviewItems, setReviewItems] = useState<AiLearningItem[]>([]);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [generatingMore, setGeneratingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedLessonHref, setSavedLessonHref] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const stepTimerRef = useRef<number | null>(null);

  const subjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === subjectId),
    [lessons, subjectId]
  );

  const subjectDocuments = useMemo(
    () => documents.filter((d) => d.subjectId === subjectId),
    [documents, subjectId]
  );

  const activeSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const activeLesson =
    lessons.find((l) => l.id === lessonId) ?? subjectLessons[0];
  const activeDocument = documents.find((d) => d.id === documentId);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) window.clearInterval(stepTimerRef.current);
    };
  }, []);

  const toggleLevel = (lvl: LearningLevel) => {
    setSelectedLevels((prev) => {
      if (prev.includes(lvl)) {
        if (prev.length === 1) return prev; // Keep at least 1 level selected
        return prev.filter((item) => item !== lvl);
      }
      return LEARNING_LEVEL_ORDER.filter((l) => prev.includes(l) || l === lvl);
    });
  };

  const applyPreset = (preset: "default" | "compact" | "core-only") => {
    if (preset === "default") {
      setSelectedLevels(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]);
      setLevelCounts({ ...DEFAULT_LEVEL_COUNTS });
    } else if (preset === "compact") {
      setSelectedLevels(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]);
      setLevelCounts({ CORE: 6, EXPANSION_1: 4, EXPANSION_2: 3, EXPANSION_3: 2 });
    } else {
      setSelectedLevels(["CORE"]);
      setLevelCounts((prev) => ({ ...prev, CORE: 10 }));
    }
  };

  const totalRequestedSentences = selectedLevels.reduce(
    (sum, lvl) => sum + (levelCounts[lvl] ?? 0),
    0
  );

  const buildSourceText = (): string => {
    const chunks: string[] = [];
    if (activeDocument?.extractedText) {
      chunks.push(
        `Tài liệu nguồn (${activeDocument.fileName}):\n${activeDocument.extractedText}`
      );
    }
    if (activeLesson) {
      chunks.push(`Bài học: ${activeLesson.title}`);
      if (activeLesson.description) chunks.push(`Mô tả: ${activeLesson.description}`);
      if (activeLesson.objectives.length > 0) {
        chunks.push(`Mục tiêu:\n- ${activeLesson.objectives.join("\n- ")}`);
      }
      if (activeLesson.content) chunks.push(`Nội dung:\n${activeLesson.content}`);
    }
    return chunks.join("\n\n").slice(0, 24_000);
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    setSavedLessonHref(null);
    setSaveError(null);
    setIsGenerating(true);
    setStepIndex(0);

    // Advance progress steps deterministically while server processes
    stepTimerRef.current = window.setInterval(() => {
      setStepIndex((prev) =>
        prev < AI_GENERATION_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 650);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);

    try {
      const sanitizedCounts: Partial<Record<LearningLevel, number>> = {};
      for (const lvl of selectedLevels) {
        const rawCount = Number(levelCounts[lvl] ?? DEFAULT_LEVEL_COUNTS[lvl]);
        sanitizedCounts[lvl] = Math.max(
          1,
          Math.min(25, Number.isFinite(rawCount) ? Math.round(rawCount) : 5)
        );
      }

      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: "generate",
          subjectName: activeSubject?.name ?? "Tin học",
          lessonTitle:
            activeDocument?.title ??
            activeLesson?.title ??
            `Bài học ${activeSubject?.name ?? ""}`,
          sourceReference: (
            activeDocument?.fileName ??
            activeLesson?.title ??
            "Giáo án thủ công"
          ).slice(0, 240),
          sourceText: buildSourceText(),
          englishLevel,
          learningGoal,
          selectedLevels,
          levelCounts: sanitizedCounts,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        result?: AiGenerationResponsePayload;
        error?: string;
        details?: string[];
      };

      if (!res.ok || !data.ok || !data.result) {
        const detailText =
          Array.isArray(data.details) && data.details.length > 0
            ? ` (${data.details.join("; ")})`
            : "";
        throw new Error(
          `${data.error ?? "Không thể tạo bài học tiếng Anh. Vui lòng thử lại."}${detailText}`
        );
      }

      setStepIndex(AI_GENERATION_STEPS.length - 1);
      setGeneration(data.result);
      setReviewItems(data.result.items);
    } catch (err) {
      const message =
        err instanceof Error && err.name === "AbortError"
          ? "Yêu cầu AI quá thời gian chờ (90 giây). Bạn hãy thử chọn ít cấp độ hơn hoặc bấm thử lại."
          : err instanceof Error
            ? err.message
            : "Đã xảy ra lỗi khi tạo bài học bằng AI.";
      setErrorMessage(message);
    } finally {
      window.clearTimeout(timeoutId);
      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      setIsGenerating(false);
    }
  };

  const handleRegenerateItem = async (target: AiLearningItem) => {
    setRegeneratingId(target.id);
    setSaveError(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "regenerate-item",
          subjectName: activeSubject?.name ?? "Tin học",
          lessonTitle:
            generation?.analysis.lesson_title ??
            activeLesson?.title ??
            "Bài học",
          sourceReference: activeDocument?.fileName ?? "Giáo án",
          sourceText: buildSourceText(),
          englishLevel,
          learningGoal,
          level: target.level,
          count: 1,
          existingSentences: reviewItems.map((i) => i.english_sentence),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        items?: AiLearningItem[];
        error?: string;
      };
      if (!res.ok || !json.ok || !json.items?.[0]) {
        throw new Error(json.error ?? "Không thể tạo lại câu này.");
      }
      const replacement = json.items[0];
      setReviewItems((prev) =>
        prev.map((i) =>
          i.id === target.id
            ? { ...replacement, id: target.id, is_favorite: target.is_favorite }
            : i
        )
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Lỗi khi tạo lại câu."
      );
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleGenerateMore = async (level: LearningLevel, count: number) => {
    setGeneratingMore(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate-more",
          subjectName: activeSubject?.name ?? "Tin học",
          lessonTitle:
            generation?.analysis.lesson_title ??
            activeLesson?.title ??
            "Bài học",
          sourceReference: activeDocument?.fileName ?? "Giáo án",
          sourceText: buildSourceText(),
          englishLevel,
          learningGoal,
          level,
          count,
          existingSentences: reviewItems.map((i) => i.english_sentence),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        items?: AiLearningItem[];
        error?: string;
      };
      if (!res.ok || !json.ok || !json.items) {
        throw new Error(json.error ?? "Không thể tạo thêm câu.");
      }
      setReviewItems((prev) => [...prev, ...json.items!]);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Lỗi khi tạo thêm câu."
      );
    } finally {
      setGeneratingMore(false);
    }
  };

  const handleSaveLesson = async () => {
    if (!generation || reviewItems.length === 0) return;
    setSaving(true);
    setSaveError(null);
    setSavedLessonHref(null);

    const targetLessonId = activeLesson?.id ?? lessons[0]?.id ?? "lesson-informatics-01";
    const targetSubjectId = activeSubject?.id ?? "sub-informatics";

    try {
      const res = await fetch("/api/ai/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: targetSubjectId,
          lessonId: targetLessonId,
          documentId: activeDocument?.id,
          mode: generation.mode,
          provider: generation.provider,
          model: generation.model,
          englishLevel,
          learningGoal,
          analysis: generation.analysis,
          qualityReport: generation.qualityReport,
          items: reviewItems,
          sentencePatterns: generation.sentencePatterns,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "Không thể lưu bài học.");
      }

      // Sync directly into the Learning Workspace store so `/learning/[lessonId]` renders every reviewed sentence immediately and survives reload
      const mappedSentences: SentenceItem[] = reviewItems.map((item) => ({
        id: item.id,
        lessonId: targetLessonId,
        subjectId: targetSubjectId,
        level: item.level,
        english: item.english_sentence,
        vietnamese: item.vietnamese_translation,
        phoneticHint: item.ipa,
        teachingContext: item.teaching_context || item.usage_context,
        usageContext: item.usage_context || item.teaching_context,
        sentencePattern: item.sentence_pattern,
        teacherNote: item.teacher_note,
        example: item.example,
        grammarTip: item.grammar_explanation || item.teacher_note,
        keyVocabulary: item.vocabulary.map((v) => ({
          word: v.word,
          phonetic: v.ipa,
          meaning: v.vietnamese_meaning,
          partOfSpeech: v.word_type,
          example: v.example,
        })),
        isLearned: false,
        isBookmarked: item.is_favorite,
      }));

      saveGeneratedSentences(targetLessonId, targetSubjectId, mappedSentences);
      setSavedLessonHref(
        `/learning/${targetLessonId}?level=${selectedLevels[0] ?? "CORE"}`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi lưu bài học."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Lesson Generator"
        description="Chọn tài liệu hoặc bài học, tùy chỉnh trình độ, mục tiêu và số câu từng cấp độ để AI tạo bài học tiếng Anh chuyên môn."
        action={
          <Badge variant={aiRuntime.configured ? "success" : "warning"}>
            {aiRuntime.configured ? (
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                AI thật: {aiRuntime.provider} ({aiRuntime.model})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Info className="h-3.5 w-3.5" />
                Chế độ Demo minh họa (Chưa có AI API key)
              </span>
            )}
          </Badge>
        }
      />

      {!aiRuntime.configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950">
          <p className="font-semibold">
            Chưa cấu hình AI API key trên server — Đang chạy Chế độ Demo minh họa
          </p>
          <p className="mt-1 text-amber-900/90">
            Để gọi AI thật (Google Gemini qua{" "}
            <code className="rounded bg-amber-100 px-1">@google/genai</code> hoặc OpenAI), thêm{" "}
            <code className="rounded bg-amber-100 px-1">GEMINI_API_KEY</code> (hoặc{" "}
            <code className="rounded bg-amber-100 px-1">AI_API_KEY</code>) vào tệp{" "}
            <code className="rounded bg-amber-100 px-1">.env.local</code> theo hướng dẫn trong README. Ở chế độ Demo, bạn vẫn có thể thử đầy đủ cấu hình, kiểm duyệt, chỉnh sửa và lưu bài học.
          </p>
        </div>
      ) : null}

      {/* Settings Form */}
      <Card className="border-blue-200/80">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Thiết lập tạo bài học tiếng Anh bằng AI
          </CardTitle>
          <CardDescription>
            Bạn có thể chọn tạo cả 4 cấp độ hoặc chỉ tạo riêng từng cấp độ để tiết kiệm chi phí AI
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Source selectors */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="gen-subject"
                className="text-xs font-medium text-slate-700"
              >
                Môn học
              </label>
              <select
                id="gen-subject"
                value={subjectId}
                onChange={(e) => {
                  const nextSub = e.target.value;
                  setSubjectId(nextSub);
                  const firstLes = lessons.find((l) => l.subjectId === nextSub);
                  const firstDoc = documents.find((d) => d.subjectId === nextSub);
                  setLessonId(firstLes?.id ?? "");
                  setDocumentId(firstDoc?.id ?? "");
                }}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="gen-lesson"
                className="text-xs font-medium text-slate-700"
              >
                Bài học
              </label>
              <select
                id="gen-lesson"
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="">-- Tự tạo từ tài liệu --</option>
                {subjectLessons.map((les) => (
                  <option key={les.id} value={les.id}>
                    {les.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="gen-doc"
                className="text-xs font-medium text-slate-700"
              >
                Tài liệu nguồn
              </label>
              <select
                id="gen-doc"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="">-- Dùng nội dung bài học --</option>
                {subjectDocuments.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title} ({doc.fileType})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeDocument ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs text-slate-600">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-800">
                  Nguồn trích xuất: {activeDocument.fileName}
                </p>
                <p className="mt-0.5 line-clamp-2">{activeDocument.summary}</p>
              </div>
            </div>
          ) : null}

          {/* English level & Learning Goal */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="gen-en-level"
                className="text-xs font-medium text-slate-700"
              >
                Trình độ tiếng Anh của giáo viên
              </label>
              <select
                id="gen-en-level"
                value={englishLevel}
                onChange={(e) => setEnglishLevel(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                {ENGLISH_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-700">
                Mục tiêu học ưu tiên
              </p>
              <div className="flex flex-wrap gap-1.5">
                {AI_GENERATOR_GOALS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setLearningGoal(goal)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      learningGoal === goal
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                    )}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Levels Selection & Custom Sentence Counts */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Chọn cấp độ & số câu muốn tạo (Tổng: {totalRequestedSentences} câu)
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => applyPreset("default")}
                >
                  Đề xuất (20/15/10/10)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => applyPreset("compact")}
                >
                  Gọn nhanh (6/4/3/2)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => applyPreset("core-only")}
                >
                  Chỉ CORE (tiết kiệm)
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {LEARNING_LEVEL_ORDER.map((lvl) => {
                const selected = selectedLevels.includes(lvl);
                const meta = LEARNING_LEVELS[lvl];

                return (
                  <div
                    key={lvl}
                    className={cn(
                      "rounded-xl border p-3.5 transition-all",
                      selected
                        ? "border-blue-600 bg-blue-50/50 shadow-sm"
                        : "border-slate-200 bg-slate-50/40 opacity-75"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleLevel(lvl)}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                      <span
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-md border",
                          selected
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 bg-white"
                        )}
                      >
                        {selected ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                    </button>

                    <p className="mt-2 text-xs font-semibold text-slate-800">
                      {meta.vietnameseTitle}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor={`count-${lvl}`}
                        className="text-[11px] text-slate-500"
                      >
                        Số câu:
                      </label>
                      <Input
                        id={`count-${lvl}`}
                        type="number"
                        min={1}
                        max={25}
                        disabled={!selected}
                        value={levelCounts[lvl]}
                        onChange={(e) =>
                          setLevelCounts((prev) => ({
                            ...prev,
                            [lvl]: Math.max(
                              1,
                              Math.min(25, Number(e.target.value) || 1)
                            ),
                          }))
                        }
                        className="h-8 w-20 text-center text-xs font-semibold"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              AI sẽ phân tích nội dung, dịch tiếng Việt, phân tích từ vựng/ngữ pháp và kiểm tra chất lượng trước khi cho bạn duyệt.
            </p>
            <Button
              type="button"
              size="lg"
              disabled={isGenerating}
              onClick={() => void handleGenerate()}
            >
              <Sparkles className="h-4 w-4" />
              {isGenerating
                ? "Đang tạo bài học..."
                : "✨ Tạo bài học tiếng Anh bằng AI"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {errorMessage ? (
        <ErrorBanner
          title="Không thể tạo bài học"
          description={errorMessage}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleGenerate()}
            >
              Thử lại
            </Button>
          }
        />
      ) : null}

      {/* Bounded Progress UI */}
      {isGenerating ? (
        <GenerationProgressCard currentStepIndex={stepIndex} />
      ) : null}

      {/* Review & Edit Workspace */}
      {generation && !isGenerating ? (
        <ReviewItemsWorkspace
          generation={generation}
          items={reviewItems}
          lessonId={activeLesson?.id ?? lessons[0]?.id ?? ""}
          onChangeItems={setReviewItems}
          onRegenerateItem={handleRegenerateItem}
          onGenerateMore={handleGenerateMore}
          onSaveLesson={handleSaveLesson}
          regeneratingId={regeneratingId}
          generatingMore={generatingMore}
          saving={saving}
          savedLessonHref={savedLessonHref}
          saveError={saveError}
        />
      ) : null}
    </div>
  );
}
