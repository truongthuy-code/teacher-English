"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlignJustify,
  BookOpen,
  CheckCircle2,
  Columns2,
  FileText,
  FileUp,
  FolderOpen,
  Info,
  Languages,
  Loader2,
  Mic,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { BilingualEditorPanel } from "@/components/bilingual-lesson/bilingual-editor-panel";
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
import { Progress } from "@/components/ui/progress";
import { ErrorBanner } from "@/components/ui/state-banner";
import { Switch } from "@/components/ui/switch";
import type { SafeAiRuntimeInfo } from "@/lib/ai/config";
import {
  BILINGUAL_ENGLISH_LEVELS,
  BILINGUAL_LAYOUT_MODES,
} from "@/lib/ai/bilingual-lesson/schemas";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_FILE_EXTENSIONS,
  MAX_DOCUMENT_SIZE_LABEL,
} from "@/services/documents/types";
import { uploadDocumentFile } from "@/services/documents/upload-client";
import {
  formatFileSize,
  validateDocumentFile,
} from "@/services/documents/validation";
import type {
  BilingualBlockItem,
  BilingualEnglishLevel,
  BilingualGlossaryItem,
  BilingualLayoutMode,
  BilingualLessonPlanRecord,
  DocumentFileType,
  DocumentItem,
} from "@/types";

interface BilingualLessonPlansViewProps {
  aiRuntime: SafeAiRuntimeInfo;
  initialSubjectId?: string;
  initialLessonId?: string;
  initialDocumentId?: string;
}

const LOCAL_STORAGE_KEY = "teacher_english_ai_bilingual_plans_v1";

type SourceTab = "upload" | "library" | "paste";

const CONVERSION_STAGES = [
  "Đang phân tích cấu trúc giáo án (mục tiêu, hoạt động, bảng biểu / slide)...",
  "Đang chuyển ngữ song ngữ Việt – Anh chuẩn chuyên môn theo từng phần...",
  "Đang hoàn thiện thuật ngữ chuyên ngành và câu gợi ý nói trên lớp...",
];

const SAMPLE_5512_TEXT = `BÀI 1: HỆ ĐIỀU HÀNH MÁY TÍNH VÀ THIẾT BỊ DI ĐỘNG

I. MỤC TIÊU
1. Về kiến thức:
- Trình bày được vai trò và các chức năng cơ bản của hệ điều hành đối với máy tính và thiết bị di động.
- Phân biệt được một số hệ điều hành phổ biến hiện nay (Windows, macOS, Linux, Android, iOS).
2. Về năng lực:
- Vận dụng kiến thức để lựa chọn hệ điều hành phù hợp với nhu cầu học tập và công việc.
3. Về phẩm chất:
- Có ý thức sử dụng phần mềm có bản quyền và an toàn khi khai thác thiết bị số.

II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
- Máy chiếu, máy tính giáo viên, phiếu học tập số 1 và số 2.
- Sách giáo khoa Tin học 11 – Kết nối tri thức với cuộc sống.

III. TIẾN TRÌNH DẠY HỌC
Hoạt động 1: Khởi động (5 phút)
- Mục tiêu: Tạo hứng thú và kết nối kiến thức thực tế về thiết bị số học sinh sử dụng hằng ngày.
- Tổ chức thực hiện: Giáo viên đặt câu hỏi: "Nếu điện thoại hoặc máy tính không cài đặt hệ điều hành thì có thể mở ứng dụng học tập được không? Vì sao?"
- Sản phẩm: Câu trả lời thảo luận nhanh của học sinh về vai trò trung gian của hệ điều hành.

Hoạt động 2: Hình thành kiến thức – Các chức năng chính của hệ điều hành (20 phút)
| Nhóm chức năng | Vai trò trong máy tính |
| Quản lý thiết bị và bộ nhớ | Điều phối CPU, RAM, ổ cứng và các thiết bị ngoại vi |
| Quản lý tệp và thư mục | Tổ chức lưu trữ, truy xuất và phân quyền dữ liệu |
| Cung cấp giao diện người dùng | Giúp người dùng tương tác trực quan qua cửa sổ, biểu tượng |

Hoạt động 3: Luyện tập và Vận dụng (15 phút)
- Học sinh làm việc theo nhóm 4 người, so sánh ưu nhược điểm của hệ điều hành nguồn mở (Linux) và hệ điều hành thương mại (Windows/macOS).
- Đại diện nhóm trình bày kết quả trong 2 phút, các nhóm khác nhận xét.

IV. DẶN DÒ VÀ HƯỚNG DẪN VỀ NHÀ
- Ôn tập các chức năng cơ bản của hệ điều hành và hoàn thành bài tập 1, 2 trang 12 SGK.`;

