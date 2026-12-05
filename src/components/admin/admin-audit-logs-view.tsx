"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ScrollText, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminAuditLogRecord } from "@/types";

interface AuditLogsResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  logs: AdminAuditLogRecord[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export function AdminAuditLogsView() {
  const [data, setData] = useState<AuditLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [targetType, setTargetType] = useState("all");
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "25",
        targetType,
      });
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as AuditLogsResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải nhật ký kiểm toán.");
        return;
      }
      setData(json);
    } catch {
      setError("Lỗi kết nối khi tải nhật ký kiểm toán.");
    } finally {
      setLoading(false);
    }
  }, [page, targetType, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadLogs();
    }, 200);
    return () => clearTimeout(t);
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Nhật ký Kiểm toán (Audit Logs)
          </h1>
          <p className="text-sm text-slate-600">
            Lịch sử bất biến (append-only) cho mọi thao tác nhạy cảm của Super Admin.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadLogs} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Làm mới
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm email quản trị, đối tượng, hành động, lý do..."
              className="pl-9"
            />
          </div>
          <select
            value={targetType}
            onChange={(e) => {
              setTargetType(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="all">Tất cả loại đối tượng</option>
            <option value="user">Tài khoản (user)</option>
            <option value="document">Tài liệu (document)</option>
            <option value="system">Hệ thống (system)</option>
            <option value="auth">Xác thực (auth)</option>
            <option value="ai">AI (ai)</option>
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ScrollText className="h-4 w-4 text-indigo-600" />
            Bản ghi kiểm toán ({data?.pagination.total ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : !data || data.logs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Không có bản ghi kiểm toán nào phù hợp bộ lọc.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Thời điểm</th>
                    <th className="px-4 py-3">Hành động</th>
                    <th className="px-4 py-3">Đối tượng</th>
                    <th className="px-4 py-3">Lý do</th>
                    <th className="px-4 py-3">Người thực hiện</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.logs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {new Date(log.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {log.targetLabel || log.targetId || "—"}
                        </p>
                        <p className="text-[11px] text-slate-400">{log.targetType}</p>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-slate-600">
                        {log.reason || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <p>{log.actorEmail}</p>
                        {log.ipAddress && (
                          <p className="text-[11px] text-slate-400">IP: {log.ipAddress}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
              <span>
                Trang {data.pagination.page} / {data.pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
