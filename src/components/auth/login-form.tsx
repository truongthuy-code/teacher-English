"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, LogIn, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner, SuccessBanner } from "@/components/ui/state-banner";
import {
  enterDemoMode,
  signInWithEmail,
} from "@/services/auth/auth-service";
import type { AuthMode } from "@/types";

interface LoginFormProps {
  authMode: AuthMode;
  nextPath?: string;
  initialNotice?: string;
  initialError?: string;
}

export function LoginForm({
  authMode,
  nextPath,
  initialNotice,
  initialError,
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(
    authMode === "demo" ? "minhanh.teacher@edu.vn" : ""
  );
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(initialNotice ?? null);

  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/dashboard";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    const result = await signInWithEmail(email, password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.message ?? "Đăng nhập không thành công.");
      return;
    }

    const hasExplicitNext = Boolean(
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
    );
    const destination =
      result.redirectTo === "/account-suspended" ||
      result.redirectTo === "/onboarding"
        ? result.redirectTo
        : hasExplicitNext
          ? safeNext
          : result.redirectTo || safeNext;

    window.location.assign(destination);
  };

  const handleEnterDemo = async (mode: "authenticated" | "onboarding") => {
    setError(null);
    setDemoLoading(true);
    const result = await enterDemoMode(mode);
    setDemoLoading(false);

    if (!result.ok) {
      setError(result.message ?? "Không thể vào chế độ Demo.");
      return;
    }

    router.push(mode === "onboarding" ? "/onboarding" : safeNext);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {error ? <ErrorBanner title={error} /> : null}
      {notice ? <SuccessBanner title={notice} /> : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-xs font-medium text-slate-700">
            Email giáo viên
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="tenban@truonghoc.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="text-xs font-medium text-slate-700"
            >
              Mật khẩu
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
            <LogIn className="h-4 w-4" />
          )}
          {authMode === "supabase"
            ? "Đăng nhập bằng Supabase"
            : "Đăng nhập thật (Cần cấu hình Supabase)"}
        </Button>
      </form>

      {authMode === "demo" ? (
        <div className="space-y-2.5 border-t border-slate-100 pt-4">
          <p className="text-center text-xs font-medium text-slate-500">
            Trải nghiệm không cần tài khoản Supabase
          </p>
          <Button
            type="button"
            variant="default"
            className="w-full"
            disabled={demoLoading}
            onClick={() => handleEnterDemo("authenticated")}
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Vào Chế độ Demo an toàn (Dashboard)
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={demoLoading}
            onClick={() => handleEnterDemo("onboarding")}
          >
            Thử quy trình Onboarding giáo viên (6 bước)
          </Button>
        </div>
      ) : null}

      <p className="text-center text-xs text-slate-600">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="font-semibold text-blue-600 hover:underline">
          Đăng ký miễn phí
        </Link>
      </p>
    </div>
  );
}
