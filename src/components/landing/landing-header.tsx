"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, LogIn, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";

export function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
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
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/register">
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
              <Button asChild variant="outline">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  Đăng nhập
                </Link>
              </Button>
              <Button asChild>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  Bắt đầu học
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
