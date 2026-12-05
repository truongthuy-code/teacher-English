"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileText,
  FolderOpen,
  Info,
  Loader2,
  Mic,
  Presentation,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { ScriptEditorPanel } from "@/components/teaching-assistant/script-editor-panel";
import { SlidePresentationPanel } from "@/components/teaching-assistant/slide-presentation-panel";
import { TeachingCoachPanel } from "@/components/teaching-assistant/teaching-coach-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ErrorBanner } from "@/components/ui/state-banner";
import { Switch } from "@/components/ui/switch";
import type { SafeAiRuntimeInfo } from "@/lib/ai/config";
import {
  TEACHING_SCRIPT_LEVELS,
  TEACHING_SCRIPT_LEVEL_ORDER,
} from "@/lib/ai/teaching-script/schemas";
import { cn } from "@/lib/utils";
import type {
  SpeakingDifficulty,
  TeachingScriptLevel,
  TeachingScriptLine,
  TeachingScriptRecord,
  TeachingScriptSectionId,
  TeachingSlideBlock,
} from "@/types";

interface TeachingAssistantViewProps {
  aiRuntime: SafeAiRuntimeInfo;
  initialSubjectId?: string;
  initialLessonId?: string;
  initialDocumentId?: string;
  initialSlideMode?: boolean;
}

const TEACHER_LEVEL_OPTIONS: { value: SpeakingDifficulty; label: string }[] = [
  { value: "beginner", label: "Mất gốc (Ưu tiên câu ngắn, dễ phát âm)" },
  { value: "A1", label: "A1 — Cơ bản" },
  { value: "A2", label: "A2 — Sơ trung cấp" },
  { value: "B1", label: "B1 — Trung cấp" },
  { value: "B2", label: "B2 — Khá tốt" },
  { value: "C1", label: "C1 — Nâng cao" },
];

