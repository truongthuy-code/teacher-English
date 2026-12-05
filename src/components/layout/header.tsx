"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { NotificationBell } from "@/components/layout/notification-bell";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PAGE_TITLE_MAP } from "@/config/navigation";
import type { TeacherProfile } from "@/types";

interface HeaderProps {
  teacher: TeacherProfile;
  onOpenMobileMenu: () => void;
}

export function Header({ teacher, onOpenMobileMenu }: HeaderProps) {
  const pathname = usePathname();
  const { authMode } = useDemoStore();
  const pageInfo =
    PAGE_TITLE_MAP[pathname] ??
    (pathname.startsWith("/learning/")
      ? {
          title: "Phòng học tiếng Anh",
          subtitle:
            "Học từng câu theo 4 cấp độ, luyện nghe/nói và lưu tiến độ tự động",
        }
      : pathname.startsWith("/subjects/")
        ? {
            title: "Chi tiết môn học",
            subtitle:
              "Quản lý khóa học, chủ đề, bài học và tài liệu liên quan",
          }
        : {
            title: "Teacher English AI",
            subtitle: "Học tiếng Anh từ giáo án cùng AI",
          });

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMobileMenu}
          className="shrink-0 lg:hidden"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {pageInfo.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {pageInfo.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Badge
          variant={authMode === "supabase" ? "success" : "warning"}
          className="hidden items-center gap-1.5 px-2.5 py-1 md:inline-flex"
        >
          {authMode === "supabase" ? (
            <>
              <ShieldCheck className="h-3 w-3" />
              Supabase Auth
            </>
          ) : (
            <>
              <Sparkles className="h-3 w-3" />
              Chế độ Demo an toàn
            </>
          )}
        </Badge>

        <NotificationBell />

        <Button asChild size="sm" className="gap-1.5">
          <Link href="/documents">
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tải giáo án</span>
            <span className="sm:hidden">Tải lên</span>
          </Link>
        </Button>

        <Link
          href="/settings"
          className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1 pr-2.5 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
          aria-label="Hồ sơ giáo viên"
        >
          <Avatar className="h-7 w-7">
            <AvatarFallback className="text-[11px]">
              {teacher.avatarInitials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[120px] truncate text-xs font-medium text-slate-700 md:inline">
            {teacher.displayName}
          </span>
        </Link>
      </div>
    </header>
  );
}
