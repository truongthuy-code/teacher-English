"use client";

import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  FolderOpen,
  Globe2,
  Languages,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn, LEARNING_LEVELS } from "@/lib/utils";
import {
  ACCEPTED_FILE_EXTENSIONS,
  MAX_DOCUMENT_SIZE_LABEL,
} from "@/services/documents/types";
import { uploadDocumentFile } from "@/services/documents/upload-client";
import { validateDocumentFile } from "@/services/documents/validation";
import type {
  BilingualLessonPlanRecord,
  DocumentItem,
  LearningLevel,
  SpeakingPrompt,
  SubjectItem,
} from "@/types";

const ALL_LEVELS: LearningLevel[] = [
  "CORE",
  "EXPANSION_1",
  "EXPANSION_2",
  "EXPANSION_3",
];

interface PracticeSentencesManagerProps {
  prompts: SpeakingPrompt[];
  filteredPrompts: SpeakingPrompt[];
  activePromptId: string;
  loadingShared: boolean;
  subjectFilter: string;
  levelFilter: "ALL" | LearningLevel;
  searchQuery: string;
  onChangeSubjectFilter: (subject: string) => void;
  onChangeLevelFilter: (level: "ALL" | LearningLevel) => void;
  onChangeSearchQuery: (q: string) => void;
  onSelectPrompt: (id: string) => void;
  onPromptsGenerated: (
    newPrompts: SpeakingPrompt[],
    meta: {
      savedToSharedBank: boolean;
      insertedCount: number;
      duplicateSkippedCount: number;
      subjectName: string;
      lessonTitle: string;
    }
  ) => void;
  onDeletePrompt: (id: string) => Promise<void>;
  subjects: SubjectItem[];
  documents: DocumentItem[];
  bilingualPlans: BilingualLessonPlanRecord[];
  onDocumentUploaded: (doc: DocumentItem) => void;
}

