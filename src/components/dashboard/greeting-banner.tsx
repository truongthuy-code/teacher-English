import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { calculatePercent, LEARNING_LEVELS } from "@/lib/utils";
import type { LessonItem, TeacherProfile } from "@/types";

interface GreetingBannerProps {
  teacher: TeacherProfile;
  todayLesson: LessonItem;
}

export function GreetingBanner({ teacher, todayLesson }: GreetingBannerProps) {
  const percent = calculatePercent(
    todayLesson.completedSentences,
    todayLesson.totalSentences
  );
  const levelMeta = LEARNING_LEVELS[todayLesson.recommendedLevel];

  return (
    <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-600 via-blue-600 to-blue-700 p-5 text-white shadow-sm sm:p-6">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-2.5 lg:col-span-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-blue-50">
            <Sparkles className="h-3.5 w-3.5" />
            Mục tiêu hôm nay: {teacher.dailyGoalMinutes} phút • {teacher.dailyGoalSentences} câu tiếng Anh
          </div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Xin chào, {teacher.displayName}!
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-blue-100">
            Hôm nay chúng ta tiếp tục học tiếng Anh từ chính giáo án{" "}
            <span className="font-semibold text-white">{todayLesson.subjectName}</span> của bạn.
            Chỉ cần vài phút mỗi ngày để quen dần và tự tin hơn trên lớp.
          </p>
        </div>

        <div className="rounded-xl border border-white/15 bg-white p-4 text-slate-900 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-600">
              <BookOpen className="h-3.5 w-3.5" />
              Bài học hôm nay
            </span>
            <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
          </div>

          <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900">
            {todayLesson.title}
          </h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {todayLesson.englishTitle}
          </p>

          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Đã học {todayLesson.completedSentences}/{todayLesson.totalSentences} câu
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3 w-3" />
                ~{todayLesson.estimatedMinutes} phút
              </span>
            </div>
            <Progress value={percent} />
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Button asChild className="w-full">
              <Link href={`/learning?lesson=${todayLesson.id}`}>
                Tiếp tục học
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
