import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Clock,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Timer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LEARNING_LEVELS } from "@/lib/utils";
import type { AiSuggestion, AiSuggestionCategory } from "@/types";

interface AiSuggestionsCardProps {
  suggestions: AiSuggestion[];
}

const CATEGORY_ICON_MAP: Record<AiSuggestionCategory, typeof PlayCircle> = {
  continue: PlayCircle,
  review: RotateCcw,
  upcoming: CalendarClock,
  "quick-15m": Timer,
};

export function AiSuggestionsCard({ suggestions }: AiSuggestionsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>Gợi ý học tập từ AI</CardTitle>
            <CardDescription>
              Đề xuất ngắn gọn theo bài đang học và lịch giảng dạy của bạn
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {suggestions.map((item) => {
          const levelMeta = LEARNING_LEVELS[item.level];
          const CategoryIcon = CATEGORY_ICON_MAP[item.category];

          return (
            <Link
              key={item.id}
              href={item.targetHref}
              className="group block rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 transition-all hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                  <CategoryIcon className="h-3.5 w-3.5" />
                  {item.categoryLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge variant={levelMeta.badgeVariant}>
                    {levelMeta.shortLabel}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" />
                    {item.estimatedMinutes}p
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                  {item.title}
                </p>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {item.reason}
              </p>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
