"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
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
  CourseItem,
  DocumentItem,
  DocumentProcessingStatus,
  LessonItem,
  SubjectItem,
  TopicItem,
} from "@/types";

interface DocumentUploadPanelProps {
  subjects: SubjectItem[];
  courses: CourseItem[];
  topics: TopicItem[];
  lessons: LessonItem[];
  onUploadCompleted: (doc: DocumentItem, warning?: string) => void;
}

interface UploadTaskState {
  file: File;
  progress: number;
  status: DocumentProcessingStatus;
  error?: string;
  warning?: string;
  resultDocument?: DocumentItem;
}

const STATUS_LABELS: Record<
  DocumentProcessingStatus,
  { label: string; badgeVariant: "outline" | "warning" | "success" }
> = {
  uploaded: { label: "Uploaded", badgeVariant: "outline" },
  processing: { label: "Processing", badgeVariant: "warning" },
  completed: { label: "Completed", badgeVariant: "success" },
  failed: { label: "Failed", badgeVariant: "warning" },
};

export function DocumentUploadPanel({
  subjects,
  courses,
  topics,
  lessons,
  onUploadCompleted,
}: DocumentUploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [subjectId, setSubjectId] = useState(
    subjects[0]?.id ?? "sub-informatics"
  );
  const [courseId, setCourseId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [autoClassify, setAutoClassify] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [task, setTask] = useState<UploadTaskState | null>(null);

  const filteredCourses = useMemo(
    () => courses.filter((c) => c.subjectId === subjectId),
    [courses, subjectId]
  );

  const filteredTopics = useMemo(
    () =>
      courseId
        ? topics.filter((t) => t.courseId === courseId)
        : topics.filter((t) => t.subjectId === subjectId),
    [topics, courseId, subjectId]
  );

  const filteredLessons = useMemo(() => {
    if (topicId) return lessons.filter((l) => l.topicId === topicId);
    if (courseId) return lessons.filter((l) => l.courseId === courseId);
    return lessons.filter((l) => l.subjectId === subjectId);
  }, [lessons, topicId, courseId, subjectId]);

  const startUpload = async (file: File) => {
    const check = validateDocumentFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!check.valid) {
      setTask({
        file,
        progress: 0,
        status: "failed",
        error: check.error ?? "Tệp không hợp lệ.",
      });
      return;
    }

    const selectedSubject =
      subjects.find((s) => s.id === subjectId) ?? subjects[0];
    const selectedCourse = courses.find((c) => c.id === courseId);
    const selectedTopic = topics.find((t) => t.id === topicId);
    const selectedLesson = lessons.find((l) => l.id === lessonId);

    setTask({
      file,
      progress: 12,
      status: "uploaded",
    });

    const response = await uploadDocumentFile(
      file,
      {
        subjectId: selectedSubject?.id ?? "sub-informatics",
        subjectName: selectedSubject?.name ?? "Tin học",
        courseId: selectedCourse?.id,
        courseTitle: selectedCourse?.title,
        topicId: selectedTopic?.id,
        topicTitle: selectedTopic?.title,
        lessonId: selectedLesson?.id,
        lessonTitle: selectedLesson?.title,
        gradeLevel: selectedCourse?.gradeLevel || selectedSubject?.educationLevel || "THPT",
        autoClassify,
      },
      {
        onUploadProgress: (percent) => {
          setTask((prev) => (prev ? { ...prev, progress: percent } : prev));
        },
        onStatusChange: (status) => {
          setTask((prev) => (prev ? { ...prev, status } : prev));
        },
      }
    );

    if (!response.ok || !response.document) {
      setTask({
        file,
        progress: 100,
        status: "failed",
        error: response.error ?? "Không thể xử lý tệp. Vui lòng thử lại.",
      });
      return;
    }

    // Create local browser preview URL for immediate PDF/Image viewing in Document Viewer
    const isPreviewable =
      response.document.fileType === "PDF" ||
      response.document.fileType === "JPG" ||
      response.document.fileType === "PNG" ||
      response.document.fileType === "WEBP";
    const localPreviewUrl = isPreviewable ? URL.createObjectURL(file) : undefined;

    const finalDoc: DocumentItem = {
      ...response.document,
      previewUrl: localPreviewUrl,
    };

    setTask({
      file,
      progress: 100,
      status: "completed",
      warning: response.warningMessage,
      resultDocument: finalDoc,
    });

    onUploadCompleted(finalDoc, response.warningMessage);
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void startUpload(file);
    }
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void startUpload(file);
    }
  };

  const isBusy = task?.status === "uploaded" || task?.status === "processing";

  return (
    <Card className="border-blue-200/80 bg-gradient-to-br from-blue-50/50 via-white to-white">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-blue-600" />
          Tải tài liệu & Trích xuất nội dung tự động
        </CardTitle>
        <CardDescription>
          Hỗ trợ PDF, DOCX, PPTX, TXT và ảnh JPG, PNG, WEBP (tối đa{" "}
          {MAX_DOCUMENT_SIZE_LABEL}). Nội dung được kiểm tra và trích xuất văn bản trên máy chủ trước khi tạo bài học AI.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Cascading Metadata Selectors */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label
              htmlFor="doc-meta-subject"
              className="text-xs font-medium text-slate-700"
            >
              Môn học
            </label>
            <select
              id="doc-meta-subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setCourseId("");
                setTopicId("");
                setLessonId("");
              }}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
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
              htmlFor="doc-meta-course"
              className="text-xs font-medium text-slate-700"
            >
              Khóa học
            </label>
            <select
              id="doc-meta-course"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setTopicId("");
                setLessonId("");
              }}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Chọn khóa học (tùy chọn) --</option>
              {filteredCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="doc-meta-topic"
              className="text-xs font-medium text-slate-700"
            >
              Chủ đề
            </label>
            <select
              id="doc-meta-topic"
              value={topicId}
              onChange={(e) => {
                setTopicId(e.target.value);
                setLessonId("");
              }}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Chọn chủ đề (tùy chọn) --</option>
              {filteredTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="doc-meta-lesson"
              className="text-xs font-medium text-slate-700"
            >
              Bài học
            </label>
            <select
              id="doc-meta-lesson"
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Chọn bài học (tùy chọn) --</option>
              {filteredLessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Cho AI tự đề xuất phân loại sau khi phân tích nội dung
              </p>
              <p className="text-[11px] text-slate-500">
                Tự nhận diện từ khóa chuyên môn để gợi ý môn học và chủ đề sát nhất
              </p>
            </div>
          </div>
          <Switch
            checked={autoClassify}
            onCheckedChange={setAutoClassify}
            aria-label="Cho AI tự đề xuất phân loại"
          />
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-all",
            isDragging
              ? "border-blue-600 bg-blue-50/80"
              : "border-blue-200 bg-white hover:border-blue-300"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_FILE_EXTENSIONS}
            onChange={handleFileInput}
            className="hidden"
            id="stage5-document-file-input"
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            {isBusy ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <FileUp className="h-6 w-6" />
            )}
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            {isDragging
              ? "Thả tệp vào đây để bắt đầu tải lên..."
              : "Kéo thả tệp giáo án vào đây hoặc chọn từ máy tính"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            PDF • DOCX • PPTX • TXT • JPG • PNG • WEBP (tối đa{" "}
            {MAX_DOCUMENT_SIZE_LABEL})
          </p>
          <Button
            type="button"
            className="mt-4"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            {isBusy ? "Đang tải lên & trích xuất..." : "Chọn file từ máy"}
          </Button>
        </div>

        {/* Upload Progress & Status Bar */}
        {task ? (
          <div
            className={cn(
              "rounded-xl border p-4",
              task.status === "failed"
                ? "border-red-200 bg-red-50/60"
                : task.status === "completed"
                  ? "border-emerald-200 bg-emerald-50/50"
                  : "border-blue-200 bg-blue-50/40"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {task.status === "failed" ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                ) : task.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
                )}
                <span className="truncate text-sm font-semibold text-slate-900">
                  {task.file.name}
                </span>
                <span className="text-xs text-slate-500">
                  ({formatFileSize(task.file.size)})
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant={STATUS_LABELS[task.status].badgeVariant}>
                  {STATUS_LABELS[task.status].label}
                </Badge>
                {task.status === "failed" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void startUpload(task.file)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="mt-3 space-y-1">
              <Progress value={task.progress} />
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  {task.status === "uploaded" && "Đã tải lên máy chủ..."}
                  {task.status === "processing" &&
                    "Đang trích xuất văn bản & phân tích cấu trúc..."}
                  {task.status === "completed" &&
                    "Hoàn tất trích xuất nội dung và thêm vào Document Library."}
                  {task.status === "failed" && (task.error ?? "Xử lý thất bại.")}
                </span>
                <span className="font-semibold">{task.progress}%</span>
              </div>
            </div>

            {task.warning ? (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {task.warning}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
