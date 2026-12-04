"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner, SuccessBanner } from "@/components/ui/state-banner";
import { updateUserPassword } from "@/services/auth/auth-service";
import type { AuthMode } from "@/types";

interface ResetPasswordFormProps {
  authMode: AuthMode;
}

export function ResetPasswordForm({ authMode }: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (password.length < 6) {
      setError("Mật khẩu mới cần tối thiểu 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận chưa trùng khớp.");
      return;
    }

    setSubmitting(true);
    const result = await updateUserPassword(password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.message ?? "Không thể đặt lại mật khẩu.");
      return;
    }

    setSuccess(result.message ?? "Đã cập nhật mật khẩu thành công.");
    window.setTimeout(() => {
      router.push("/login?notice=password-updated");
    }, 1200);
  };

  return (
    <div className="space-y-5">
      {error ? <ErrorBanner title={error} /> : null}
      {success ? <SuccessBanner title={success} /> : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="reset-password"
            className="text-xs font-medium text-slate-700"
          >
            Mật khẩu mới
          </label>
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            placeholder="Tối thiểu 6 ký tự"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reset-confirm"
            className="text-xs font-medium text-slate-700"
          >
            Xác nhận mật khẩu mới
          </label>
          <Input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={submitting || authMode === "demo"}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <KeyRound className="h-4 w-4" />
          )}
          {authMode === "supabase"
            ? "Lưu mật khẩu mới"
            : "Lưu mật khẩu (Cần cấu hình Supabase)"}
        </Button>
      </form>

      <p className="text-center text-xs text-slate-600">
        <Link href="/login" className="font-semibold text-blue-600 hover:underline">
          Quay về trang đăng nhập
        </Link>
      </p>
    </div>
  );
}
