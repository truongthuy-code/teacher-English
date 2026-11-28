import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
import { calculatePercent, LEARNING_LEVELS } from "@/lib/utils";
import type { SubjectItem } from "@/types";

interface SubjectProgressCardProps {
  subjects: SubjectItem[];
}

export function SubjectProgressCard({ subjects }: SubjectProgressCardProps) {
  const activeSubjects = subjects.filter((subject) => subject.isSelected);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div>
          <CardTitle>Tiến độ các môn học</CardTitle>
          <CardDescription>Các môn bạn đang theo học tiếng Anh chuyên môn</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="text-blue-600">
          <Link href="/subjects">
            Xem tất cả
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {activeSubjects.map((subject) => {
          const percent = calculatePercent(
            subject.learnedSentences,
            subject.totalSentences
          );
          const levelMeta = LEARNING_LEVELS[subject.currentLevel];

          return (
            <div
              key={subject.id}
              className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{subject.name}</p>
                  <p className="text-xs text-slate-500">{subject.englishName}</p>
                </div>
                <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    {subject.learnedSentences}/{subject.totalSentences} câu đã thuộc
                  </span>
                  <span className="font-semibold text-blue-700">{percent}%</span>
                </div>
                <Progress value={percent} />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
