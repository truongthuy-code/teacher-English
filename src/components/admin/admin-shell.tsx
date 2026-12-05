"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Cpu,
  Eye,
  FileStack,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOutUser } from "@/services/auth/auth-service";
import type { AuthenticatedAdminActor } from "@/lib/admin/auth-guard";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Tổng quan hệ thống", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Quản lý tài khoản", icon: Users, exact: false },
  { href: "/admin/content", label: "Giám sát tài liệu", icon: FileStack, exact: false },
  { href: "/admin/ai", label: "Giám sát AI", icon: Cpu, exact: false },
  { href: "/admin/settings", label: "Cấu hình hệ thống", icon: Settings, exact: false },
  { href: "/admin/audit-logs", label: "Nhật ký kiểm toán", icon: ScrollText, exact: false },
];

interface AdminShellProps {
  actor: AuthenticatedAdminActor;
  mode: "supabase" | "demo";
  readOnly: boolean;
  children: React.ReactNode;
}

export function AdminShell({ actor, mode, readOnly, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutUser();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-white">
              Super Admin
            </p>
            <p className="truncate text-[11px] text-slate-400">
              Teacher English AI
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Đóng menu quản trị"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-slate-800 p-4">
        <div className="rounded-xl bg-slate-900/90 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-white">
              {actor.displayName}
            </span>
            <Badge
              variant="secondary"
              className="shrink-0 bg-indigo-500/20 text-[10px] text-indigo-200 hover:bg-indigo-500/20"
            >
              {actor.isProtectedRoot ? "ROOT" : "SUPER ADMIN"}
            </Badge>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-400">{actor.email}</p>
        </div>

        <Link
          href="/dashboard"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về không gian Giáo viên
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-rose-950/60 hover:text-rose-200 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          {signingOut ? "Đang đăng xuất..." : "Đăng xuất"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-slate-100 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-64 max-w-[82vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setMobileOpen(true)}
              className="h-9 w-9 lg:hidden"
              aria-label="Mở menu quản trị"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-800">
                Trung tâm Quản trị Hệ thống
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === "demo" ? (
              <Badge className="gap-1 bg-amber-100 text-amber-800 hover:bg-amber-100">
                <Eye className="h-3 w-3" />
                Xem trước Demo (Chỉ đọc)
              </Badge>
            ) : (
              <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                <ShieldCheck className="h-3 w-3" />
                Supabase Live
              </Badge>
            )}
          </div>
        </header>

        {readOnly && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 lg:px-6">
            <strong>Chế độ Xem trước Demo (Chỉ đọc):</strong> Hệ thống chưa cấu hình
            Supabase thật nên đang hiển thị dữ liệu mẫu minh họa giao diện Super Admin.
            Mọi thao tác thay đổi dữ liệu đều bị khóa (HTTP 403) ở cả giao diện lẫn API
            máy chủ cho đến khi cấu hình đầy đủ Supabase và khóa quản trị phía máy chủ
            (xem hướng dẫn trong <code>README.md</code>).
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
