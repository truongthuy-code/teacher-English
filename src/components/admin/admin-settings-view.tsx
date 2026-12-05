"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Save, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { SystemSettingsMap } from "@/types";

interface SettingsResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  settings: SystemSettingsMap;
}

export function AdminSettingsView() {
  const [settings, setSettings] = useState<SystemSettingsMap | null>(null);
  const [readOnly, setReadOnly] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadSettings() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const json = (await res.json()) as SettingsResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải cấu hình hệ thống.");
        return;
      }
      setSettings(json.settings);
      setReadOnly(Boolean(json.readOnly));
    } catch {
      setError("Lỗi kết nối khi tải cấu hình hệ thống.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSettings();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          announcement_banner: settings.announcement_banner?.trim() || null,
          reason: reason.trim() || "Cập nhật cấu hình hệ thống từ trang quản trị",
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể lưu cấu hình hệ thống.");
        return;
      }
      setNotice("Đã lưu cấu hình hệ thống và ghi nhật ký kiểm toán.");
      setReason("");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Cấu hình Vận hành Hệ thống
        </h1>
        <p className="text-sm text-slate-600">
          Quản lý đăng ký tài khoản mới, chế độ bảo trì, giới hạn dung lượng và hạn mức AI.
          Mọi thay đổi đều được ghi vào nhật ký kiểm toán.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kiểm soát truy cập & Đăng ký</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Cho phép giáo viên tự đăng ký tài khoản mới
                </p>
                <p className="text-xs text-slate-500">
                  Tắt tùy chọn này nếu nhà trường muốn chỉ Super Admin tạo/mời tài khoản.
                </p>
              </div>
              <Switch
                checked={settings.registration_enabled}
                disabled={readOnly || saving}
                onCheckedChange={(checked) =>
                  setSettings((prev) =>
                    prev ? { ...prev, registration_enabled: checked } : prev
                  )
                }
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
              <div>
                <p className="text-sm font-medium text-slate-900">Chế độ bảo trì hệ thống</p>
                <p className="text-xs text-slate-500">
                  Khi bật, thông báo bảo trì sẽ hiển thị cho người dùng trong khi Super Admin
                  vẫn vận hành bình thường tại /admin.
                </p>
              </div>
              <Switch
                checked={settings.maintenance_mode}
                disabled={readOnly || saving}
                onCheckedChange={(checked) =>
                  setSettings((prev) =>
                    prev ? { ...prev, maintenance_mode: checked } : prev
                  )
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hạn mức Tài liệu & AI</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Dung lượng tải lên tối đa (MB)
              </label>
              <Input
                type="number"
                min={1}
                max={50}
                disabled={readOnly || saving}
                value={settings.max_upload_mb}
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? { ...prev, max_upload_mb: Number(e.target.value) || 15 }
                      : prev
                  )
                }
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                AI Lesson Generator (lượt / 10 phút)
              </label>
              <Input
                type="number"
                min={1}
                max={200}
                disabled={readOnly || saving}
                value={settings.ai_generate_rate_limit_10m}
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? {
                          ...prev,
                          ai_generate_rate_limit_10m: Number(e.target.value) || 15,
                        }
                      : prev
                  )
                }
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                AI Speaking (lượt / 10 phút)
              </label>
              <Input
                type="number"
                min={1}
                max={300}
                disabled={readOnly || saving}
                value={settings.ai_speaking_rate_limit_10m}
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? {
                          ...prev,
                          ai_speaking_rate_limit_10m: Number(e.target.value) || 25,
                        }
                      : prev
                  )
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Thông báo toàn hệ thống & Lý do thay đổi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nội dung thông báo toàn hệ thống (để trống nếu không hiển thị)
              </label>
              <Input
                value={settings.announcement_banner ?? ""}
                disabled={readOnly || saving}
                onChange={(e) =>
                  setSettings((prev) =>
                    prev ? { ...prev, announcement_banner: e.target.value || null } : prev
                  )
                }
                placeholder="Ví dụ: Hệ thống sẽ bảo trì định kỳ lúc 23:00 Chủ nhật..."
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Lý do cập nhật (lưu vào Audit Log)
              </label>
              <Input
                value={reason}
                disabled={readOnly || saving}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Mô tả ngắn lý do thay đổi cấu hình..."
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={readOnly || saving}
                className="gap-1.5 bg-indigo-600 hover:bg-indigo-700"
              >
                <Save className="h-4 w-4" />
                {saving ? "Đang lưu..." : "Lưu cấu hình hệ thống"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
