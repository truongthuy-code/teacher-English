"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Cpu,
  FileStack,
  HardDrive,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminAuditLogRecord } from "@/types";

interface OverviewResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  environment: {
    authMode: string;
    supabaseConfigured: boolean;
    serviceRoleConfigured: boolean;
    aiConfigured: boolean;
    aiProvider: string;
    aiModel: string;
  };
  overview: {
    users: {
      total: number;
      active: number;
      suspended: number;
      disabled: number;
      onboarded: number;
      superAdmins: number;
      admins: number;
      teachers: number;
      newLast7Days: number;
      newLast30Days: number;
    };
    content: {
      totalSubjects: number;
      totalLessons: number;
      totalDocuments: number;
      failedDocuments: number;
      totalStorageBytes: number;
    };
    ai: {
      totalGenerations: number;
      failedGenerations: number;
      totalSpeakingSessions: number;
      totalTeachingScripts: number;
      usageLogsLast14d: number;
      failedUsageLogsLast14d: number;
    };
    dailySignups14d: { date: string; count: number }[];
    recentAuditLogs: AdminAuditLogRecord[];
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function AdminOverviewView() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = (await res.json()) as OverviewResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải dữ liệu tổng quan hệ thống.");
        return;
      }
      setData(json);
    } catch {
      setError("Lỗi kết nối khi tải dữ liệu tổng quan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-rose-200 bg-rose-50">
        <CardContent className="flex flex-col items-start gap-3 p-6 text-sm text-rose-800">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            {error ?? "Không có dữ liệu tổng quan."}
          </div>
          <Button variant="outline" size="sm" onClick={loadOverview}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { overview, environment } = data;
  const maxDailySignup = Math.max(
    1,
    ...overview.dailySignups14d.map((d) => d.count)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tổng quan Hệ thống
          </h1>
          <p className="text-sm text-slate-600">
            Theo dõi sức khỏe nền tảng, tài khoản đăng ký, dung lượng tài liệu và hoạt động AI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadOverview} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>
          <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700">
            <Link href="/admin/users">Quản lý tài khoản</Link>
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Tổng tài khoản</span>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">{overview.users.total}</p>
            <p className="mt-1 text-xs text-slate-500">
              +{overview.users.newLast7Days} trong 7 ngày · {overview.users.active} hoạt động ·{" "}
              {overview.users.suspended + overview.users.disabled} bị khóa
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Môn học & Bài học</span>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {overview.content.totalLessons}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {overview.content.totalSubjects} môn học · {overview.users.onboarded}/
              {overview.users.total} đã onboarding
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Tài liệu & Storage</span>
              <HardDrive className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {formatBytes(overview.content.totalStorageBytes)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {overview.content.totalDocuments} tệp · {overview.content.failedDocuments} tệp lỗi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Hoạt động AI</span>
              <Cpu className="h-4 w-4 text-violet-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {overview.ai.totalGenerations}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {overview.ai.totalSpeakingSessions} phiên nói · {overview.ai.totalTeachingScripts}{" "}
              kịch bản · {overview.ai.failedGenerations} lỗi
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Environment + Signups Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Đăng ký mới 14 ngày gần nhất</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-44 items-end gap-1.5 pt-4">
              {overview.dailySignups14d.map((item) => {
                const heightPct = Math.max(8, Math.round((item.count / maxDailySignup) * 100));
                return (
                  <div
                    key={item.date}
                    className="flex flex-1 flex-col items-center gap-1.5"
                    title={`${item.date}: ${item.count} tài khoản`}
                  >
                    <span className="text-[10px] font-medium text-slate-500">
                      {item.count > 0 ? item.count : ""}
                    </span>
                    <div
                      className="w-full rounded-t-md bg-indigo-500/85 transition-all hover:bg-indigo-600"
                      style={{ height: `${item.count === 0 ? 6 : heightPct}%` }}
                    />
                    <span className="text-[10px] text-slate-400">
                      {item.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              Trạng thái Hạ tầng & Phân quyền
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Supabase Auth / DB</span>
              <Badge
                variant="secondary"
                className={
                  environment.supabaseConfigured
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }
              >
                {environment.supabaseConfigured ? "Đã kết nối" : "Demo"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Service Role (Server)</span>
              <Badge
                variant="secondary"
                className={
                  environment.serviceRoleConfigured
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-700"
                }
              >
                {environment.serviceRoleConfigured ? "Sẵn sàng" : "Chưa cấu hình"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">AI Runtime</span>
              <Badge variant="secondary" className="bg-indigo-100 text-indigo-800">
                {environment.aiProvider} · {environment.aiModel}
              </Badge>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-medium text-slate-500">Phân bổ vai trò</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-lg font-bold text-slate-900">{overview.users.teachers}</p>
                  <p className="text-[11px] text-slate-500">Teacher</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-lg font-bold text-slate-900">{overview.users.admins}</p>
                  <p className="text-[11px] text-slate-500">Admin</p>
                </div>
                <div className="rounded-lg bg-indigo-50 p-2">
                  <p className="text-lg font-bold text-indigo-700">
                    {overview.users.superAdmins}
                  </p>
                  <p className="text-[11px] text-indigo-600">Super Admin</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Audit Logs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ScrollText className="h-4 w-4 text-slate-600" />
            Nhật ký kiểm toán gần đây
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/audit-logs">Xem tất cả →</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {overview.recentAuditLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Chưa có bản ghi kiểm toán nào.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {overview.recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {log.action}
                      </Badge>
                      <span className="font-medium text-slate-800">
                        {log.targetLabel || log.targetId || log.targetType}
                      </span>
                    </div>
                    {log.reason && (
                      <p className="text-xs text-slate-600">{log.reason}</p>
                    )}
                    <p className="text-[11px] text-slate-400">
                      Thực hiện bởi {log.actorEmail}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/admin/content"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-xs"
        >
          <FileStack className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Giám sát tài liệu</p>
            <p className="text-xs text-slate-500">
              Kiểm tra tệp lỗi & dung lượng Storage
            </p>
          </div>
        </Link>
        <Link
          href="/admin/ai"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-xs"
        >
          <Cpu className="h-5 w-5 text-violet-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Giám sát AI</p>
            <p className="text-xs text-slate-500">
              Độ trễ, tỷ lệ lỗi & phân bổ tính năng
            </p>
          </div>
        </Link>
        <Link
          href="/admin/settings"
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-xs"
        >
          <CheckCircle2 className="h-5 w-5 text-indigo-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Cấu hình hệ thống</p>
            <p className="text-xs text-slate-500">
              Bật/tắt đăng ký, bảo trì & hạn mức AI
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