export function TeachingAssistantView({
  aiRuntime,
  initialSubjectId,
  initialLessonId,
  initialDocumentId,
  initialSlideMode = false,
}: TeachingAssistantViewProps) {
  const {
    teacher,
    subjects,
    lessons,
    documents,
    teachingScripts,
    saveTeachingScript,
  } = useDemoStore();

  const initialDoc = documents.find((d) => d.id === initialDocumentId);
  const initialLesson =
    lessons.find((l) => l.id === initialLessonId) ??
    (initialDoc?.lessonId
      ? lessons.find((l) => l.id === initialDoc.lessonId)
      : undefined) ??
    lessons.find((l) => l.id === "lesson-inf11-os-01") ??
    lessons[0];

  const defaultSubjectId =
    initialSubjectId ??
    initialLesson?.subjectId ??
    initialDoc?.subjectId ??
    subjects[0]?.id ??
    "sub-informatics";

  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [lessonId, setLessonId] = useState(initialLesson?.id ?? "");
  const [documentId, setDocumentId] = useState(
    initialDoc?.id ??
      documents.find((d) => d.subjectId === defaultSubjectId)?.id ??
      ""
  );
  const [teacherEnglishLevel, setTeacherEnglishLevel] =
    useState<SpeakingDifficulty>(
      teacher.englishStartLevel === "A1" ||
        teacher.englishStartLevel === "A2" ||
        teacher.englishStartLevel === "B1" ||
        teacher.englishStartLevel === "B2" ||
        teacher.englishStartLevel === "C1"
        ? teacher.englishStartLevel
        : "beginner"
    );
  const [scriptLevel, setScriptLevel] = useState<TeachingScriptLevel>("LEVEL_2");
  const [enableSlideMode, setEnableSlideMode] = useState<boolean>(
    initialSlideMode || initialDoc?.fileType === "PPTX"
  );
  const [customNotes, setCustomNotes] = useState("");

  // Active workspace state
  const [activeScript, setActiveScript] = useState<TeachingScriptRecord | null>(
    null
  );
  const [workspaceTab, setWorkspaceTab] = useState<
    "editor" | "slides" | "coach"
  >("editor");
  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingSection, setRegeneratingSection] =
    useState<TeachingScriptSectionId | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const subjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === subjectId),
    [lessons, subjectId]
  );
  const subjectDocs = useMemo(
    () => documents.filter((d) => d.subjectId === subjectId),
    [documents, subjectId]
  );

  const activeSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const activeLesson =
    lessons.find((l) => l.id === lessonId) ?? subjectLessons[0] ?? lessons[0];
  const activeDoc = documents.find((d) => d.id === documentId);

  const buildGroundedSourceText = (): string => {
    const parts: string[] = [];
    if (activeLesson) {
      parts.push(`Bài học: ${activeLesson.title}`);
      if (activeLesson.description) parts.push(`Mô tả: ${activeLesson.description}`);
      if (activeLesson.objectives.length > 0) {
        parts.push(`Mục tiêu:\n- ${activeLesson.objectives.join("\n- ")}`);
      }
      if (activeLesson.content) parts.push(`Nội dung giáo án:\n${activeLesson.content}`);
    }
    if (activeDoc?.extractedText) {
      parts.push(
        `Nội dung trích xuất từ tài liệu (${activeDoc.fileName} - ${activeDoc.fileType}):\n${activeDoc.extractedText}`
      );
    }
    if (customNotes.trim()) {
      parts.push(`Ghi chú giáo án tiếng Việt bổ sung:\n${customNotes.trim()}`);
    }
    return parts.join("\n\n");
  };

  const handleGenerateScript = async () => {
    if (!activeLesson || !activeSubject) return;
    setErrorMsg(null);
    setSavedToast(null);
    setIsGenerating(true);

    try {
      const res = await fetch("/api/teaching-scripts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          subjectId: activeSubject.id,
          subjectName: activeSubject.name,
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          lessonEnglishTitle: activeLesson.englishTitle,
          documentId: activeDoc?.id,
          documentTitle: activeDoc?.title,
          documentFileType: activeDoc?.fileType,
          sourceText: buildGroundedSourceText(),
          keywords: activeLesson.keywords,
          teacherEnglishLevel,
          scriptLevel,
          enableSlideMode,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        runtimeMode?: "ai" | "demo";
        provider?: string;
        model?: string;
        lines?: TeachingScriptLine[];
        slides?: TeachingSlideBlock[];
      };

      if (!res.ok || !data.ok || !data.lines) {
        throw new Error(data.error ?? "Không thể tạo kịch bản giảng dạy.");
      }

      const now = new Date().toISOString();
      const created: TeachingScriptRecord = {
        id: `script-${Date.now()}`,
        title: `Kịch bản giảng dạy: ${activeLesson.title}`,
        subjectId: activeSubject.id,
        subjectName: activeSubject.name,
        lessonId: activeLesson.id,
        lessonTitle: activeLesson.title,
        documentId: activeDoc?.id,
        documentTitle: activeDoc?.title,
        documentFileType: activeDoc?.fileType,
        teacherEnglishLevel,
        scriptLevel,
        hasSlideMode: enableSlideMode,
        slides: data.slides ?? [],
        lines: data.lines,
        runtimeMode: data.runtimeMode ?? "demo",
        provider: data.provider ?? "demo",
        model: data.model ?? "demo-teaching-script-generator",
        createdAt: now,
        updatedAt: now,
      };

      setActiveScript(created);
      setWorkspaceTab(enableSlideMode ? "slides" : "editor");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi tạo kịch bản."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateSection = async (section: TeachingScriptSectionId) => {
    if (!activeScript) return;
    setRegeneratingSection(section);
    setErrorMsg(null);
    try {
      const existingInSec = activeScript.lines
        .filter((l) => l.section === section)
        .map((l) => l.english);

      const res = await fetch("/api/teaching-scripts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "regenerate-section",
          subjectId: activeScript.subjectId,
          subjectName: activeScript.subjectName,
          lessonId: activeScript.lessonId,
          lessonTitle: activeScript.lessonTitle,
          sourceText: buildGroundedSourceText(),
          keywords: activeLesson?.keywords ?? [],
          teacherEnglishLevel: activeScript.teacherEnglishLevel,
          scriptLevel: activeScript.scriptLevel,
          enableSlideMode: activeScript.hasSlideMode,
          targetSection: section,
          existingLinesInSection: existingInSec,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        lines?: TeachingScriptLine[];
      };
      if (!res.ok || !data.ok || !data.lines || data.lines.length === 0) {
        throw new Error(data.error ?? "Không thể tạo lại phần này.");
      }

      const regenerated = data.lines;
      setActiveScript((prev) => {
        if (!prev) return prev;
        const firstIdx = prev.lines.findIndex((l) => l.section === section);
        const remaining = prev.lines.filter((l) => l.section !== section);
        const insertPos = firstIdx >= 0 ? firstIdx : remaining.length;
        const merged = [...remaining];
        merged.splice(insertPos, 0, ...regenerated);
        return {
          ...prev,
          lines: merged,
          updatedAt: new Date().toISOString(),
        };
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Lỗi khi tạo lại phần kịch bản."
      );
    } finally {
      setRegeneratingSection(null);
    }
  };

  const handleSaveScript = async () => {
    if (!activeScript) return;
    setSaving(true);
    setSavedToast(null);
    setErrorMsg(null);
    try {
      const updated = {
        ...activeScript,
        updatedAt: new Date().toISOString(),
      };
      const res = await saveTeachingScript(updated);
      setActiveScript(updated);
      setSavedToast(
        res.mode === "supabase"
          ? "Đã lưu kịch bản vào tài khoản Supabase để dùng lại bất cứ lúc nào."
          : "Đã lưu kịch bản vào danh sách của bạn (Chế độ Demo an toàn — giữ nguyên khi reload)."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Không thể lưu kịch bản."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI English Teaching Script Generator"
        description="Chuyển giáo án tiếng Việt hoặc bài học có sẵn thành kịch bản giảng dạy tiếng Anh 12 phần tự nhiên, hỗ trợ Slide Mode, xuất PDF/DOCX và tập giảng cùng AI Teaching Coach."
        action={
          <div className="flex flex-wrap items-center gap-2">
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
            <Button asChild variant="outline" size="sm">
              <Link href="/documents">
                <Upload className="h-3.5 w-3.5 text-blue-600" />
                Tải giáo án / PPTX mới
              </Link>
            </Button>
          </div>
        }
      />

      {/* Setup Card */}
      <Card className="border-blue-200/80">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-blue-600" />
            Thiết lập tạo kịch bản giảng dạy tiếng Anh
          </CardTitle>
          <CardDescription>
            Kịch bản bám sát tài liệu gốc, giữ nguyên kiến thức môn học và ưu tiên câu nói tự nhiên trên lớp
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Source Selectors */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label
                htmlFor="ts-subject"
                className="text-xs font-medium text-slate-700"
              >
                Môn học
              </label>
              <select
                id="ts-subject"
                value={subjectId}
                onChange={(e) => {
                  const nextSub = e.target.value;
                  setSubjectId(nextSub);
                  const firstLes = lessons.find((l) => l.subjectId === nextSub);
                  const firstDoc = documents.find((d) => d.subjectId === nextSub);
                  setLessonId(firstLes?.id ?? "");
                  setDocumentId(firstDoc?.id ?? "");
                  if (firstDoc?.fileType === "PPTX") setEnableSlideMode(true);
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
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
                htmlFor="ts-lesson"
                className="text-xs font-medium text-slate-700"
              >
                Bài học
              </label>
              <select
                id="ts-lesson"
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                {(subjectLessons.length > 0 ? subjectLessons : lessons).map(
                  (les) => (
                    <option key={les.id} value={les.id}>
                      {les.title}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ts-doc"
                className="text-xs font-medium text-slate-700"
              >
                Giáo án / Tài liệu nguồn
              </label>
              <select
                id="ts-doc"
                value={documentId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setDocumentId(nextId);
                  const picked = documents.find((d) => d.id === nextId);
                  if (picked?.fileType === "PPTX") {
                    setEnableSlideMode(true);
                  }
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="">-- Dùng nội dung bài học --</option>
                {(subjectDocs.length > 0 ? subjectDocs : documents).map(
                  (doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title} ({doc.fileType})
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ts-en-level"
                className="text-xs font-medium text-slate-700"
              >
                Trình độ tiếng Anh của bạn
              </label>
              <select
                id="ts-en-level"
                value={teacherEnglishLevel}
                onChange={(e) =>
                  setTeacherEnglishLevel(e.target.value as SpeakingDifficulty)
                }
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                {TEACHER_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4 Teaching Script Levels */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Chọn mức độ sử dụng tiếng Anh (4 cấp độ kịch bản)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {TEACHING_SCRIPT_LEVEL_ORDER.map((lvl) => {
                const meta = TEACHING_SCRIPT_LEVELS[lvl];
                const selected = scriptLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setScriptLevel(lvl)}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-all",
                      selected
                        ? "border-blue-600 bg-blue-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:border-blue-200"
                    )}
                  >
                    <p className="text-xs font-bold text-slate-900">
                      {meta.label}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">
                      {meta.vietnameseDescription}
                    </p>
                    <span className="mt-2 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                      {meta.englishRatioHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Paste Vietnamese Lesson Excerpt + Slide Mode Toggle */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-1.5 lg:col-span-8">
              <label
                htmlFor="ts-custom-notes"
                className="text-xs font-medium text-slate-700"
              >
                Dán thêm đoạn giáo án tiếng Việt hoặc nội dung slide (không bắt buộc)
              </label>
              <textarea
                id="ts-custom-notes"
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Ví dụ: Slide 1: Giới thiệu Hệ điều hành. Slide 2: So sánh Windows và Android..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 lg:col-span-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Presentation className="h-3.5 w-3.5 text-blue-600" />
                    Slide Mode (PowerPoint)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Tự chia lời giảng theo từng Slide (Slide 1 → Slide 5 hoặc theo tệp PPTX)
                  </p>
                </div>
                <Switch
                  checked={enableSlideMode}
                  onCheckedChange={setEnableSlideMode}
                  aria-label="Bật chế độ Slide Mode"
                />
              </div>
              {activeDoc?.fileType === "PPTX" ? (
                <p className="mt-2 text-[11px] font-semibold text-blue-700">
                  ✓ Đã phát hiện tài liệu PPTX: {activeDoc.fileName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              AI tạo đầy đủ 12 phần: Opening → Warm-up → Review → Introduction → Explanation → Instructions → Questions → Interaction → Transition → Assessment → Summary → Homework.
            </p>
            <Button
              type="button"
              size="lg"
              disabled={isGenerating}
              onClick={() => void handleGenerateScript()}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tạo kịch bản...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Tạo kịch bản giảng dạy
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {errorMsg ? (
        <ErrorBanner title="Không thể xử lý kịch bản" description={errorMsg} />
      ) : null}

      {/* Active Script Workspace (3 Tabs: Editor / Slide Mode / AI Teaching Coach) */}
      {activeScript ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWorkspaceTab("editor")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-all",
                workspaceTab === "editor"
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
              )}
            >
              <FileText className="h-3.5 w-3.5" />
              Kịch bản 12 phần ({activeScript.lines.length} câu)
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceTab("slides")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-all",
                workspaceTab === "slides"
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
              )}
            >
              <Presentation className="h-3.5 w-3.5" />
              Slide Mode (Trình chiếu)
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceTab("coach")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-all",
                workspaceTab === "coach"
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
              )}
            >
              <Mic className="h-3.5 w-3.5" />
              AI Teaching Coach (Tập giảng)
            </button>
          </div>

          {workspaceTab === "editor" ? (
            <ScriptEditorPanel
              script={activeScript}
              preferredLang={teacher.preferredVoice}
              regeneratingSection={regeneratingSection}
              saving={saving}
              savedToast={savedToast}
              onChangeLines={(nextLines) =>
                setActiveScript((prev) =>
                  prev
                    ? {
                        ...prev,
                        lines: nextLines,
                        updatedAt: new Date().toISOString(),
                      }
                    : prev
                )
              }
              onRegenerateSection={(sec) => void handleRegenerateSection(sec)}
              onSaveScript={() => void handleSaveScript()}
            />
          ) : workspaceTab === "slides" ? (
            <SlidePresentationPanel
              script={activeScript}
              preferredLang={teacher.preferredVoice}
            />
          ) : (
            <TeachingCoachPanel
              script={activeScript}
              lessonKeywords={activeLesson?.keywords ?? []}
              preferredLang={teacher.preferredVoice}
            />
          )}
        </div>
      ) : null}

      {/* Saved Scripts Library (Persisted Across Reload) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FolderOpen className="h-4 w-4 text-blue-600" />
            Kịch bản giảng dạy đã lưu ({teachingScripts.length})
          </CardTitle>
          <CardDescription>
            Mở lại bất kỳ kịch bản nào để chỉnh sửa, nghe phát âm, trình chiếu Slide Mode hoặc xuất Word/PDF
          </CardDescription>
        </CardHeader>
        <CardContent>
          {teachingScripts.length === 0 ? (
            <p className="text-xs text-slate-500">
              Chưa có kịch bản nào được lưu. Hãy nhấn “Tạo kịch bản giảng dạy” ở phía trên rồi bấm “Lưu kịch bản”.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {teachingScripts.map((saved) => (
                <div
                  key={saved.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {saved.title}
                      </span>
                      <Badge variant="core">
                        {TEACHING_SCRIPT_LEVELS[saved.scriptLevel].shortLabel}
                      </Badge>
                      {saved.hasSlideMode ? (
                        <Badge variant="outline">Slide Mode</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500">
                      {saved.subjectName} • {saved.lines.length} câu • Cập nhật:{" "}
                      {new Date(saved.updatedAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveScript(saved);
                      setSavedToast(null);
                      setWorkspaceTab(saved.hasSlideMode ? "slides" : "editor");
                    }}
                  >
                    Mở kịch bản
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
