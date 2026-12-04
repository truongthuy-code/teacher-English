"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Plus,
  Search,
} from "lucide-react";
import { AddSubjectModal } from "@/components/dashboard/quick-modals";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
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
import { calculatePercent, cn, LEARNING_LEVELS } from "@/lib/utils";

const FILTER_OPTIONS = [
  { id: "all", label: "Tất cả môn" },
  { id: "selected", label: "Đang theo học" },
  { id: "khoa-hoc-tu-nhien", label: "Khoa học tự nhiên" },
  { id: "khoa-hoc-xa-hoi", label: "Khoa học xã hội" },
  { id: "cong-nghe", label: "Công nghệ & Tin học" },
] as const;

export function SubjectsView() {
  const { subjects, toggleSubject, addCustomSubject } = useDemoStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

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

  const handleToggleSubject = (subjectId: string) => {
    const target = subjects.find((item) => item.id === subjectId);
    toggleSubject(subjectId);
    if (target) {
      setFeedback(
        !target.isSelected
          ? `Đã thêm môn ${target.name} vào danh sách giảng dạy của bạn.`
          : `Đã bỏ chọn môn ${target.name} khỏi danh sách ưu tiên.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Môn học của tôi"
        description={`Bạn đang chọn ${selectedCount} môn học để AI ưu tiên tạo từ vựng và mẫu câu chuyên môn.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Thêm môn học
            </Button>
            <Button asChild>
              <Link href="/documents">
                <FileText className="h-4 w-4" />
                Tải giáo án
              </Link>
            </Button>
          </div>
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
            filter === "selected"
              ? "Chưa có môn học nào được chọn"
              : "Không tìm thấy môn học phù hợp"
          }
          description={
            filter === "selected"
              ? "Bạn chưa tạo môn học nào. Hãy thêm môn học để bắt đầu xây dựng lộ trình tiếng Anh."
              : "Hãy thử từ khóa khác hoặc chuyển về bộ lọc 'Tất cả môn'."
          }
          action={
            filter === "selected" ? (
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={() => setAddModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Thêm môn học ngay
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter("all")}
                >
                  Xem tất cả môn
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Đặt lại bộ lọc
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSubjects.map((subject) => {
            const percent = calculatePercent(
              subject.learnedSentences,
              subject.totalSentences
            );
            const levelMeta = LEARNING_LEVELS[subject.currentLevel];
            const Icon = getSubjectIcon(subject.slug);

            return (
              <Card
                key={subject.id}
                className={cn(
                  "flex flex-col transition-colors",
                  subject.isSelected && "border-blue-200 ring-1 ring-blue-100"
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{subject.name}</CardTitle>
                        <CardDescription className="text-xs">
                          {subject.englishName}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant={subject.isSelected ? "default" : "outline"}>
                      {subject.isSelected ? "Đang học" : levelMeta.shortLabel}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 space-y-4">
                  <p className="text-sm leading-relaxed text-slate-600">
                    {subject.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {subject.sampleTopics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {subject.documentCount} tài liệu • {subject.lessonCount}{" "}
                        bài học
                      </span>
                      <span className="font-medium text-slate-700">
                        {subject.learnedSentences}/{subject.totalSentences} câu
                      </span>
                    </div>
                    <Progress value={percent} />
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant={subject.isSelected ? "outline" : "secondary"}
                    size="sm"
                    onClick={() => handleToggleSubject(subject.id)}
                  >
                    {subject.isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-blue-600" />
                        Đã chọn
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Theo học
                      </>
                    )}
                  </Button>

                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-blue-600"
                  >
                    <Link href={`/learning?subject=${subject.id}`}>
                      <BookOpen className="h-3.5 w-3.5" />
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

      <AddSubjectModal
        open={addModalOpen}
        subjects={subjects}
        onClose={() => setAddModalOpen(false)}
        onToggleSubject={handleToggleSubject}
        onCreateCustomSubject={(input) => {
          const created = addCustomSubject(input);
          setFeedback(`Đã tạo và thêm môn học "${created.name}".`);
        }}
      />
    </div>
  );
}
