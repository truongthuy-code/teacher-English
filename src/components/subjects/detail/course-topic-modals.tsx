"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  FileText,
  Pencil,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn, LEARNING_LEVELS, LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type {
  CourseItem,
  DocumentItem,
  LearningLevel,
  LessonItem,
  LessonStatus,
  TopicItem,
} from "@/types";
import type { CreateLessonInput } from "@/components/providers/demo-store-provider";

// === Course Form Modal ===
interface CourseFormModalProps {
  open: boolean;
  editingCourse?: CourseItem | null;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    gradeLevel: string;
    description: string;
    isActive: boolean;
  }) => void;
}

export function CourseFormModal({
  open,
  editingCourse,
  onClose,
  onSubmit,
}: CourseFormModalProps) {
  const [title, setTitle] = useState("");
  const [gradeLevel, setGradeLevel] = useState("Lớp 11");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (editingCourse) {
      setTitle(editingCourse.title);
      setGradeLevel(editingCourse.gradeLevel);
      setDescription(editingCourse.description);
      setIsActive(editingCourse.isActive);
    } else {
      setTitle("");
      setGradeLevel("Lớp 11");
      setDescription("");
      setIsActive(true);
    }
  }, [open, editingCourse]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      gradeLevel: gradeLevel.trim(),
      description: description.trim(),
      isActive,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingCourse ? "Chỉnh sửa khóa học" : "Tạo khóa học mới"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Ví dụ: Tin học 11 – Kết nối tri thức, Toán 10 – Chân trời sáng tạo...
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="course-title" className="text-xs font-medium text-slate-700">
                Tên khóa học <span className="text-red-500">*</span>
              </label>
              <Input
                id="course-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Tin học 11 – Kết nối tri thức"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="course-grade" className="text-xs font-medium text-slate-700">
                Khối lớp
              </label>
              <Input
                id="course-grade"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="VD: Lớp 11"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-desc" className="text-xs font-medium text-slate-700">
              Mô tả khóa học
            </label>
            <textarea
              id="course-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tóm tắt chương trình hoặc bộ sách giáo khoa..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div>
              <p className="text-sm font-medium text-slate-900">
                Đánh dấu là khóa học đang học
              </p>
              <p className="text-xs text-slate-500">
                Ưu tiên hiển thị khóa học này đầu tiên khi mở môn học
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              {editingCourse ? "Lưu khóa học" : "Tạo khóa học"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// === Topic Form Modal ===
interface TopicFormModalProps {
  open: boolean;
  editingTopic?: TopicItem | null;
  onClose: () => void;
  onSubmit: (values: { title: string; description: string }) => void;
}

export function TopicFormModal({
  open,
  editingTopic,
  onClose,
  onSubmit,
}: TopicFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingTopic) {
      setTitle(editingTopic.title);
      setDescription(editingTopic.description);
    } else {
      setTitle("");
      setDescription("");
    }
  }, [open, editingTopic]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), description: description.trim() });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingTopic ? "Chỉnh sửa chủ đề" : "Thêm chủ đề mới"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Nhóm các bài học theo từng chương hoặc chủ đề chuyên môn.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="topic-title" className="text-xs font-medium text-slate-700">
              Tên chủ đề <span className="text-red-500">*</span>
            </label>
            <Input
              id="topic-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Hệ điều hành, Cơ sở dữ liệu..."
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="topic-desc" className="text-xs font-medium text-slate-700">
              Mô tả chủ đề
            </label>
            <textarea
              id="topic-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú nội dung trọng tâm của chủ đề..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              {editingTopic ? "Lưu chủ đề" : "Thêm chủ đề"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// === Lesson Form Modal (Manual Add / Edit Lesson) ===
interface LessonFormModalProps {
  open: boolean;
  subjectId: string;
  courseId: string;
  defaultTopicId: string;
  topics: TopicItem[];
  documents: DocumentItem[];
  editingLesson?: LessonItem | null;
  onClose: () => void;
  onSubmit: (values: CreateLessonInput) => void;
}