export function BilingualLessonPlansView({
  aiRuntime,
  initialSubjectId,
  initialLessonId,
  initialDocumentId,
}: BilingualLessonPlansViewProps) {
  const { subjects, courses, topics, lessons, documents, addDocument } =
    useDemoStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialDoc = documents.find((d) => d.id === initialDocumentId);
  const defaultSubjectId =
    initialSubjectId ??
    initialDoc?.subjectId ??
    subjects[0]?.id ??
    "sub-informatics";

  const [sourceTab, setSourceTab] = useState<SourceTab>(
    initialDoc ? "library" : "upload"
  );
  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [gradeLevel, setGradeLevel] = useState("THPT (Lớp 10–12)");
  const [selectedDocId, setSelectedDocId] = useState(initialDoc?.id ?? "");
  const [selectedLessonId, setSelectedLessonId] = useState(
    initialLessonId ?? ""
  );
  const [titleVi, setTitleVi] = useState(initialDoc?.title ?? "");
  const [sourceText, setSourceText] = useState(initialDoc?.extractedText ?? "");
  const [sourceFileName, setSourceFileName] = useState(
    initialDoc?.fileName ?? ""
  );
  const [sourceFileType, setSourceFileType] = useState<
    DocumentFileType | "TEXT"
  >(initialDoc?.fileType ?? "DOCX");

  // Upload state (DOCX / PPTX / PDF / TXT / Image)
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedDoc, setUploadedDoc] = useState<DocumentItem | null>(
    initialDoc ?? null
  );
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  // Conversion options
  const [layoutMode, setLayoutMode] =
    useState<BilingualLayoutMode>("two_column");
  const [englishLevel, setEnglishLevel] =
    useState<BilingualEnglishLevel>("natural");
  const [includeGlossary, setIncludeGlossary] = useState(true);
  const [includeClassroomCues, setIncludeClassroomCues] = useState(true);
  const [customInstruction, setCustomInstruction] = useState("");

  // Conversion runtime & saved library
  const [isConverting, setIsConverting] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [runtimeNotice, setRuntimeNotice] = useState<string | null>(null);
  const [activePlan, setActivePlan] =
    useState<BilingualLessonPlanRecord | null>(null);
  const [savedPlans, setSavedPlans] = useState<BilingualLessonPlanRecord[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) ?? subjects[0],
    [subjects, subjectId]
  );

  const subjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === subjectId),
    [lessons, subjectId]
  );

  // Load saved bilingual lesson plans (localStorage + Supabase API)
  useEffect(() => {
    let cancelled = false;
    const loadSaved = async () => {
      let localList: BilingualLessonPlanRecord[] = [];
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as BilingualLessonPlanRecord[];
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {
        // Ignore storage read errors
      }
      if (!cancelled && localList.length > 0) {
        setSavedPlans(localList);
      }

      try {
        const res = await fetch("/api/bilingual-lesson-plans");
        if (res.ok) {
          const json = (await res.json()) as {
            ok?: boolean;
            mode?: string;
            plans?: BilingualLessonPlanRecord[];
          };
          if (!cancelled && json.ok && Array.isArray(json.plans)) {
            if (json.mode === "supabase" && json.plans.length > 0) {
              // Merge remote Supabase plans with any unsynced local plans
              const byId = new Map<string, BilingualLessonPlanRecord>();
              for (const p of json.plans) byId.set(p.id, p);
              for (const p of localList) {
                if (!byId.has(p.id)) byId.set(p.id, p);
              }
              const merged = Array.from(byId.values()).sort((a, b) =>
                b.updatedAt.localeCompare(a.updatedAt)
              );
              setSavedPlans(merged);
            }
          }
        }
      } catch {
        // Keep local plans if network request fails
      } finally {
        if (!cancelled) setLoadingSaved(false);
      }
    };
    void loadSaved();
    return () => {
      cancelled = true;
    };
  }, []);

  // Advance conversion stage message gently while AI is working
  useEffect(() => {
    if (!isConverting) {
      setStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStageIndex((prev) =>
        prev < CONVERSION_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 3500);
    return () => window.clearInterval(timer);
  }, [isConverting]);

  const persistLocalPlans = (list: BilingualLessonPlanRecord[]) => {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleFileUpload = async (file: File) => {
    setErrorMsg(null);
    setUploadNotice(null);

    const validation = validateDocumentFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error ?? "Định dạng tệp không được hỗ trợ.");
      return;
    }

    setUploading(true);
    setUploadProgress(15);

    const defaultCourse = courses.find((c) => c.subjectId === subjectId);
    const defaultTopic = defaultCourse
      ? topics.find((t) => t.courseId === defaultCourse.id)
      : undefined;
    const defaultLesson = lessons.find((l) => l.subjectId === subjectId);

    try {
      const response = await uploadDocumentFile(
        file,
        {
          subjectId: activeSubject?.id ?? subjectId,
          subjectName: activeSubject?.name ?? "Chuyên môn",
          courseId: defaultCourse?.id,
          courseTitle: defaultCourse?.title,
          topicId: defaultTopic?.id,
          topicTitle: defaultTopic?.title,
          lessonId: defaultLesson?.id,
          lessonTitle: defaultLesson?.title,
          gradeLevel,
          autoClassify: true,
        },
        {
          onUploadProgress: (pct) => setUploadProgress(pct),
        }
      );

      if (!response.ok || !response.document) {
        throw new Error(
          response.error || "Không thể tải và trích xuất nội dung giáo án."
        );
      }

      const doc = response.document;
      addDocument(doc);
      setUploadedDoc(doc);
      setSelectedDocId(doc.id);
      setTitleVi(doc.title);
      setSourceText(doc.extractedText || "");
      setSourceFileName(doc.fileName);
      setSourceFileType(doc.fileType);
      setUploadNotice(
        response.warningMessage ||
          `Đã trích xuất xong ${doc.extractedText.length.toLocaleString("vi-VN")} ký tự từ "${doc.fileName}" (${doc.fileType}). Nhấn "Chuyển sang giáo án song ngữ" để bắt đầu.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Lỗi tải lên và trích xuất giáo án."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSelectLibraryDoc = (docId: string) => {
    setSelectedDocId(docId);
    const doc = documents.find((d) => d.id === docId);
    if (!doc) return;
    setUploadedDoc(doc);
    setSubjectId(doc.subjectId || subjectId);
    setTitleVi(doc.title);
    setSourceText(doc.extractedText || "");
    setSourceFileName(doc.fileName);
    setSourceFileType(doc.fileType);
    setErrorMsg(null);
  };

  const handleSelectExistingLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    const lesson = lessons.find((l) => l.id === lessonId);
    if (!lesson) return;
    const assembled = [
      `BÀI HỌC: ${lesson.title}`,
      lesson.description ? `Mô tả: ${lesson.description}` : "",
      lesson.objectives.length > 0
        ? `I. MỤC TIÊU\n- ${lesson.objectives.join("\n- ")}`
        : "",
      lesson.content ? `II. NỘI DUNG TRỌNG TÂM\n${lesson.content}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    setTitleVi(lesson.title);
    setSourceText(assembled);
    setSourceFileName(`${lesson.title}.txt`);
    setSourceFileType("TEXT");
    setErrorMsg(null);
  };

  const handleConvert = async () => {
    setErrorMsg(null);
    setRuntimeNotice(null);
    setSavedToast(null);

    const trimmedSource = sourceText.trim();
    if (trimmedSource.length < 20) {
      setErrorMsg(
        "Vui lòng tải lên tệp giáo án (DOCX, PPTX, PDF), chọn từ Kho tài liệu, hoặc dán nội dung giáo án (tối thiểu 20 ký tự) trước khi chuyển đổi."
      );
      return;
    }

    const effectiveTitle =
      titleVi.trim() ||
      uploadedDoc?.title ||
      `Giáo án song ngữ — ${activeSubject?.name ?? "Chuyên môn"}`;

    setIsConverting(true);
    try {
      const res = await fetch("/api/bilingual-lesson-plans/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleVi: effectiveTitle,
          subjectId: activeSubject?.id ?? subjectId,
          subjectName: activeSubject?.name ?? "Chuyên môn",
          gradeLevel: gradeLevel.trim() || "THPT",
          lessonId: selectedLessonId || uploadedDoc?.lessonId || undefined,
          lessonTitle: uploadedDoc?.lessonTitle || undefined,
          documentId: uploadedDoc?.id || selectedDocId || undefined,
          sourceFileName: sourceFileName || `${effectiveTitle}.docx`,
          sourceFileType,
          sourceText: trimmedSource,
          layoutMode,
          englishLevel,
          includeGlossary,
          includeClassroomCues,
          customInstruction: customInstruction.trim() || undefined,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        runtimeMode?: "ai" | "demo";
        provider?: string;
        model?: string;
        titleEn?: string;
        blocks?: BilingualBlockItem[];
        glossary?: BilingualGlossaryItem[];
        notice?: string;
      };

      if (!res.ok || !json.ok || !Array.isArray(json.blocks)) {
        throw new Error(
          json.error || "Không thể chuyển đổi giáo án sang song ngữ."
        );
      }

      const now = new Date().toISOString();
      const plan: BilingualLessonPlanRecord = {
        id: `bplan-${Date.now()}`,
        titleVi: effectiveTitle,
        titleEn: json.titleEn || effectiveTitle,
        subjectId: activeSubject?.id ?? subjectId,
        subjectName: activeSubject?.name ?? "Chuyên môn",
        gradeLevel: gradeLevel.trim() || "THPT",
        lessonId: selectedLessonId || uploadedDoc?.lessonId || undefined,
        lessonTitle: uploadedDoc?.lessonTitle || undefined,
        documentId: uploadedDoc?.id || selectedDocId || undefined,
        sourceFileName: sourceFileName || `${effectiveTitle}.docx`,
        sourceFileType,
        layoutMode,
        englishLevel,
        includeGlossary,
        includeClassroomCues,
        blocks: json.blocks,
        glossary: json.glossary ?? [],
        runtimeMode: json.runtimeMode ?? "demo",
        provider: json.provider ?? "demo",
        model: json.model ?? "demo-bilingual-converter",
        createdAt: now,
        updatedAt: now,
      };

      setActivePlan(plan);
      if (json.notice) setRuntimeNotice(json.notice);

      // Auto-save to local library + Supabase so the teacher never loses generated work
      const nextSaved = [plan, ...savedPlans.filter((p) => p.id !== plan.id)];
      setSavedPlans(nextSaved);
      persistLocalPlans(nextSaved);
      void fetch("/api/bilingual-lesson-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      }).catch(() => {});
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi chuyển giáo án sang song ngữ."
      );
    } finally {
      setIsConverting(false);
    }
  };

  const handleSaveActivePlan = async () => {
    if (!activePlan) return;
    setSaving(true);
    setSavedToast(null);
    setErrorMsg(null);
    const updated: BilingualLessonPlanRecord = {
      ...activePlan,
      updatedAt: new Date().toISOString(),
    };
    setActivePlan(updated);
    const nextList = [updated, ...savedPlans.filter((p) => p.id !== updated.id)];
    setSavedPlans(nextList);
    persistLocalPlans(nextList);

    try {
      const res = await fetch("/api/bilingual-lesson-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        warning?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Không thể đồng bộ lên máy chủ.");
      }
      setSavedToast(
        json.warning || "Đã lưu giáo án song ngữ thành công!"
      );
    } catch (err) {
      setSavedToast("Đã lưu tạm trên trình duyệt.");
      setErrorMsg(
        err instanceof Error ? err.message : "Chưa đồng bộ được lên Supabase."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSavedPlan = async (planId: string) => {
    const nextList = savedPlans.filter((p) => p.id !== planId);
    setSavedPlans(nextList);
    persistLocalPlans(nextList);
    if (activePlan?.id === planId) {
      setActivePlan(null);
    }
    try {
      await fetch(
        `/api/bilingual-lesson-plans?id=${encodeURIComponent(planId)}`,
        { method: "DELETE" }
      );
    } catch {
      // Already removed locally
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Giáo án song ngữ (Việt – Anh)"
        description="Tải lên giáo án Word (.docx), PowerPoint (.pptx) hoặc PDF — AI tự động giữ nguyên cấu trúc chuyên môn, chuyển sang giáo án song ngữ và xuất Word (.docx) 2 cột hoặc xen kẽ."
        action={
          <Badge variant={aiRuntime.configured ? "success" : "warning"}>
            {aiRuntime.configured
              ? `AI sẵn sàng: ${aiRuntime.model}`
              : "Chế độ Demo (chưa có AI API key)"}
          </Badge>
        }
      />

      {errorMsg ? (
        <ErrorBanner
          title="Chưa thể thực hiện"
          description={errorMsg}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setErrorMsg(null)}
            >
              Đóng thông báo
            </Button>
          }
        />
      ) : null}

      {runtimeNotice ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{runtimeNotice}</p>
        </div>
      ) : null}

      {/* Step 1: Upload / Choose Lesson Plan Source + Conversion Settings */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Upload className="h-4 w-4 text-blue-600" />
              Bước 1: Chọn hoặc tải lên giáo án nguồn
            </CardTitle>
            <CardDescription>
              Hỗ trợ đầy đủ Word (.docx chuẩn 5512), PowerPoint (.pptx theo slide) và PDF (tối đa {MAX_DOCUMENT_SIZE_LABEL}).
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Source mode tabs */}
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSourceTab("upload")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors",
                  sourceTab === "upload"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <FileUp className="h-3.5 w-3.5" />
                Tải file lên
              </button>
              <button
                type="button"
                onClick={() => setSourceTab("library")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors",
                  sourceTab === "library"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Kho tài liệu ({documents.length})
              </button>
              <button
                type="button"
                onClick={() => setSourceTab("paste")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors",
                  sourceTab === "paste"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <FileText className="h-3.5 w-3.5" />
                Dán / Chọn bài
              </button>
            </div>

            {sourceTab === "upload" ? (
              <div className="space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileUpload(file);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                    isDragging
                      ? "border-blue-500 bg-blue-50/70"
                      : "border-slate-200 bg-slate-50/60 hover:border-blue-300"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_FILE_EXTENSIONS}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileUpload(file);
                      e.target.value = "";
                    }}
                  />
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                    {uploading ? (
                      <Loader2 className="h-6 w-6 animate-spin" />
                    ) : (
                      <FileUp className="h-6 w-6" />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    Kéo thả giáo án Word (.docx), PowerPoint (.pptx) hoặc PDF vào đây
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Giữ nguyên heading, bảng biểu 5512 và cấu trúc từng slide • Tối đa {MAX_DOCUMENT_SIZE_LABEL}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-4"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? "Đang tải & trích xuất..." : "Chọn tệp giáo án từ máy"}
                  </Button>
                </div>

                {uploading ? (
                  <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                    <div className="flex items-center justify-between text-xs font-medium text-blue-800">
                      <span>Đang tải lên và trích xuất cấu trúc giáo án...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} />
                  </div>
                ) : null}

                {uploadNotice ? (
                  <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{uploadNotice}</span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {sourceTab === "library" ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-600">
                  Chọn giáo án đã có trong Kho tài liệu
                </label>
                <select
                  value={selectedDocId}
                  onChange={(e) => handleSelectLibraryDoc(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Chọn tài liệu (DOCX, PPTX, PDF, TXT) --</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      [{doc.fileType}] {doc.title} — {doc.subjectName} (
                      {doc.fileSizeLabel})
                    </option>
                  ))}
                </select>
                {uploadedDoc ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <strong>{uploadedDoc.fileName}</strong> • {uploadedDoc.fileType} •{" "}
                    {formatFileSize(uploadedDoc.fileSizeBytes)} • Đã trích xuất{" "}
                    <strong>
                      {uploadedDoc.extractedText.length.toLocaleString("vi-VN")}
                    </strong>{" "}
                    ký tự.
                  </div>
                ) : null}
              </div>
            ) : null}

            {sourceTab === "paste" ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Chọn nhanh từ bài học đã tạo hoặc dùng mẫu Công văn 5512
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTitleVi(
                        "Bài 1: Hệ điều hành máy tính và thiết bị di động (Mẫu 5512)"
                      );
                      setSourceText(SAMPLE_5512_TEXT);
                      setSourceFileName("GiaoAn_5512_HeDieuHanh.docx");
                      setSourceFileType("DOCX");
                    }}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Nạp giáo án mẫu 5512
                  </Button>
                </div>
                <select
                  value={selectedLessonId}
                  onChange={(e) => handleSelectExistingLesson(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Hoặc nạp từ bài học có sẵn --</option>
                  {subjectLessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* Extracted / editable source preview */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tên bài dạy / Tiêu đề giáo án
                </label>
                <Input
                  value={titleVi}
                  onChange={(e) => setTitleVi(e.target.value)}
                  placeholder="Ví dụ: Bài 12: Thuật toán và Cấu trúc lặp trong Python"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Nội dung giáo án trích xuất (có thể rà soát / chỉnh nhanh trước khi dịch)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {sourceText.length.toLocaleString("vi-VN")} ký tự
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Sau khi tải file Word/PPTX/PDF lên, nội dung trích xuất sẽ xuất hiện ở đây. Bạn cũng có thể dán trực tiếp giáo án tiếng Việt vào ô này..."
                  className="w-full rounded-lg border border-slate-200 p-3 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Bilingual Conversion Configuration */}
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Languages className="h-4 w-4 text-blue-600" />
              Bước 2: Tùy chọn giáo án song ngữ
            </CardTitle>
            <CardDescription>
              Thiết lập môn học, mức độ tiếng Anh và kiểu trình bày ưu tiên.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Môn học
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Cấp học / Khối lớp
                </label>
                <Input
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  placeholder="VD: Lớp 11 – THPT"
                />
              </div>
            </div>

            {/* Layout mode selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Kiểu trình bày song ngữ (có thể đổi lại bất cứ lúc nào khi xuất Word)
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  ["two_column", "interleaved"] as BilingualLayoutMode[]
                ).map((mode) => {
                  const meta = BILINGUAL_LAYOUT_MODES[mode];
                  const selected = layoutMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setLayoutMode(mode)}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all",
                        selected
                          ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-200"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        {mode === "two_column" ? (
                          <Columns2 className="h-3.5 w-3.5 text-blue-600" />
                        ) : (
                          <AlignJustify className="h-3.5 w-3.5 text-blue-600" />
                        )}
                        {meta.shortLabel}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-500">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* English Level */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                Mức độ Tiếng Anh trong giáo án
              </label>
              <div className="space-y-2">
                {(
                  ["basic", "natural", "academic"] as BilingualEnglishLevel[]
                ).map((lvl) => {
                  const meta = BILINGUAL_ENGLISH_LEVELS[lvl];
                  const selected = englishLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEnglishLevel(lvl)}
                      className={cn(
                        "w-full rounded-xl border px-3 py-2.5 text-left transition-all",
                        selected
                          ? "border-blue-500 bg-blue-50/60 ring-1 ring-blue-200"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {meta.label}
                        </span>
                        <Badge
                          variant={selected ? "default" : "outline"}
                          className="text-[10px]"
                        >
                          {meta.badge}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feature Toggles */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Kèm Bảng thuật ngữ chuyên môn (Glossary)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Trích xuất từ khóa chuyên ngành + IPA + ví dụ ở cuối giáo án
                  </p>
                </div>
                <Switch
                  checked={includeGlossary}
                  onCheckedChange={setIncludeGlossary}
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-2.5">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Kèm câu nói gợi ý trên lớp (Classroom Cues)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    1–2 câu tiếng Anh tự nhiên giáo viên dùng ngay ở mỗi hoạt động
                  </p>
                </div>
                <Switch
                  checked={includeClassroomCues}
                  onCheckedChange={setIncludeClassroomCues}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Yêu cầu thêm cho AI (tùy chọn)
              </label>
              <Input
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                placeholder="VD: Giữ nguyên công thức/đoạn code, ưu tiên câu ngắn dễ đọc..."
              />
            </div>

            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={isConverting || uploading || sourceText.trim().length < 20}
              onClick={() => void handleConvert()}
            >
              {isConverting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {isConverting
                ? "Đang chuyển sang giáo án song ngữ..."
                : "Chuyển sang giáo án song ngữ"}
            </Button>

            {isConverting ? (
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-800">
                <p className="font-semibold">
                  Tiến trình AI ({stageIndex + 1}/{CONVERSION_STAGES.length})
                </p>
                <p className="mt-1">{CONVERSION_STAGES[stageIndex]}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Step 3: Active Bilingual Lesson Plan Editor & Export Workspace */}
      {activePlan ? (
        <BilingualEditorPanel
          plan={activePlan}
          onChangePlan={setActivePlan}
          onSavePlan={handleSaveActivePlan}
          saving={saving}
          savedNotice={savedToast}
        />
      ) : null}

      {/* Saved Bilingual Lesson Plans Library */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Giáo án song ngữ đã lưu ({savedPlans.length})
          </CardTitle>
          <CardDescription>
            Mở lại bất kỳ giáo án song ngữ nào để chỉnh sửa, đổi bố cục hoặc xuất lại file Word (.docx) / PDF.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingSaved ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải danh sách giáo án song ngữ đã lưu...
            </div>
          ) : savedPlans.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              Chưa có giáo án song ngữ nào được lưu. Hãy tải một giáo án ở trên và bấm &ldquo;Chuyển sang giáo án song ngữ&rdquo;.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {savedPlans.map((plan) => {
                const isSelected = activePlan?.id === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={cn(
                      "flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors",
                      isSelected
                        ? "border-blue-400 bg-blue-50/40"
                        : "border-slate-200 bg-white hover:border-blue-200"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActivePlan(plan);
                        setSavedToast(null);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {plan.sourceFileType}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {BILINGUAL_LAYOUT_MODES[plan.layoutMode].shortLabel}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {plan.blocks.length} mục
                        </Badge>
                      </div>
                      <p className="mt-1.5 truncate text-sm font-semibold text-slate-900">
                        {plan.titleVi}
                      </p>
                      {plan.titleEn ? (
                        <p className="truncate text-xs font-medium text-blue-700">
                          {plan.titleEn}
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] text-slate-500">
                        {plan.subjectName} • {plan.gradeLevel}
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs text-blue-700 hover:bg-blue-50"
                      >
                        <Link
                          href={`/speaking?mode=teaching-practice&bilingualPlan=${encodeURIComponent(
                            plan.id
                          )}`}
                        >
                          <Mic className="h-3.5 w-3.5" />
                          Tập giảng
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0 text-slate-400 hover:text-red-600"
                        onClick={() => void handleDeleteSavedPlan(plan.id)}
                        aria-label={`Xóa giáo án song ngữ ${plan.titleVi}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
