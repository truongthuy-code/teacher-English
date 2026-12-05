"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CheckCheck,
  Clock,
  RefreshCw,
  Target,
} from "lucide-react";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { computeRealLearningAnalytics } from "@/services/analytics/learning-analytics";
import type { InAppNotificationItem } from "@/types";

const READ_NOTIF_STORAGE_KEY = "teacher_english_ai_read_notifications_v1";

const NOTIF_ICONS: Record<
  InAppNotificationItem["type"],
  React.ComponentType<{ className?: string }>
> = {
  "study-time": Clock,
  "due-review": RefreshCw,
  "new-lesson": BookOpen,
  "weekly-goal": Target,
};

export function NotificationBell() {
  const store = useDemoStore();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(READ_NOTIF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setReadIds(parsed);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    const handleOutsideClick = (ev: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(ev.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const notifications = useMemo(() => {
    const analytics = computeRealLearningAnalytics({
      teacher: store.teacher,
      subjects: store.subjects,
      lessons: store.lessons,
      sentences: store.sentences,
      sentenceProgress: store.sentenceProgress,
      reviewSchedule: store.reviewSchedule,
      vocabularyProgress: store.vocabularyProgress,
      quizAttempts: store.quizAttempts,
      recentWrongSentenceIds: store.recentWrongSentenceIds,
      speakingSessions: store.speakingSessions,
      teachingScripts: store.teachingScripts,
    });
    return analytics.notifications;
  }, [
    store.teacher,
    store.subjects,
    store.lessons,
    store.sentences,
    store.sentenceProgress,
    store.reviewSchedule,
    store.vocabularyProgress,
    store.quizAttempts,
    store.recentWrongSentenceIds,
    store.speakingSessions,
    store.teachingScripts,
  ]);

  const unreadCount = notifications.filter(
    (n) => !readIds.includes(n.id)
  ).length;

  const markRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-40);
      try {
        window.localStorage.setItem(
          READ_NOTIF_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    try {
      window.localStorage.setItem(
        READ_NOTIF_STORAGE_KEY,
        JSON.stringify(allIds)
      );
    } catch {
      // Ignore
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Thông báo học tập trong ứng dụng"
        className="relative h-9 w-9 rounded-full"
      >
        <Bell className="h-4 w-4 text-slate-600" />
        {unreadCount > 0 ? (
          <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Thông báo học tập
              </p>
              <p className="text-[11px] text-slate-500">
                Thông báo trong ứng dụng (không gửi email/push ngoài)
              </p>
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đọc tất cả
              </button>
            ) : null}
          </div>

          <div className="mt-2 max-h-80 space-y-2 overflow-y-auto">
            {notifications.map((notif) => {
              const Icon = NOTIF_ICONS[notif.type];
              const isRead = readIds.includes(notif.id);
              return (
                <Link
                  key={notif.id}
                  href={notif.targetHref}
                  onClick={() => {
                    markRead(notif.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex items-start gap-2.5 rounded-xl border p-3 transition-colors",
                    isRead
                      ? "border-slate-100 bg-slate-50/50 hover:bg-slate-50"
                      : "border-blue-100 bg-blue-50/50 hover:bg-blue-50"
                  )}
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900">
                      {notif.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                      {notif.message}
                    </p>
                    <span className="mt-1 inline-block text-[11px] font-semibold text-blue-700">
                      {notif.actionLabel} →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
