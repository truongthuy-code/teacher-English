"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import {
  ConfirmDeleteModal,
  SubjectFormModal,
  type SubjectFormValues,
} from "@/components/subjects/subject-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { EmptyState, SuccessBanner } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import { calculatePercent, cn } from "@/lib/utils";
import type { SubjectItem } from "@/types";

const FILTER_OPTIONS = [
  { id: "all", label: "Tất cả môn" },
  { id: "selected", label: "Đang theo học" },
  { id: "cong-nghe", label: "Công nghệ & Tin học" },
  { id: "khoa-hoc-tu-nhien", label: "Khoa học tự nhiên" },
  { id: "khoa-hoc-xa-hoi", label: "Khoa học xã hội" },
] as const;

export function SubjectsView() {
  const {
    subjects,
    lessons,
    toggleSubject,
    addCustomSubject,
    updateSubject,
    deleteSubject,
  } = useDemoStore();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<SubjectItem | null>(
    null
  );

  const selectedCount = useMemo(
    () => subjects.filter((subject) => subject.isSelected).length,
    [subjects]
  );

  const filteredSubjects = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return subjects.filter((subject) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "selected" ? subject.isSelected : subject.category === filter);
      const matchesKeyword =
        !keyword ||
        subject.name.toLowerCase().includes(keyword) ||
        subject.englishName.toLowerCase().includes(keyword) ||
        subject.description.toLowerCase().includes(keyword);
      return matchesFilter && matchesKeyword;
    });
  }, [subjects, search, filter]);

  const handleOpenCreate = () => {
    setEditingSubject(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (subject: SubjectItem) => {
    setEditingSubject(subject);
    setFormOpen(true);
  };

  const handleSubmitSubject = (values: SubjectFormValues) => {
    if (editingSubject) {
      updateSubject(editingSubject.id, values);
      setFeedback(`Đã cập nhật thông tin môn học "${values.name}".`);
    } else {
      const created = addCustomSubject(values);
      setFeedback(
        `Đã tạo môn học "${created.name}". Nhấn "Mở môn học" để thêm khóa học, chủ đề và bài học.`
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingSubject) return;
    deleteSubject(deletingSubject.id);
    setFeedback(`Đã xóa môn học "${deletingSubject.name}".`);
    setDeletingSubject(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Môn học của tôi"
        description={`Quản lý ${subjects.length} môn học (${selectedCount} môn đang theo học) cùng khóa học, chủ đề và bài học chi tiết.`}
        action={
          <Button type="button" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            Tạo môn học
          </Button>
        }
      />

      {feedback ? (
        <SuccessBanner
          title={feedback}
          action={
            <Button variant="ghost" size="sm" onClick={() => setFeedback(null)}>
              Đóng
            </Button>
          }
        />
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm môn học (Tin học, Toán, Vật lí...)"
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                filter === option.id
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {filteredSubjects.length === 0 ? (
        <EmptyState
          title={
            subjects.length === 0 || filter === "selected"
              ? "Chưa có môn học nào"
              : "Không tìm thấy môn học phù hợp"
          }
          description={
            subjects.length === 0 || filter === "selected"
              ? "Bạn chưa tạo môn học nào. Hãy thêm môn học để bắt đầu xây dựng lộ trình tiếng Anh."
              : "Hãy thử từ khóa khác hoặc chuyển về bộ lọc 'Tất cả môn'."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" onClick={handleOpenCreate}>
                <Plus className="h-4 w-4" />
                Tạo môn học mới
              </Button>
              {filter !== "all" || search ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Xem tất cả môn
                </Button>
              ) : null}
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSubjects.map((subject) => {
            const subLessons = lessons.filter((l) => l.subjectId === subject.id);
            const completedLessons = subLessons.filter(
              (l) => l.status === "completed"
            ).length;
            const progressPercent =
              subLessons.length > 0
                ? calculatePercent(completedLessons, subLessons.length)
                : calculatePercent(
                    subject.learnedSentences,
                    subject.totalSentences
                  );
            const Icon = getSubjectIcon(subject.iconKey || subject.slug);

            return (
              <Card
                key={subject.id}
                className={cn(
                  "flex flex-col transition-all hover:border-blue-200",
                  subject.isSelected && "border-blue-200/90 ring-1 ring-blue-100"
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">
                          {subject.name}
                        </CardTitle>
                        <CardDescription className="truncate text-xs">
                          {subject.englishName}
                        </CardDescription>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-slate-400 hover:text-blue-600"
                        onClick={() => handleOpenEdit(subject)}
                        aria-label={`Sửa môn ${subject.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-slate-400 hover:text-red-600"
                        onClick={() => setDeletingSubject(subject)}
                        aria-label={`Xóa môn ${subject.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2">
                    <Badge variant="outline">{subject.educationLevel}</Badge>
                    {subject.isSelected ? (
                      <Badge variant="default">Đang theo học</Badge>
                    ) : null}
                  </div>
                </CardHeader>

                <CardContent className="flex-1 space-y-4">
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {subject.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <FolderKanban className="h-3.5 w-3.5 text-blue-600" />
                      <span>
                        <strong className="text-slate-900">
                          {subject.courseCount}
                        </strong>{" "}
                        khóa học
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                      <span>
                        <strong className="text-slate-900">
                          {subject.lessonCount}
                        </strong>{" "}
                        bài học
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Tiến độ học tập ({completedLessons}/{subLessons.length} bài)
                      </span>
                      <span className="font-semibold text-blue-700">
                        {progressPercent}%
                      </span>
                    </div>
                    <Progress value={progressPercent} />
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Calendar className="h-3 w-3" />
                    <span>Ngày tạo: {subject.createdAt}</span>
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant={subject.isSelected ? "outline" : "secondary"}
                    size="sm"
                    onClick={() => {
                      toggleSubject(subject.id);
                      setFeedback(
                        subject.isSelected
                          ? `Đã bỏ chọn môn ${subject.name} khỏi Dashboard.`
                          : `Đã ghim môn ${subject.name} lên Dashboard.`
                      );
                    }}
                  >
                    {subject.isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-blue-600" />
                        Đang học
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Theo học
                      </>
                    )}
                  </Button>

                  <Button asChild size="sm">
                    <Link href={`/subjects/${subject.id}`}>
                      Mở môn học
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <SubjectFormModal
        open={formOpen}
        editingSubject={editingSubject}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitSubject}
      />

      <ConfirmDeleteModal
        open={Boolean(deletingSubject)}
        title={`Xóa môn học "${deletingSubject?.name ?? ""}"?`}
        description="Toàn bộ khóa học, chủ đề và bài học thuộc môn học này sẽ bị xóa khỏi danh sách. Bạn có chắc chắn muốn tiếp tục?"
        onCancel={() => setDeletingSubject(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