export function LessonFormModal({
  open,
  subjectId,
  courseId,
  defaultTopicId,
  topics,
  documents,
  editingLesson,
  onClose,
  onSubmit,
}: LessonFormModalProps) {
  const [topicId, setTopicId] = useState(defaultTopicId);
  const [title, setTitle] = useState("");
  const [englishTitle, setEnglishTitle] = useState("");
  const [description, setDescription] = useState("");
  const [objectivesText, setObjectivesText] = useState("");
  const [content, setContent] = useState("");
  const [keywordsText, setKeywordsText] = useState("");
  const [relatedDocumentIds, setRelatedDocumentIds] = useState<string[]>([]);
  const [status, setStatus] = useState<LessonStatus>("not_started");
  const [recommendedLevel, setRecommendedLevel] =
    useState<LearningLevel>("CORE");
  const [estimatedMinutes, setEstimatedMinutes] = useState(10);

  useEffect(() => {
    if (!open) return;
    if (editingLesson) {
      setTopicId(editingLesson.topicId || defaultTopicId);
      setTitle(editingLesson.title);
      setEnglishTitle(editingLesson.englishTitle);
      setDescription(editingLesson.description);
      setObjectivesText(editingLesson.objectives.join("\n"));
      setContent(editingLesson.content);
      setKeywordsText(editingLesson.keywords.join(", "));
      setRelatedDocumentIds(editingLesson.relatedDocumentIds);
      setStatus(editingLesson.status);
      setRecommendedLevel(editingLesson.recommendedLevel);
      setEstimatedMinutes(editingLesson.estimatedMinutes);
    } else {
      setTopicId(defaultTopicId || topics[0]?.id || "");
      setTitle("");
      setEnglishTitle("");
      setDescription("");
      setObjectivesText("");
      setContent("");
      setKeywordsText("");
      setRelatedDocumentIds([]);
      setStatus("not_started");
      setRecommendedLevel("CORE");
      setEstimatedMinutes(10);
    }
  }, [open, editingLesson, defaultTopicId, topics]);

  if (!open) return null;

  const toggleDoc = (docId: string) => {
    setRelatedDocumentIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const objectives = objectivesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const keywords = keywordsText
      .split(",")
      .map((kw) => kw.trim())
      .filter(Boolean);

    onSubmit({
      subjectId,
      courseId,
      topicId: topicId || topics[0]?.id || "",
      title: title.trim(),
      englishTitle: englishTitle.trim() || title.trim(),
      description: description.trim(),
      objectives,
      content: content.trim(),
      keywords,
      relatedDocumentIds,
      status,
      recommendedLevel,
      estimatedMinutes,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingLesson ? "Chỉnh sửa bài học" : "Thêm bài học thủ công"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Nhập mục tiêu, nội dung, từ khóa và gắn tài liệu giáo án liên quan.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="les-title" className="text-xs font-medium text-slate-700">
                Tên bài học <span className="text-red-500">*</span>
              </label>
              <Input
                id="les-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Quản lí tệp và thư mục trên hệ điều hành"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="les-en-title" className="text-xs font-medium text-slate-700">
                Tên tiếng Anh (tùy chọn)
              </label>
              <Input
                id="les-en-title"
                value={englishTitle}
                onChange={(e) => setEnglishTitle(e.target.value)}
                placeholder="VD: File and Folder Management"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="les-topic" className="text-xs font-medium text-slate-700">
                Thuộc chủ đề
              </label>
              <select
                id="les-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="les-status" className="text-xs font-medium text-slate-700">
                Trạng thái học
              </label>
              <select
                id="les-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as LessonStatus)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="not_started">Chưa học</option>
                <option value="in_progress">Đang học</option>
                <option value="completed">Đã hoàn thành</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="les-level" className="text-xs font-medium text-slate-700">
                Cấp độ tiếng Anh
              </label>
              <select
                id="les-level"
                value={recommendedLevel}
                onChange={(e) =>
                  setRecommendedLevel(e.target.value as LearningLevel)
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {LEARNING_LEVEL_ORDER.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {LEARNING_LEVELS[lvl].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="les-desc" className="text-xs font-medium text-slate-700">
              Mô tả ngắn gọn
            </label>
            <Input
              id="les-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tóm tắt 1–2 câu về bài giảng..."
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="les-obj" className="text-xs font-medium text-slate-700">
              Mục tiêu bài học (mỗi dòng 1 mục tiêu)
            </label>
            <textarea
              id="les-obj"
              rows={3}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              placeholder={"Giải thích được khái niệm chính bằng tiếng Anh\nNêu được 3 ví dụ thực tế trên lớp"}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="les-content" className="text-xs font-medium text-slate-700">
              Nội dung bài học / Dàn ý giảng dạy
            </label>
            <textarea
              id="les-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập dàn ý kiến thức chính để AI tạo câu tiếng Anh sát giáo án..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="les-keywords" className="text-xs font-medium text-slate-700">
                Từ khóa chuyên môn (cách nhau bằng dấu phẩy)
              </label>
              <Input
                id="les-keywords"
                value={keywordsText}
                onChange={(e) => setKeywordsText(e.target.value)}
                placeholder="operating system, file manager, folder"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="les-mins" className="text-xs font-medium text-slate-700">
                Thời gian dự kiến (phút)
              </label>
              <Input
                id="les-mins"
                type="number"
                min={5}
                max={60}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 10)}
              />
            </div>
          </div>

          {documents.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">
                Tài liệu liên quan ({relatedDocumentIds.length} đã chọn)
              </p>
              <div className="grid max-h-36 gap-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 p-2.5">
                {documents.map((doc) => {
                  const checked = relatedDocumentIds.includes(doc.id);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => toggleDoc(doc.id)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                        checked
                          ? "border-blue-600 bg-blue-50 font-medium text-blue-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                        <span className="truncate">{doc.title}</span>
                      </span>
                      {checked ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              {editingLesson ? "Lưu bài học" : "Thêm bài học"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// === Lesson Detail Viewer Modal ===
interface LessonDetailModalProps {
  lesson: LessonItem | null;
  documents: DocumentItem[];
  onClose: () => void;
  onEdit: (lesson: LessonItem) => void;
}

const STATUS_LABEL_MAP: Record<
  LessonStatus,
  { label: string; variant: "outline" | "default" | "success" }
> = {
  not_started: { label: "Chưa học", variant: "outline" },
  in_progress: { label: "Đang học", variant: "default" },
  completed: { label: "Đã hoàn thành", variant: "success" },
};

export function LessonDetailModal({
  lesson,
  documents,
  onClose,
  onEdit,
}: LessonDetailModalProps) {
  if (!lesson) return null;

  const statusMeta = STATUS_LABEL_MAP[lesson.status];
  const linkedDocs = documents.filter(
    (d) =>
      lesson.relatedDocumentIds.includes(d.id) || lesson.documentId === d.id
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <Badge variant={LEARNING_LEVELS[lesson.recommendedLevel].badgeVariant}>
                {LEARNING_LEVELS[lesson.recommendedLevel].label}
              </Badge>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{lesson.title}</h2>
            <p className="text-sm font-medium text-blue-600">
              {lesson.englishTitle}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Đóng">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-5 space-y-5">
          {lesson.description ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Mô tả bài học
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {lesson.description}
              </p>
            </div>
          ) : null}

          {lesson.objectives.length > 0 ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Mục tiêu bài học
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                {lesson.objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {lesson.content ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Nội dung giảng dạy
              </p>
              <div className="mt-1.5 whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
                {lesson.content}
              </div>
            </div>
          ) : null}

          {lesson.keywords.length > 0 ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Từ khóa chuyên môn
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {lesson.keywords.map((kw) => (
                  <Badge key={kw} variant="secondary">
                    {kw}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tài liệu liên quan ({linkedDocs.length})
            </p>
            {linkedDocs.length === 0 ? (
              <p className="mt-1 text-xs text-slate-500">
                Chưa gắn giáo án nào cho bài học này. Bạn có thể bấm “Chỉnh sửa” để chọn tài liệu.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {linkedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                      <span className="truncate font-medium text-slate-800">
                        {doc.title}
                      </span>
                    </div>
                    <Badge variant="outline">{doc.fileType}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onClose();
              onEdit(lesson);
            }}
          >
            <Pencil className="h-4 w-4" />
            Chỉnh sửa bài học
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="secondary">
              <Link
                href={`/ai-generator?lesson=${lesson.id}&subject=${lesson.subjectId}`}
              >
                <Sparkles className="h-4 w-4" />
                ✨ Tạo bài học tiếng Anh bằng AI
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/learning?lesson=${lesson.id}`}>
                Học bài này
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
