"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EDUCATION_LEVEL_OPTIONS } from "@/config/profile-options";
import { SUBJECT_ICON_OPTIONS } from "@/lib/subject-icons";
import { cn } from "@/lib/utils";
import type {
  EducationLevel,
  SubjectIconKey,
  SubjectItem,
} from "@/types";

export interface SubjectFormValues {
  name: string;
  englishName: string;
  iconKey: SubjectIconKey;
  educationLevel: EducationLevel;
  category: SubjectItem["category"];
  description: string;
}

interface SubjectFormModalProps {
  open: boolean;
  editingSubject?: SubjectItem | null;
  onClose: () => void;
  onSubmit: (values: SubjectFormValues) => void;
}

export function SubjectFormModal({
  open,
  editingSubject,
  onClose,
  onSubmit,
}: SubjectFormModalProps) {
  const [name, setName] = useState("");
  const [englishName, setEnglishName] = useState("");
  const [iconKey, setIconKey] = useState<SubjectIconKey>("laptop");
  const [educationLevel, setEducationLevel] = useState<EducationLevel>("THPT");
  const [category, setCategory] =
    useState<SubjectItem["category"]>("cong-nghe");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingSubject) {
      setName(editingSubject.name);
      setEnglishName(editingSubject.englishName);
      setIconKey(editingSubject.iconKey ?? "book");
      setEducationLevel(editingSubject.educationLevel ?? "THPT");
      setCategory(editingSubject.category);
      setDescription(editingSubject.description);
    } else {
      setName("");
      setEnglishName("");
      setIconKey("book");
      setEducationLevel("THPT");
      setCategory("khac");
      setDescription("");
    }
  }, [open, editingSubject]);

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      englishName: englishName.trim(),
      iconKey,
      educationLevel,
      category,
      description: description.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-form-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="subject-form-title"
              className="text-lg font-bold text-slate-900"
            >
              {editingSubject ? "Chỉnh sửa môn học" : "Tạo môn học mới"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingSubject
                ? "Cập nhật thông tin hiển thị, biểu tượng và cấp học cho môn này."
                : "Thêm môn học bất kỳ để quản lý khóa học, chủ đề và bài học tiếng Anh."}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="sub-name"
                className="text-xs font-medium text-slate-700"
              >
                Tên môn học <span className="text-red-500">*</span>
              </label>
              <Input
                id="sub-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Tin học, Sinh học, STEM..."
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sub-en-name"
                className="text-xs font-medium text-slate-700"
              >
                Tên tiếng Anh
              </label>
              <Input
                id="sub-en-name"
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                placeholder="VD: Computer Science"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="sub-edu"
                className="text-xs font-medium text-slate-700"
              >
                Cấp học
              </label>
              <select
                id="sub-edu"
                value={educationLevel}
                onChange={(e) =>
                  setEducationLevel(e.target.value as EducationLevel)
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sub-category"
                className="text-xs font-medium text-slate-700"
              >
                Nhóm bộ môn
              </label>
              <select
                id="sub-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as SubjectItem["category"])
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="cong-nghe">Công nghệ & Tin học</option>
                <option value="khoa-hoc-tu-nhien">Khoa học tự nhiên</option>
                <option value="khoa-hoc-xa-hoi">Khoa học xã hội</option>
                <option value="ngon-ngu">Ngôn ngữ</option>
                <option value="khac">Môn học khác</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700">Chọn biểu tượng</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {SUBJECT_ICON_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = iconKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    title={opt.label}
                    onClick={() => setIconKey(opt.key)}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-xl border p-2.5 transition-all",
                      active
                        ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm"
                        : "border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:text-blue-600"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sub-desc"
              className="text-xs font-medium text-slate-700"
            >
              Mô tả môn học
            </label>
            <textarea
              id="sub-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn nội dung giảng dạy và định hướng từ vựng tiếng Anh..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              {editingSubject ? "Lưu thay đổi" : "Tạo môn học"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Hủy
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            Xác nhận xóa
          </Button>
        </div>
      </div>
    </div>
  );
}
