"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Shield,
  ShieldAlert,
  Trash2,
  Unlock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminAuditLogRecord, AdminUserSummary, UserRole } from "@/types";

interface UserDetailResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  user: AdminUserSummary & {
    storageBytesUsed: number;
    quizAttemptsCount: number;
    speakingSessionsCount: number;
    teachingScriptsCount: number;
  };
  recentAuditLogs: AdminAuditLogRecord[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminUserDetailView({ userId }: { userId: string }) {
  const router = useRouter();
  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [reason, setReason] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("teacher");
  const [roleConfirmEmail, setRoleConfirmEmail] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deleteReason, setDeleteReason] = useState("");

  const loadUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as UserDetailResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải chi tiết tài khoản.");
        return;
      }
      setData(json);
      setSelectedRole(json.user.role);
      setAdminNotes(json.user.adminNotes ?? "");
    } catch {
      setError("Lỗi kết nối khi tải chi tiết tài khoản.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  async function runPatch(body: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(json.error || "Thao tác thất bại.");
        return;
      }
      setNotice(json.message || successMsg);
      setReason("");
      setRoleConfirmEmail("");
      await loadUser();
    } finally {
      setBusy(false);
    }
  }

  async function handleHardDelete(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmEmail: deleteEmail.trim(),
          reason: deleteReason.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể xóa vĩnh viễn tài khoản.");
        return;
      }
      router.replace("/admin/users");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="border-rose-200 bg-rose-50">
        <CardContent className="space-y-3 p-6 text-sm text-rose-800">
          <p>{error || "Không tìm thấy tài khoản."}</p>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/users">← Quay lại danh sách</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { user, readOnly, recentAuditLogs } = data;
  const actionsDisabled = readOnly || busy;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách tài khoản
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{user.displayName}</h1>
            {user.isProtectedRoot && (
              <Badge className="gap-1 bg-slate-900 text-white hover:bg-slate-900">
                <Lock className="h-3 w-3" />
                ROOT PROTECTED
              </Badge>
            )}
            <Badge
              variant="secondary"
              className={
                user.accountStatus === "active"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }
            >
              {user.accountStatus}
            </Badge>
          </div>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={actionsDisabled}
          onClick={() =>
            runPatch(
              { action: "send_password_reset", reason: "Quản trị viên hỗ trợ đặt lại mật khẩu" },
              "Đã gửi liên kết đặt lại mật khẩu tới email người dùng."
            )
          }
          className="gap-1.5"
        >
          <KeyRound className="h-4 w-4" />
          Gửi email đặt lại mật khẩu
        </Button>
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

      {/* Aggregate Stats (strictly metadata — zero private teacher text) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Môn / Bài học</p>
            <p className="mt-1 text-xl font-bold">
              {user.stats.subjectsCount} / {user.stats.lessonsCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Tài liệu / Dung lượng</p>
            <p className="mt-1 text-xl font-bold">
              {user.stats.documentsCount} ({formatBytes(user.storageBytesUsed)})
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Lượt AI / Kịch bản</p>
            <p className="mt-1 text-xl font-bold">
              {user.stats.aiGenerationsCount} / {user.teachingScriptsCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Quiz / Phiên nói</p>
            <p className="mt-1 text-xl font-bold">
              {user.quizAttemptsCount} / {user.speakingSessionsCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Câu đã nhớ</p>
            <p className="mt-1 text-xl font-bold">{user.stats.learnedSentencesCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Governance Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Status Control */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-indigo-600" />
              Trạng thái tài khoản & Bảo toàn dữ liệu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-xs leading-relaxed text-slate-600">
              <strong>Tạm khóa (Suspend)</strong> chặn truy cập tức thì nhưng{" "}
              <strong>giữ nguyên 100% bài học, tài liệu và tiến độ</strong> của giáo viên.
              Khi mở khóa lại, tài khoản tiếp tục sử dụng bình thường.
            </p>

            {user.suspendedReason && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Lý do khóa hiện tại:</strong> {user.suspendedReason}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Lý do thao tác (ghi bắt buộc vào nhật ký kiểm toán)
              </label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập lý do khóa hoặc mở khóa..."
                disabled={actionsDisabled || user.isProtectedRoot}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {user.accountStatus === "active" ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={actionsDisabled || user.isProtectedRoot || reason.trim().length < 3}
                    onClick={() =>
                      runPatch(
                        { action: "suspend", reason: reason.trim() },
                        "Đã tạm khóa tài khoản (dữ liệu vẫn được bảo toàn)."
                      )
                    }
                    className="gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-50"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Tạm khóa tài khoản
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={actionsDisabled || user.isProtectedRoot || reason.trim().length < 3}
                    onClick={() =>
                      runPatch(
                        { action: "disable", reason: reason.trim() },
                        "Đã vô hiệu hóa tài khoản."
                      )
                    }
                    className="gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-50"
                  >
                    Vô hiệu hóa
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  disabled={actionsDisabled}
                  onClick={() =>
                    runPatch(
                      { action: "activate", reason: reason.trim() || "Mở khóa tài khoản" },
                      "Đã mở khóa và kích hoạt lại tài khoản."
                    )
                  }
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Mở khóa tài khoản
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Role Control */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Phân quyền vai trò (RBAC)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Vai trò mới
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                disabled={actionsDisabled || user.isProtectedRoot}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="teacher">Giáo viên (teacher)</option>
                <option value="admin">Admin (dự phòng mở rộng)</option>
                <option value="super_admin">Super Admin (toàn quyền hệ thống)</option>
              </select>
            </div>

            {selectedRole === "super_admin" && user.role !== "super_admin" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-rose-700">
                  Xác nhận lại email ({user.email}) để cấp quyền Super Admin *
                </label>
                <Input
                  value={roleConfirmEmail}
                  onChange={(e) => setRoleConfirmEmail(e.target.value)}
                  placeholder={user.email}
                  disabled={actionsDisabled}
                />
              </div>
            )}

            <Button
              size="sm"
              disabled={
                actionsDisabled ||
                user.isProtectedRoot ||
                selectedRole === user.role ||
                reason.trim().length < 3
              }
              onClick={() =>
                runPatch(
                  {
                    action: "update_role",
                    role: selectedRole,
                    reason: reason.trim(),
                    confirmEmail: roleConfirmEmail.trim() || undefined,
                  },
                  `Đã cập nhật vai trò sang ${selectedRole}.`
                )
              }
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              Cập nhật vai trò
            </Button>
            <p className="text-[11px] text-slate-400">
              Hệ thống tự động chặn tự đổi vai trò chính mình, chặn hạ quyền tài khoản Root và
              chặn xóa/hạ quyền Super Admin hoạt động cuối cùng.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Admin Internal Notes + Danger Zone */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ghi chú quản trị nội bộ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={4}
              disabled={actionsDisabled}
              placeholder="Ghi chú nội bộ dành riêng cho Super Admin (giáo viên không nhìn thấy)..."
              className="w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={actionsDisabled}
              onClick={() =>
                runPatch(
                  { action: "update_notes", adminNotes },
                  "Đã lưu ghi chú quản trị nội bộ."
                )
              }
            >
              Lưu ghi chú
            </Button>
          </CardContent>
        </Card>

        <Card className="border-rose-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-rose-700">
              <Trash2 className="h-4 w-4" />
              Vùng nguy hiểm — Xóa vĩnh viễn tài khoản
            </CardTitle>
          </CardHeader>
          <CardContent>
            {user.isProtectedRoot ? (
              <p className="text-xs text-slate-600">
                Tài khoản Super Admin gốc (<code>is_protected_root = true</code>) được bảo
                vệ ở cả tầng API và PostgreSQL trigger, không thể xóa từ giao diện web.
              </p>
            ) : (
              <form onSubmit={handleHardDelete} className="space-y-3">
                <p className="text-xs text-rose-700">
                  Hành động này xóa vĩnh viễn tài khoản khỏi Supabase Auth, toàn bộ dữ liệu
                  liên quan và các tệp trong Storage. Ưu tiên dùng <strong>Tạm khóa</strong>{" "}
                  trừ khi thật sự cần xóa.
                </p>
                <Input
                  value={deleteEmail}
                  onChange={(e) => setDeleteEmail(e.target.value)}
                  placeholder={`Nhập đúng ${user.email} để xác nhận`}
                  disabled={actionsDisabled}
                  required
                />
                <Input
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Lý do xóa vĩnh viễn (tối thiểu 5 ký tự)"
                  disabled={actionsDisabled}
                  required
                  minLength={5}
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="destructive"
                  disabled={
                    actionsDisabled ||
                    deleteEmail.trim().toLowerCase() !== user.email.toLowerCase() ||
                    deleteReason.trim().length < 5
                  }
                >
                  Xóa vĩnh viễn tài khoản
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Audit History for this User */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lịch sử kiểm toán liên quan</CardTitle>
        </CardHeader>
        <CardContent>
          {recentAuditLogs.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              Chưa có hành động quản trị nào ghi nhận trên tài khoản này.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {recentAuditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <div>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {log.action}
                    </Badge>
                    <p className="mt-1 text-xs text-slate-700">{log.reason}</p>
                    <p className="text-[11px] text-slate-400">Bởi {log.actorEmail}</p>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
