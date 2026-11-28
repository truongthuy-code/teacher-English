"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogIn, Menu, ShieldCheck, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LandingHeader() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState("minhanh.teacher@edu.vn");

  const handleDemoLogin = (event: React.FormEvent) => {
    event.preventDefault();
    setLoginOpen(false);
    router.push("/dashboard");
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#quy-trinh" className="transition-colors hover:text-blue-600">
              Quy trình
            </a>
            <a href="#bon-cap-do" className="transition-colors hover:text-blue-600">
              4 Cấp độ
            </a>
            <a href="#tinh-nang" className="transition-colors hover:text-blue-600">
              Tính năng
            </a>
            <a href="#mon-hoc" className="transition-colors hover:text-blue-600">
              Môn học
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Button variant="ghost" size="sm" onClick={() => setLoginOpen(true)}>
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard">
                Bắt đầu học
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Mở menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-medium text-slate-700">
              <a
                href="#quy-trinh"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-1.5 hover:bg-slate-50"
              >
                Quy trình hoạt động
              </a>
              <a
                href="#bon-cap-do"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-1.5 hover:bg-slate-50"
              >
                Lộ trình 4 cấp độ
              </a>
              <a
                href="#tinh-nang"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-1.5 hover:bg-slate-50"
              >
                Tính năng nổi bật
              </a>
              <a
                href="#mon-hoc"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-1.5 hover:bg-slate-50"
              >
                Môn học hỗ trợ
              </a>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginOpen(true);
                  }}
                >
                  Đăng nhập
                </Button>
                <Button asChild>
                  <Link href="/dashboard">Bắt đầu học</Link>
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* Clean Demo Sign-in Modal (Ready for Supabase Auth in next stages) */}
      {loginOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="login-modal-title" className="text-lg font-bold text-slate-900">
                  Đăng nhập Teacher English AI
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Trải nghiệm ngay không gian học dành cho giáo viên ở chế độ Demo Giai đoạn 1.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLoginOpen(false)}
                aria-label="Đóng hộp thoại đăng nhập"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleDemoLogin} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="demo-email" className="text-xs font-medium text-slate-700">
                  Email giáo viên
                </label>
                <Input
                  id="demo-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-900">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <p>
                    Xác thực tài khoản thật bằng Supabase Auth sẽ được kết nối ở giai đoạn tiếp theo. Hiện tại bạn có thể vào thẳng Dashboard với hồ sơ giáo viên mẫu.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLoginOpen(false)}
                >
                  Hủy
                </Button>
                <Button type="submit">
                  Vào không gian học
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
