"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Plus } from "lucide-react";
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
import { EmptyState } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import { calculatePercent, LEARNING_LEVELS } from "@/lib/utils";
import type { SubjectItem } from "@/types";

interface SubjectProgressCardProps {
  subjects: SubjectItem[];
  onAddSubject: () => void;
}

export function SubjectProgressCard({
  subjects,
  onAddSubject,
}: SubjectProgressCardProps) {
  const activeSubjects = subjects.filter((subject) => subject.isSelected);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Môn học của tôi</CardTitle>
          <CardDescription>
            Chọn môn để học từ vựng và mẫu câu sát với giáo án giảng dạy
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onAddSubject}>
            <Plus className="h-3.5 w-3.5" />
            Thêm môn học
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-blue-600">
            <Link href="/subjects">
              Tất cả
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {activeSubjects.length === 0 ? (
          <EmptyState
            title="Chưa có môn học nào được chọn"
            description="Bạn chưa tạo môn học nào. Hãy thêm môn học để bắt đầu xây dựng lộ trình tiếng Anh."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={onAddSubject}>
                  <Plus className="h-4 w-4" />
                  Thêm môn học ngay
                </Button>
                <Button asChild variant="outline">
                  <Link href="/subjects">Khám phá danh sách môn</Link>
                </Button>
              </div>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {activeSubjects.map((subject) => {
              const percent = calculatePercent(
                subject.learnedSentences,
                subject.totalSentences
              );
              const levelMeta = LEARNING_LEVELS[subject.currentLevel];
              const Icon = getSubjectIcon(subject.slug);

              return (
                <div
                  key={subject.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition-all hover:border-blue-200 hover:bg-white"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant={levelMeta.badgeVariant}>
                        {levelMeta.shortLabel}
                      </Badge>
                    </div>

                    <div className="mt-3">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {subject.name}
                      </h4>
                      <p className="truncate text-xs text-slate-500">
                        {subject.lessonCount} bài học • {subject.documentCount} tài liệu
                      </p>
                    </div>

                    <div className="mt-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>Tiến độ</span>
                        <span className="font-semibold text-blue-700">{percent}%</span>
                      </div>
                      <Progress value={percent} />
                    </div>
                  </div>

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="mt-4 w-full justify-between bg-white hover:border-blue-200 hover:text-blue-700"
                  >
                    <Link href={`/learning?subject=${subject.id}`}>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                        Mở môn học
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
