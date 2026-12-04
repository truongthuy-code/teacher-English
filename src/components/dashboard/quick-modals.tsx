"use client";

import { useRef, useState } from "react";
import { Check, Loader2, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import { cn } from "@/lib/utils";
import type { DocumentFileType, DocumentItem, SubjectItem } from "@/types";

interface AddSubjectModalProps {
  open: boolean;
  subjects: SubjectItem[];
  onClose: () => void;
  onToggleSubject: (subjectId: string) => void;
  onCreateCustomSubject: (input: { name: string; englishName: string }) => void;
}

export function AddSubjectModal({
  open,
  subjects,
  onClose,
  onToggleSubject,
  onCreateCustomSubject,
}: AddSubjectModalProps) {
  const [customName, setCustomName] = useState("");
  const [customEnglish, setCustomEnglish] = useState("");

  if (!open) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onCreateCustomSubject({
      name: customName.trim(),
      englishName: customEnglish.trim(),
    });
    setCustomName("");
    setCustomEnglish("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-subject-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="add-subject-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Thêm môn học giảng dạy
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Chọn nhanh môn học phổ thông hoặc tạo chuyên đề riêng của bạn.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Đóng hộp thoại thêm môn học"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {subjects.map((subject) => {
            const Icon = getSubjectIcon(subject.slug);
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => onToggleSubject(subject.id)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                  subject.isSelected
                    ? "border-blue-600 bg-blue-50 font-semibold text-blue-900"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-blue-600" />
                  <span className="truncate">{subject.name}</span>
                </span>
                {subject.isSelected ? (
                  <Check className="h-4 w-4 shrink-0 text-blue-600" />
                ) : (
                  <Plus className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleCreate}
          className="mt-5 space-y-3 border-t border-slate-100 pt-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Hoặc tạo môn học / chuyên đề khác
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Tên môn (VD: STEM Robotics)"
            />
            <Input
              value={customEnglish}
              onChange={(e) => setCustomEnglish(e.target.value)}
              placeholder="Tên tiếng Anh (tùy chọn)"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Xong
            </Button>
            <Button type="submit" disabled={!customName.trim()}>
              <Plus className="h-4 w-4" />
              Tạo & thêm môn
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface QuickUploadModalProps {
  open: boolean;
  subjects: SubjectItem[];
  onClose: () => void;
  onUploaded: (doc: DocumentItem) => void;
}

function detectFileType(fileName: string): DocumentFileType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "PDF";
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) return "DOCX";
  if (lower.endsWith(".pptx") || lower.endsWith(".ppt")) return "PPTX";
  if (lower.endsWith(".txt")) return "TXT";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "JPG";
  if (lower.endsWith(".png")) return "PNG";
  if (lower.endsWith(".webp")) return "WEBP";
  return null;
}

export function QuickUploadModal({
  open,
  subjects,
  onClose,
  onUploaded,
}: QuickUploadModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [subjectId, setSubjectId] = useState(
    subjects[0]?.id ?? "sub-informatics"
  );
  const [gradeLevel, setGradeLevel] = useState("Lớp 10");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const createDemoDoc = (
    fileName: string,
    fileType: DocumentFileType,
    sizeLabel: string
  ) => {
    const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
    setLoading(true);
    setError(null);
    window.setTimeout(() => {
      const doc: DocumentItem = {
        id: `doc-demo-${Date.now()}`,
        title: fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
        fileName,
        fileType,
        fileSizeBytes: 1126400,
        fileSizeLabel: sizeLabel,
        subjectId: subject.id,
        subjectName: subject.name,
        gradeLevel,
        extractedText: `# ${fileName}\nNội dung giáo án mẫu sẵn sàng cho bước tạo bài học tiếng Anh 4 cấp độ.`,
        pageCount: 2,
        uploadedAt: "Vừa xong",
        status: "ready",
        processingStatus: "completed",
        extractedSentences: 18,
        generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
        summary:
          "Tài liệu vừa tải lên. Bạn có thể mở Kho tài liệu để xem văn bản trích xuất chi tiết.",
      };
      onUploaded(doc);
      setLoading(false);
      onClose();
    }, 550);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const type = detectFileType(file.name);
    if (!type) {
      setError("Vui lòng chọn tệp PDF, Word (.docx), PowerPoint (.pptx) hoặc .txt.");
      e.target.value = "";
      return;
    }
    const sizeMb = `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`;
    createDemoDoc(file.name, type, sizeMb);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-upload-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="quick-upload-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Tải giáo án / tài liệu nhanh
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Chọn môn học và tải lên tệp PDF, Word hoặc PowerPoint.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Đóng hộp thoại tải tài liệu"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 space-y-4">
          {error ? <ErrorBanner title={error} /> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="quick-upload-subject"
                className="text-xs font-medium text-slate-700"
              >
                Môn học
              </label>
              <select
                id="quick-upload-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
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
                htmlFor="quick-upload-grade"
                className="text-xs font-medium text-slate-700"
              >
                Khối lớp
              </label>
              <Input
                id="quick-upload-grade"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/30 p-6 text-center">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.pptx,.txt,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              className="hidden"
            />
            {loading ? (
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            ) : (
              <Upload className="h-7 w-7 text-blue-600" />
            )}
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {loading ? "Đang thêm vào kho tài liệu..." : "Chọn tệp từ máy tính"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PDF, DOCX, PPTX, TXT, JPG, PNG, WEBP
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={loading}
                onClick={() => fileRef.current?.click()}
              >
                Chọn tệp giáo án
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() =>
                  createDemoDoc(
                    "GiaoAn_ThucHanh_BaiMoi.docx",
                    "DOCX",
                    "1.1 MB"
                  )
                }
              >
                Thử với giáo án mẫu
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
