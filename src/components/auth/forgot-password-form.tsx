"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner, SuccessBanner } from "@/components/ui/state-banner";
import { sendPasswordReset } from "@/services/auth/auth-service";
import type { AuthMode } from "@/types";

interface ForgotPasswordFormProps {
  authMode: AuthMode;
}

export function ForgotPasswordForm({ authMode }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    const result = await sendPasswordReset(email);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.message ?? "Không thể gửi yêu cầu khôi phục.");
      return;
    }

    setSuccess(
      result.message ?? "Đã gửi hướng dẫn khôi phục mật khẩu tới email của bạn."
    );
  };

  return (
    <div className="space-y-5">
      {error ? <ErrorBanner title={error} /> : null}
      {success ? <SuccessBanner title={success} /> : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="forgot-email"
            className="text-xs font-medium text-slate-700"
          >
            Email tài khoản đã đăng ký
          </label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="tenban@truonghoc.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            <Mail className="h-4 w-4" />
          )}
          {authMode === "supabase"
            ? "Gửi liên kết khôi phục mật khẩu"
            : "Gửi email khôi phục (Cần cấu hình Supabase)"}
        </Button>
      </form>

      {authMode === "demo" ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
          <p>
            Ở Chế độ Demo cục bộ, hệ thống không gửi email thật. Bạn có thể xem trước giao diện đặt lại mật khẩu tại{" "}
            <Link
              href="/reset-password"
              className="font-semibold text-blue-600 hover:underline"
            >
              /reset-password
            </Link>
            .
          </p>
        </div>
      ) : null}

      <div className="text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại đăng nhập
        </Link>
      </div>
    </div>
  );
}