export function PracticeSentencesManager({
  prompts,
  filteredPrompts,
  activePromptId,
  loadingShared,
  subjectFilter,
  levelFilter,
  searchQuery,
  onChangeSubjectFilter,
  onChangeLevelFilter,
  onChangeSearchQuery,
  onSelectPrompt,
  onPromptsGenerated,
  onDeletePrompt,
  subjects,
  documents,
  bilingualPlans,
  onDocumentUploaded,
}: PracticeSentencesManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);

  // Generator form state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id ?? "sub-informatics"
  );
  const [customSubjectName, setCustomSubjectName] = useState<string>("");
  const [lessonTitle, setLessonTitle] = useState<string>("");
  const [sourceFileName, setSourceFileName] = useState<string>("");
  const [sourceText, setSourceText] = useState<string>("");
  const [selectedLevels, setSelectedLevels] =
    useState<LearningLevel[]>(ALL_LEVELS);
  const [countPerLevel, setCountPerLevel] = useState<number>(2);

  // Upload & generation states
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [selectedBilingualId, setSelectedBilingualId] = useState<string>("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const communityCount = useMemo(
    () => prompts.filter((p) => !p.isSystemSeed).length,
    [prompts]
  );

  const subjectCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of prompts) {
      const name = p.subjectName || "Chuyên môn";
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [prompts]);

  const resolvedSubjectName = useMemo(() => {
    if (selectedSubjectId === "__custom__") {
      return customSubjectName.trim() || "Chuyên môn";
    }
    return (
      subjects.find((s) => s.id === selectedSubjectId)?.name ?? "Chuyên môn"
    );
  }, [selectedSubjectId, customSubjectName, subjects]);

  const toggleLevel = (lvl: LearningLevel) => {
    setSelectedLevels((prev) => {
      if (prev.includes(lvl)) {
        if (prev.length === 1) return prev; // Keep at least 1 level selected
        return prev.filter((item) => item !== lvl);
      }
      return [...prev, lvl];
    });
  };

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const validation = validateDocumentFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error ?? "Định dạng tệp không được hỗ trợ.");
      return;
    }

    setUploading(true);
    setUploadProgress(20);

    try {
      const response = await uploadDocumentFile(
        file,
        {
          subjectId:
            selectedSubjectId === "__custom__" ? "general" : selectedSubjectId,
          subjectName: resolvedSubjectName,
          autoClassify: true,
        },
        {
          onUploadProgress: (pct) => setUploadProgress(pct),
        }
      );

      if (!response.ok || !response.document) {
        throw new Error(
          response.error ?? "Không thể tải và trích xuất nội dung tệp."
        );
      }

      const doc = response.document;
      onDocumentUploaded(doc);
      setSelectedDocId(doc.id);
      setSelectedBilingualId("");
      setSourceFileName(doc.fileName);
      setSourceText(doc.extractedText || "");
      if (!lessonTitle.trim()) {
        setLessonTitle(
          doc.title || doc.fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")
        );
      }
      setSuccessMsg(
        `Đã trích xuất "${doc.fileName}" (${doc.extractedText.length.toLocaleString("vi-VN")} ký tự). Nhấn nút tạo bên dưới để AI tạo bộ câu mẫu!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Lỗi tải lên và trích xuất tệp."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSelectExistingDocument = (docId: string) => {
    setSelectedDocId(docId);
    setSelectedBilingualId("");
    setErrorMsg(null);
    const doc = documents.find((d) => d.id === docId);
    if (!doc) return;
    setSourceFileName(doc.fileName);
    setSourceText(doc.extractedText || "");
    setLessonTitle(doc.lessonTitle || doc.title || doc.fileName);
    if (doc.subjectId && subjects.some((s) => s.id === doc.subjectId)) {
      setSelectedSubjectId(doc.subjectId);
    }
    setSuccessMsg(
      `Đã nạp "${doc.fileName}" (${doc.extractedText.length.toLocaleString("vi-VN")} ký tự).`
    );
  };

  const handleSelectBilingualPlan = (planId: string) => {
    setSelectedBilingualId(planId);
    setSelectedDocId("");
    setErrorMsg(null);
    const plan = bilingualPlans.find((p) => p.id === planId);
    if (!plan) return;
    setSourceFileName(plan.sourceFileName);
    setLessonTitle(plan.titleVi);
    if (plan.subjectId && subjects.some((s) => s.id === plan.subjectId)) {
      setSelectedSubjectId(plan.subjectId);
    }
    const combinedText = plan.blocks
      .map(
        (b, idx) =>
          `${idx + 1}. ${b.sectionTitleVi}\n${b.vietnamese}\n${b.english}`
      )
      .join("\n\n");
    setSourceText(combinedText);
    setSuccessMsg(
      `Đã nạp giáo án song ngữ "${plan.titleVi}" (${plan.blocks.length} mục).`
    );
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (lessonTitle.trim().length < 2) {
      setErrorMsg("Vui lòng nhập tên bài học trước khi tạo câu mẫu.");
      return;
    }
    if (sourceText.trim().length < 30) {
      setErrorMsg(
        "Vui lòng tải giáo án/tài liệu lên hoặc dán tối thiểu 30 ký tự nội dung bài học."
      );
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/speaking/practice-sentences/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId:
            selectedSubjectId === "__custom__" ? "general" : selectedSubjectId,
          subjectName: resolvedSubjectName,
          lessonTitle: lessonTitle.trim(),
          sourceFileName,
          sourceText: sourceText.trim(),
          levels: selectedLevels,
          countPerLevel,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        notice?: string;
        savedToSharedBank?: boolean;
        insertedCount?: number;
        duplicateSkippedCount?: number;
        prompts?: SpeakingPrompt[];
      };

      if (!res.ok || !data.ok || !Array.isArray(data.prompts)) {
        throw new Error(
          data.error ?? "Không thể tạo bộ câu mẫu từ tài liệu này."
        );
      }

      onPromptsGenerated(data.prompts, {
        savedToSharedBank: Boolean(data.savedToSharedBank),
        insertedCount: data.insertedCount ?? data.prompts.length,
        duplicateSkippedCount: data.duplicateSkippedCount ?? 0,
        subjectName: resolvedSubjectName,
        lessonTitle: lessonTitle.trim(),
      });

      const shareNote = data.savedToSharedBank
        ? `Đã tự động lưu ${data.insertedCount ?? data.prompts.length} câu mẫu vào Kho chung để giáo viên khác cùng học!`
        : `Đã tạo ${data.prompts.length} câu mẫu và lưu trên trình duyệt của bạn.`;

      setSuccessMsg(data.notice ? `${shareNote} (${data.notice})` : shareNote);
      setShowGenerator(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi phân tích giáo án tạo câu mẫu."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!window.confirm("Bạn muốn xóa câu mẫu do bạn đóng góp này khỏi kho?")) {
      return;
    }
    setDeletingId(id);
    try {
      await onDeletePrompt(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Shared Bank Header + Toggle AI Generator Button */}
      <div className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-950">
            <Globe2 className="h-3.5 w-3.5 text-blue-600" />
            <span>Kho câu mẫu chung ({prompts.length})</span>
          </div>
          <Badge variant="outline" className="bg-white text-[10px] text-blue-700">
            <Users className="mr-1 h-3 w-3" />+{communityCount} cộng đồng
          </Badge>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
          Tải giáo án/tài liệu lên để AI tạo bộ câu mẫu theo 4 cấp độ và{" "}
          <strong className="text-slate-800">tự động lưu vào kho chung</strong>{" "}
          cho mọi giáo viên cùng luyện tập.
        </p>
        <Button
          type="button"
          size="sm"
          variant={showGenerator ? "secondary" : "default"}
          className="mt-2.5 h-8 w-full text-xs"
          onClick={() => {
            setShowGenerator((prev) => !prev);
            setErrorMsg(null);
          }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {showGenerator
            ? "Đóng khung tạo câu mẫu từ giáo án"
            : "Tải giáo án / Tạo câu mẫu mới bằng AI"}
          {showGenerator ? (
            <ChevronUp className="ml-auto h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="ml-auto h-3.5 w-3.5" />
          )}
        </Button>
      </div>

      {/* Feedback banners shown even after collapsing generator */}
      {!showGenerator && successMsg ? (
        <div className="flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Collapsible Upload & AI Practice Sentences Generator */}
      {showGenerator ? (
        <div className="space-y-2.5 rounded-xl border border-blue-200 bg-white p-3 shadow-xs">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-blue-800">
              1. Nguồn giáo án / tài liệu bài học
            </span>

            {/* Direct file upload */}
            <div className="rounded-lg border border-dashed border-blue-300 bg-blue-50/30 p-2 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILE_EXTENSIONS}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileSelected(file);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploading || generating}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 w-full bg-white text-xs"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                ) : (
                  <FileUp className="h-3.5 w-3.5 text-blue-600" />
                )}
                {uploading
                  ? `Đang trích xuất tệp (${uploadProgress}%)...`
                  : `Tải DOCX / PPTX / PDF / TXT (≤ ${MAX_DOCUMENT_SIZE_LABEL})`}
              </Button>
              {uploading ? (
                <div className="mt-2">
                  <Progress value={uploadProgress} />
                </div>
              ) : null}
            </div>

            {/* Or pick existing document / bilingual plan */}
            {documents.length > 0 ? (
              <div className="space-y-1">
                <label
                  htmlFor="practice-gen-doc"
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-600"
                >
                  <FolderOpen className="h-3 w-3" />
                  Hoặc chọn tài liệu đã tải lên
                </label>
                <select
                  id="practice-gen-doc"
                  value={selectedDocId}
                  onChange={(e) => handleSelectExistingDocument(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900"
                >
                  <option value="">-- Chọn từ Kho tài liệu --</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      [{doc.fileType}] {doc.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {bilingualPlans.length > 0 ? (
              <div className="space-y-1">
                <label
                  htmlFor="practice-gen-bilingual"
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-600"
                >
                  <Languages className="h-3 w-3" />
                  Hoặc chọn từ Giáo án song ngữ đã lưu
                </label>
                <select
                  id="practice-gen-bilingual"
                  value={selectedBilingualId}
                  onChange={(e) => handleSelectBilingualPlan(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900"
                >
                  <option value="">-- Chọn Giáo án song ngữ --</option>
                  {bilingualPlans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.titleVi} ({plan.subjectName})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          {/* 2. Subject & Lesson Metadata */}
          <div className="space-y-2 border-t border-slate-100 pt-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-blue-800">
              2. Thông tin môn học & bài học
            </span>
            <div className="space-y-1">
              <label
                htmlFor="practice-gen-subject"
                className="text-[11px] font-medium text-slate-700"
              >
                Môn học
              </label>
              <select
                id="practice-gen-subject"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
                <option value="__custom__">+ Nhập tên môn học khác...</option>
              </select>
              {selectedSubjectId === "__custom__" ? (
                <Input
                  value={customSubjectName}
                  onChange={(e) => setCustomSubjectName(e.target.value)}
                  placeholder="VD: Hóa học, Sinh học, Lịch sử, Ngữ văn..."
                  className="h-8 text-xs"
                />
              ) : null}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="practice-gen-lesson"
                className="text-[11px] font-medium text-slate-700"
              >
                Tên bài học
              </label>
              <Input
                id="practice-gen-lesson"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="VD: Bài 1: Thông tin và xử lí thông tin"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="practice-gen-text"
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-700"
                >
                  <FileText className="h-3 w-3" />
                  Nội dung trích xuất / dán trực tiếp
                </label>
                <span className="text-[10px] text-slate-400">
                  {sourceText.length.toLocaleString("vi-VN")} ký tự
                </span>
              </div>
              <textarea
                id="practice-gen-text"
                rows={3}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Nội dung sẽ tự điền sau khi tải tệp lên, hoặc bạn có thể dán trực tiếp nội dung giáo án vào đây..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/40 p-2 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* 3. Levels & Count per Level */}
          <div className="space-y-2 border-t border-slate-100 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-800">
                3. Cấp độ & số lượng câu mẫu
              </span>
              <span className="text-[11px] font-semibold text-blue-700">
                Tổng: {selectedLevels.length * countPerLevel} câu
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {ALL_LEVELS.map((lvl) => {
                const active = selectedLevels.includes(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => toggleLevel(lvl)}
                    className={cn(
                      "rounded-md border px-1.5 py-1 text-center text-[10px] font-bold transition-colors",
                      active
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-500 hover:border-blue-300"
                    )}
                  >
                    {LEARNING_LEVELS[lvl].shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-600">
                Số câu mỗi cấp độ:
              </span>
              <div className="flex gap-1">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCountPerLevel(n)}
                    className={cn(
                      "rounded-md border px-2.5 py-0.5 text-[11px] font-semibold",
                      countPerLevel === n
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-600"
                    )}
                  >
                    {n} câu
                  </button>
                ))}
              </div>
            </div>
          </div>

          {errorMsg ? (
            <p className="rounded-md bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
              {errorMsg}
            </p>
          ) : null}

          {successMsg ? (
            <p className="flex items-start gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{successMsg}</span>
            </p>
          ) : null}

          <Button
            type="button"
            size="sm"
            className="w-full"
            disabled={
              uploading ||
              generating ||
              sourceText.trim().length < 30 ||
              lessonTitle.trim().length < 2
            }
            onClick={() => void handleGenerate()}
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                AI đang phân tích & lưu vào Kho chung...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Phân tích & Tạo {selectedLevels.length * countPerLevel} câu mẫu
              </>
            )}
          </Button>
        </div>
      ) : null}

      {/* Shared Bank Filters (Subject + Level + Search) */}
      <div className="space-y-2 border-t border-slate-100 pt-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-700">
            Chọn câu mẫu để luyện nói ({filteredPrompts.length}/{prompts.length})
          </p>
          {loadingShared ? (
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              Đang tải kho...
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          <select
            aria-label="Lọc theo môn học"
            value={subjectFilter}
            onChange={(e) => onChangeSubjectFilter(e.target.value)}
            className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
          >
            <option value="ALL">Tất cả môn học ({prompts.length})</option>
            {subjectCounts.map(([subName, cnt]) => (
              <option key={subName} value={subName}>
                {subName} ({cnt} câu)
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder="Tìm theo tên bài học, câu mẫu..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {(["ALL", ...ALL_LEVELS] as const).map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeLevelFilter(lvl)}
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors",
                    active
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
                  )}
                >
                  {lvl === "ALL"
                    ? "Tất cả"
                    : LEARNING_LEVELS[lvl].shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrollable Shared Practice Sentences List */}
      {filteredPrompts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-500">
          Không tìm thấy câu mẫu phù hợp với bộ lọc hiện tại. Bạn có thể xóa bộ lọc hoặc tải giáo án lên để AI tạo thêm câu mẫu cho môn này!
        </div>
      ) : (
        <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
          {filteredPrompts.map((p) => {
            const active = p.id === activePromptId;
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPrompt(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectPrompt(p.id);
                  }
                }}
                className={cn(
                  "group relative w-full cursor-pointer rounded-xl border p-3 text-left transition-all",
                  active
                    ? "border-blue-600 bg-blue-50/70 shadow-xs"
                    : "border-slate-200 bg-white hover:border-blue-200"
                )}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <Badge variant={LEARNING_LEVELS[p.level].badgeVariant}>
                      {LEARNING_LEVELS[p.level].shortLabel}
                    </Badge>
                    <span className="text-[11px] font-medium text-slate-600">
                      {p.subjectName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {!p.isSystemSeed ? (
                      <span
                        className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700"
                        title={`Đóng góp vào kho chung bởi ${p.contributorName || "Giáo viên"}`}
                      >
                        <Users className="h-2.5 w-2.5" />
                        {p.contributorName
                          ? p.contributorName.slice(0, 14)
                          : "Cộng đồng"}
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-400">Hệ thống</span>
                    )}
                    {p.isOwnedByCurrentUser ? (
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={(e) => void handleDelete(e, p.id)}
                        title="Xóa câu mẫu do bạn đóng góp"
                        className="rounded p-0.5 text-slate-400 opacity-70 hover:bg-red-50 hover:text-red-600 hover:opacity-100"
                      >
                        {deletingId === p.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>

                <p className="mt-1.5 text-xs font-bold leading-snug text-slate-900">
                  {p.title}
                </p>

                {p.lessonTitle ? (
                  <p className="mt-1 flex items-center gap-1 truncate text-[10px] text-slate-500">
                    <BookOpen className="h-2.5 w-2.5 shrink-0 text-blue-500" />
                    <span className="truncate">{p.lessonTitle}</span>
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
