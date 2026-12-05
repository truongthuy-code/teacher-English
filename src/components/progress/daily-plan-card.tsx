"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Clock, Sparkles } from "lucide-react";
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
import { calculatePercent, cn } from "@/lib/utils";
import { buildDailyLearningPlan } from "@/services/analytics/learning-analytics";
import type { DailyPlanDuration, RealLearningAnalytics } from "@/types";

const PLAN_DURATIONS: DailyPlanDuration[] = [5, 10, 15, 20];
const PLAN_CHECK_STORAGE_PREFIX = "teacher_english_ai_daily_plan_";

interface DailyPlanCardProps {
  analytics: RealLearningAnalytics;
  fallbackLessonId?: string;
}

export function DailyPlanCard({
  analytics,
  fallbackLessonId,
}: DailyPlanCardProps) {
  const [selectedMinutes, setSelectedMinutes] = useState<DailyPlanDuration>(
    analytics.recommendedDailyMinutes || 15
  );
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);

  const todayStorageKey = useMemo(() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return `${PLAN_CHECK_STORAGE_PREFIX}${key}`;
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(todayStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setCompletedStepIds(parsed);
      }
    } catch {
      // Ignore storage error
    }
  }, [todayStorageKey]);

  const toggleStepDone = (stepId: string) => {
    setCompletedStepIds((prev) => {
      const next = prev.includes(stepId)
        ? prev.filter((id) => id !== stepId)
        : [...prev, stepId];
      try {
        window.localStorage.setItem(todayStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const steps = useMemo(
    () => buildDailyLearningPlan(selectedMinutes, analytics, fallbackLessonId),
    [selectedMinutes, analytics, fallbackLessonId]
  );

  const doneCount = steps.filter((s) => completedStepIds.includes(s.id)).length;
  const planPercent = calculatePercent(doneCount, steps.length);

  return (
    <Card id="daily-learning-plan" className="border-blue-200/80 bg-white">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Clock className="h-4 w-4 text-blue-600" />
              Kế hoạch học hằng ngày (Daily Learning Plan)
            </CardTitle>
            <CardDescription className="mt-0.5">
              Chọn quỹ thời gian phù hợp hôm nay — từng bước ngắn gọn, không áp lực
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PLAN_DURATIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setSelectedMinutes(mins)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-bold transition-all",
                  selectedMinutes === mins
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                )}
              >
                {`${mins} phút${mins === analytics.recommendedDailyMinutes ? " ★" : ""}`}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">
              Tiến độ kế hoạch {selectedMinutes} phút hôm nay
            </span>
            <span className="font-bold text-blue-700">
              {doneCount}/{steps.length} hoạt động ({planPercent}%)
            </span>
          </div>
          <Progress value={planPercent} />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {steps.map((step) => {
            const done = completedStepIds.includes(step.id);
            return (
              <div
                key={step.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-4 transition-all",
                  done
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200/80 bg-slate-50/50"
                )}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStepDone(step.id)}
                    aria-label={`Đánh dấu hoàn thành ${step.title}`}
                    className="mt-0.5 shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300 hover:text-blue-500" />
                    )}
                  </button>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="core">{step.minutes} phút</Badge>
                      <p
                        className={cn(
                          "text-sm font-bold",
                          done
                            ? "text-emerald-900 line-through"
                            : "text-slate-900"
                        )}
                      >
                        {step.title}
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {step.description}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button asChild size="sm" variant={done ? "ghost" : "outline"} className="bg-white text-xs">
                    <Link href={step.href}>
                      <Sparkles className="h-3 w-3 text-blue-600" />
                      {step.ctaLabel}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
