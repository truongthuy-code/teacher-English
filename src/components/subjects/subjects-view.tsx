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
import { PageHeader } from "@/components/layout/page-header";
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
import { calculatePercent, cn, LEARNING_LEVELS } from "@/lib/utils";
import type { SubjectItem } from "@/types";

interface SubjectsViewProps {
  initialSubjects: SubjectItem[];
}

const FILTER_OPTIONS = [
  { id: "all", label: "Tất cả môn" },
  { id: "selected", label: "Đang theo học" },
  { id: "khoa-hoc-tu-nhien", label: "Khoa học tự nhiên" },
  { id: "khoa-hoc-xa-hoi", label: "Khoa học xã hội" },
  { id: "cong-nghe", label: "Công nghệ & Tin học" },
] as const;

export function SubjectsView({ initialSubjects }: SubjectsViewProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>(initialSubjects);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [feedback, setFeedback] = useState<string | null>(null);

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
    setSubjects((prev) =>
      prev.map((item) => {
        if (item.id !== subjectId) return item;
        const nextSelected = !item.isSelected;
        setFeedback(
          nextSelected
            ? `Đã thêm môn ${item.name} vào danh sách giảng dạy của bạn.`
            : `Đã bỏ chọn môn ${item.name} khỏi danh sách ưu tiên.`
        );
        return { ...item, isSelected: nextSelected };
      })
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Môn học của tôi"
        description={`Bạn đang chọn ${selectedCount} môn học để AI ưu tiên tạo từ vựng và mẫu câu chuyên môn.`}
        action={
          <Button asChild>
            <Link href="/documents">
              <FileText className="h-4 w-4" />
              Tải giáo án môn học
            </Link>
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
          title="Không tìm thấy môn học phù hợp"
          description="Hãy thử từ khóa khác hoặc chuyển về bộ lọc 'Tất cả môn'."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
            >
              Đặt lại bộ lọc
            </Button>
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
                    <div>
                      <CardTitle className="text-base">{subject.name}</CardTitle>
                      <CardDescription className="text-xs">
                        {subject.englishName}
                      </CardDescription>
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
                        {subject.documentCount} tài liệu • {subject.lessonCount} bài học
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

                  <Button asChild variant="ghost" size="sm" className="text-blue-600">
                    <Link href="/learning">
                      <BookOpen className="h-3.5 w-3.5" />
                      Vào học
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
