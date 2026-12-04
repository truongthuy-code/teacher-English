"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SIDEBAR_NAV_ITEMS, type NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { signOutUser } from "@/services/auth/auth-service";
import type { TeacherProfile } from "@/types";

interface SidebarProps {
  teacher: TeacherProfile;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SECTION_LABELS: Record<NavItem["section"], string> = {
  main: "Không gian làm việc",
  practice: "Học & thực hành",
  system: "Theo dõi & cá nhân",
};

function NavSection({
  title,
  items,
  pathname,
  collapsed,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      {!collapsed ? (
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </p>
      ) : (
        <div className="my-2 border-t border-slate-100" />
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-blue-50 font-semibold text-blue-700 ring-1 ring-blue-100"
                : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900",
              collapsed && "justify-center px-2"
            )}
          >
            {isActive && !collapsed ? (
              <span
                aria-hidden="true"
                className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-600"
              />
            ) : null}
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-700"
              )}
            />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </Link>
        );
      })}
    </div>
  );
}

export function Sidebar({
  teacher,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const mainItems = SIDEBAR_NAV_ITEMS.filter((i) => i.section === "main");
  const practiceItems = SIDEBAR_NAV_ITEMS.filter((i) => i.section === "practice");
  const systemItems = SIDEBAR_NAV_ITEMS.filter((i) => i.section === "system");

  const handleSignOut = async () => {
    onCloseMobile();
    await signOutUser();
    router.push("/login?notice=signed-out");
    router.refresh();
  };

  const sidebarContent = (isMobileDrawer: boolean) => {
    const isCollapsed = isMobileDrawer ? false : collapsed;

    return (
      <div className="flex h-full flex-col bg-white">
        <div
          className={cn(
            "flex h-16 items-center border-b border-slate-200/80 px-4",
            isCollapsed ? "justify-center px-2" : "justify-between"
          )}
        >
          <BrandLogo href="/dashboard" compact={isCollapsed} />
          {isMobileDrawer ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={onCloseMobile}
              aria-label="Đóng menu điều hướng"
            >
              <X className="h-5 w-5" />
            </Button>
          ) : !isCollapsed ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              className="h-8 w-8 text-slate-400 hover:text-slate-700"
              aria-label="Thu gọn thanh bên"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          ) : null}
        </div>

        <nav
          aria-label="Điều hướng chính"
          className="flex-1 space-y-2 overflow-y-auto px-3 py-3"
        >
          {isCollapsed ? (
            <div className="mb-2 flex justify-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleCollapse}
                className="h-8 w-8 text-slate-500 hover:text-blue-600"
                aria-label="Mở rộng thanh bên"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            </div>
          ) : null}

          <NavSection
            title={SECTION_LABELS.main}
            items={mainItems}
            pathname={pathname}
            collapsed={isCollapsed}
            onNavigate={isMobileDrawer ? onCloseMobile : undefined}
          />
          <NavSection
            title={SECTION_LABELS.practice}
            items={practiceItems}
            pathname={pathname}
            collapsed={isCollapsed}
            onNavigate={isMobileDrawer ? onCloseMobile : undefined}
          />
          <NavSection
            title={SECTION_LABELS.system}
            items={systemItems}
            pathname={pathname}
            collapsed={isCollapsed}
            onNavigate={isMobileDrawer ? onCloseMobile : undefined}
          />
        </nav>

        <div className="space-y-2 border-t border-slate-200/80 p-3">
          <Link
            href="/settings"
            onClick={isMobileDrawer ? onCloseMobile : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-2.5 transition-colors hover:border-blue-200 hover:bg-blue-50/40",
              isCollapsed && "justify-center p-2"
            )}
          >
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarFallback>{teacher.avatarInitials}</AvatarFallback>
            </Avatar>
            {!isCollapsed ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {teacher.displayName}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {teacher.roleTitle}
                </p>
              </div>
            ) : null}
          </Link>

          <Button
            type="button"
            variant="ghost"
            size={isCollapsed ? "icon" : "sm"}
            onClick={handleSignOut}
            title="Đăng xuất"
            className={cn(
              "text-slate-500 hover:bg-red-50 hover:text-red-700",
              isCollapsed ? "mx-auto flex h-9 w-9" : "w-full justify-start"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCollapsed ? <span>Đăng xuất</span> : null}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-slate-200/80 bg-white transition-all duration-200 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block",
          collapsed ? "lg:w-[76px]" : "lg:w-64"
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent(true)}
          </div>
        </div>
      ) : null}
    </>
  );
}
