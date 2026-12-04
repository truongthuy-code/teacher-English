import Link from "next/link";
import { ArrowLeft, Info, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge } from "@/components/ui/badge";
import type { AuthMode } from "@/types";

interface AuthShellProps {
  title: string;
  description: string;
  authMode: AuthMode;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  description,
  authMode,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-blue-50/60 via-slate-50 to-white">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandLogo href="/" />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-blue-600 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Về trang giới thiệu
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-12 pt-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <Badge variant={authMode === "supabase" ? "success" : "warning"}>
              {authMode === "supabase" ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  Supabase Auth
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Chế độ Demo an toàn
                </span>
              )}
            </Badge>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {description}
          </p>

          {authMode === "demo" ? (
            <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950">
              <p className="font-semibold">
                Supabase chưa được cấu hình (Chế độ Demo an toàn)
              </p>
              <p className="mt-1 text-amber-900/90">
                Xác thực tài khoản thật và gửi email hiện chưa kích hoạt vì chưa có biến môi trường{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>
                . Bạn vẫn có thể trải nghiệm đầy đủ giao diện, luồng Onboarding 6 bước và Dashboard bằng phiên Demo cục bộ.
              </p>
            </div>
          ) : null}

          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
