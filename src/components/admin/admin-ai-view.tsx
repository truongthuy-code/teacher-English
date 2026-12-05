"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Cpu, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiUsageLogRecord } from "@/types";

interface AiUsageResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  days: number;
  runtime: { configured: boolean; provider: string; model: string };
  summary: {
    totalCalls: number;
    successCalls: number;
    failedCalls: number;
    rateLimitedCalls: number;
    avgLatencyMs: number;
    byFeature: Record<string, number>;
    byMode: { ai: number; demo: number };
  };
  recentLogs: AiUsageLogRecord[];
  recentErrors: AiUsageLogRecord[];
}

const FEATURE_LABELS: Record<string, string> = {
  lesson_generator: "AI Lesson Generator",
  speaking: "AI Speaking",
  teaching_script: "Teaching Script Generator",
  teaching_coach: "AI Teaching Coach",
};

export function AdminAiView() {
  const [data, setData] = useState<AiUsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(14);

  const loadAiUsage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/ai-usage?days=${days}`, { cache: "no-store" });
      const json = (await res.json()) as AiUsageResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải dữ liệu giám sát AI.");
        return;
      }
      setData(json);
    } catch {
      setError("Lỗi kết nối khi tải dữ liệu AI.");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadAiUsage();
  }, [loadAiUsage]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Giám sát AI & Chi phí vận hành
          </h1>
          <p className="text-sm text-slate-600">
            Theo dõi lưu lượng gọi AI, độ trễ phản hồi và lỗi phát sinh theo từng tính năng.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value={7}>7 ngày</option>
            <option value={14}>14 ngày</option>
            <option value={30}>30 ngày</option>
          </select>
          <Button variant="outline" size="sm" onClick={loadAiUsage} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading || !data ? (
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500">Tổng lượt gọi ({days} ngày)</p>
                <p className="mt-1 text-2xl font-bold">{data.summary.totalCalls}</p>
                <p className="text-[11px] text-slate-400">
                  AI thật: {data.summary.byMode.ai} · Demo: {data.summary.byMode.demo}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500">Thành công / Lỗi</p>
                <p className="mt-1 text-2xl font-bold">
                  <span className="text-emerald-600">{data.summary.successCalls}</span>
                  {" / "}
                  <span className="text-rose-600">{data.summary.failedCalls}</span>
                </p>
                <p className="text-[11px] text-slate-400">
                  Rate limited: {data.summary.rateLimitedCalls}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-500">Độ trễ trung bình</p>
                <p className="mt-1 text-2xl font-bold">{data.summary.avgLatencyMs} ms</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500">Runtime cấu hình</p>
                  <Cpu className="h-4 w-4 text-violet-600" />
                </div>
                <p className="mt-1 truncate text-base font-bold text-slate-900">
                  {data.runtime.provider}
                </p>
                <p className="truncate text-[11px] text-slate-500">{data.runtime.model}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Phân bổ theo tính năng AI</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(data.summary.byFeature).map(([key, count]) => (
                <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-600">
                    {FEATURE_LABELS[key] ?? key}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{count}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Nhật ký cuộc gọi AI gần nhất</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {data.recentLogs.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Chưa có dữ liệu cuộc gọi AI trong khoảng thời gian này.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Tính năng</th>
                        <th className="px-4 py-2.5">Provider / Model</th>
                        <th className="px-4 py-2.5">Trạng thái</th>
                        <th className="px-4 py-2.5">Độ trễ</th>
                        <th className="px-4 py-2.5">Ký tự vào / Mục ra</th>
                        <th className="px-4 py-2.5">Thời điểm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.recentLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="px-4 py-2.5 font-medium">
                            {FEATURE_LABELS[log.feature] ?? log.feature}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            {log.provider} · {log.model}
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge
                              variant="secondary"
                              className={
                                log.status === "success"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-rose-100 text-rose-800"
                              }
                            >
                              {log.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            {log.latencyMs} ms
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            {log.inputChars} / {log.outputItemsCount}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-400">
                            {new Date(log.createdAt).toLocaleString("vi-VN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
