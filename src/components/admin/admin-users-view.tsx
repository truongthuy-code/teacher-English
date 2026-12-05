"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminUserSummary, UserRole } from "@/types";

interface UsersResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  users: AdminUserSummary[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

const ROLE_LABELS: Record<UserRole, { label: string; className: string }> = {
  super_admin: { label: "Super Admin", className: "bg-indigo-100 text-indigo-800" },
  admin: { label: "Admin (dự phòng)", className: "bg-sky-100 text-sky-800" },
  teacher: { label: "Giáo viên", className: "bg-slate-100 text-slate-700" },
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  active: { label: "Hoạt động", className: "bg-emerald-100 text-emerald-800" },
  suspended: { label: "Tạm khóa", className: "bg-amber-100 text-amber-800" },
  disabled: { label: "Vô hiệu hóa", className: "bg-rose-100 text-rose-800" },
};

export function AdminUsersView() {
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [onboardingFilter, setOnboardingFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formEmail, setFormEmail] = useState("");
  const [formName, setFormName] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formSchool, setFormSchool] = useState("");
  const [formRole, setFormRole] = useState<UserRole>("teacher");
  const [formReason, setFormReason] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        role: roleFilter,
        status: statusFilter,
        onboarding: onboardingFilter,
      });
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as UsersResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải danh sách tài khoản.");
        return;
      }
      setData(json);
    } catch {
      setError("Lỗi kết nối khi tải danh sách tài khoản.");
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, statusFilter, onboardingFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchUsers();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formEmail.trim(),
          displayName: formName.trim(),
          password: formPassword.trim() || undefined,
          schoolName: formSchool.trim() || undefined,
          role: formRole,
          reason: formReason.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; invited?: boolean };
      if (!res.ok) {
        setError(json.error || "Không thể tạo tài khoản.");
        return;
      }
      setNotice(
        json.invited
          ? `Đã gửi lời mời tạo tài khoản tới ${formEmail}.`
          : `Đã tạo tài khoản mới cho ${formEmail}.`
      );
      setCreateOpen(false);
      setFormEmail("");
      setFormName("");
      setFormPassword("");
      setFormSchool("");
      setFormRole("teacher");
      setFormReason("");
      await fetchUsers();
    } finally {
      setCreating(false);
    }
  }

  const readOnly = Boolean(data?.readOnly);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Quản lý Tài khoản Đăng ký
          </h1>
          <p className="text-sm text-slate-600">
            Tìm kiếm, phân quyền (Teacher / Admin / Super Admin), khóa/mở khóa và kiểm tra hoạt động tài khoản.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchUsers} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </Button>
          <Button
            size="sm"
            disabled={readOnly}
            onClick={() => setCreateOpen(true)}
            className="gap-1.5 bg-indigo-600 hover:bg-indigo-700"
            title={
              readOnly
                ? "Chế độ Demo chỉ cho xem trước — cấu hình Supabase để tạo tài khoản thật"
                : "Tạo hoặc mời tài khoản mới"
            }
          >
            <Plus className="h-4 w-4" />
            Tạo / Mời tài khoản
          </Button>
        </div>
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

      {/* Filter Bar */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm email, tên, trường..."
              className="pl-9"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
            aria-label="Lọc theo vai trò"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="teacher">Giáo viên (teacher)</option>
            <option value="admin">Admin (dự phòng)</option>
            <option value="super_admin">Super Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
            aria-label="Lọc theo trạng thái tài khoản"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="suspended">Tạm khóa</option>
            <option value="disabled">Vô hiệu hóa</option>
          </select>

          <select
            value={onboardingFilter}
            onChange={(e) => {
              setOnboardingFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
            aria-label="Lọc theo onboarding"
          >
            <option value="all">Mọi trạng thái onboarding</option>
            <option value="completed">Đã hoàn tất onboarding</option>
            <option value="pending">Chưa onboarding</option>
          </select>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Danh sách tài khoản ({data?.pagination.total ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : !data || data.users.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Không tìm thấy tài khoản nào phù hợp bộ lọc.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tài khoản</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Thống kê học tập</th>
                    <th className="px-4 py-3">Ngày tạo</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.users.map((u) => {
                    const roleMeta = ROLE_LABELS[u.role] ?? ROLE_LABELS.teacher;
                    const statusMeta =
                      STATUS_LABELS[u.accountStatus] ?? STATUS_LABELS.active;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900">
                              {u.displayName}
                            </span>
                            {u.isProtectedRoot && (
                              <Badge className="gap-1 bg-slate-900 text-[10px] text-white hover:bg-slate-900">
                                <Lock className="h-2.5 w-2.5" />
                                ROOT
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{u.email}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                            {u.schoolName && <span>{u.schoolName}</span>}
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <UserCheck className="h-3 w-3" />
                              {u.emailVerified ? "Email đã xác thực" : "Chưa xác thực email"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary" className={roleMeta.className}>
                            {roleMeta.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary" className={statusMeta.className}>
                            {statusMeta.label}
                          </Badge>
                          {!u.onboardingCompleted && (
                            <p className="mt-1 text-[11px] text-slate-400">Chưa onboarding</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <p>
                            {u.stats.subjectsCount} môn · {u.stats.lessonsCount} bài ·{" "}
                            {u.stats.documentsCount} tài liệu
                          </p>
                          <p className="text-slate-400">
                            {u.stats.aiGenerationsCount} lượt AI ·{" "}
                            {u.stats.learnedSentencesCount} câu đã nhớ
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/admin/users/${u.id}`}>Chi tiết</Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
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

      {/* Create / Invite User Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <Card className="w-full max-w-lg shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Shield className="h-4 w-4 text-indigo-600" />
                Tạo hoặc mời tài khoản mới
              </CardTitle>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="p-5">
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Email tài khoản *
                  </label>
                  <Input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="giaovien@truong.edu.vn"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tên hiển thị *
                  </label>
                  <Input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Cô Nguyễn Thị A"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Mật khẩu (bỏ trống để gửi email mời)
                    </label>
                    <Input
                      type="password"
                      minLength={8}
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      placeholder="Tối thiểu 8 ký tự"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Vai trò
                    </label>
                    <select
                      value={formRole}
                      onChange={(e) => setFormRole(e.target.value as UserRole)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="teacher">Giáo viên (teacher)</option>
                      <option value="admin">Admin (dự phòng)</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Trường học / Đơn vị
                  </label>
                  <Input
                    value={formSchool}
                    onChange={(e) => setFormSchool(e.target.value)}
                    placeholder="THPT Lê Quý Đôn"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Lý do (bắt buộc nếu chọn Super Admin)
                  </label>
                  <Input
                    required={formRole === "super_admin"}
                    value={formReason}
                    onChange={(e) => setFormReason(e.target.value)}
                    placeholder="Ghi nhận vào nhật ký kiểm toán..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateOpen(false)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating || readOnly}
                    className="bg-indigo-600 hover:bg-indigo-700"
                  >
                    {creating ? "Đang xử lý..." : "Xác nhận tạo"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
