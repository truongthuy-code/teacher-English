"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Sparkles, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner, SuccessBanner } from "@/components/ui/state-banner";
import {
  enterDemoMode,
  registerWithEmail,
} from "@/services/auth/auth-service";
import type { AuthMode } from "@/types";

const DEMO_DRAFT_KEY = "teacher_english_ai_onboarding_draft";

interface RegisterFormProps {
  authMode: AuthMode;
}

export function RegisterForm({ authMode }: RegisterFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(
    null
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setVerificationMessage(null);

    if (password.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSubmitting(true);
    const result = await registerWithEmail({
      displayName: displayName.trim() || "Giáo viên",
      email,
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.message ?? "Đăng ký thất bại.");
      return;
    }

    if (result.needsEmailVerification) {
      setVerificationMessage(
        result.message ?? "Vui lòng kiểm tra email để xác thực tài khoản."
      );
      return;
    }

    router.push(result.redirectTo ?? "/onboarding");
    router.refresh();
  };

  const handleDemoRegisterAndOnboard = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      window.localStorage.setItem(
        DEMO_DRAFT_KEY,
        JSON.stringify({
          displayName: displayName.trim() || "Cô Minh Anh",
          email: email.trim() || "minhanh.teacher@edu.vn",
        })
      );
    } catch {
      // Ignore storage error
    }

    const result = await enterDemoMode("onboarding");
    setDemoLoading(false);

    if (!result.ok) {
      setError(result.message ?? "Không thể mở Onboarding Demo.");
      return;
    }

    router.push("/onboarding");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {error ? <ErrorBanner title={error} /> : null}
      {verificationMessage ? (
        <SuccessBanner
          title="Kiểm tra hộp thư email của bạn"
          description={verificationMessage}
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/login">Tới đăng nhập</Link>
            </Button>
          }
        />
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="reg-name" className="text-xs font-medium text-slate-700">
            Tên hiển thị của bạn
          </label>
          <Input
            id="reg-name"
            placeholder="Ví dụ: Cô Minh Anh hoặc Thầy Hoàng Nam"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="text-xs font-medium text-slate-700">
            Email
          </label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="tenban@truonghoc.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="reg-password"
              className="text-xs font-medium text-slate-700"
            >
              Mật khẩu
            </label>
            <Input
              id="reg-password"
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
              htmlFor="reg-confirm"
              className="text-xs font-medium text-slate-700"
            >
              Nhập lại mật khẩu
            </label>
            <Input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Xác nhận mật khẩu"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={submitting || authMode === "demo"}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {authMode === "supabase"
            ? "Tạo tài khoản & Thiết lập lộ trình"
            : "Đăng ký thật (Cần cấu hình Supabase)"}
        </Button>
      </form>

      {authMode === "demo" ? (
        <div className="space-y-2.5 border-t border-slate-100 pt-4">
          <p className="text-center text-xs font-medium text-slate-500">
            Dùng thử quy trình Đăng ký → Onboarding ngay bây giờ
          </p>
          <Button
            type="button"
            className="w-full"
            disabled={demoLoading}
            onClick={handleDemoRegisterAndOnboard}
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Tạo hồ sơ Demo & bắt đầu Onboarding 6 bước
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : null}

      <p className="text-center text-xs text-slate-600">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-semibold text-blue-600 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
