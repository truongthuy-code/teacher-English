import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl bg-blue-600 px-6 py-10 text-center text-white sm:px-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
            Teach Your Subject. Learn English with AI.
          </p>
          <h2 className="mx-auto mt-2 max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">
            Sẵn sàng học tiếng Anh từ chính giáo án tiếp theo của bạn?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-blue-100 sm:text-base">
            Bắt đầu với 15 phút mỗi ngày, từng bước làm chủ từ vựng chuyên môn và tự tin giao tiếp
            tiếng Anh trong giảng dạy.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50"
            >
              <Link href="/dashboard">
                Bắt đầu học miễn phí
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-blue-400 bg-blue-700/40 text-white hover:bg-blue-700 hover:text-white"
            >
              <Link href="/documents">Thử tải giáo án lên</Link>
            </Button>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-sm text-slate-500 sm:flex-row">
          <BrandLogo href="/" />
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs">
            <Link href="/dashboard" className="hover:text-blue-600">
              Dashboard
            </Link>
            <Link href="/subjects" className="hover:text-blue-600">
              Môn học
            </Link>
            <Link href="/learning" className="hover:text-blue-600">
              Khu vực học tập
            </Link>
            <Link href="/speaking" className="hover:text-blue-600">
              Luyện nói
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            © 2026 Teacher English AI. Giai đoạn 1.
          </p>
        </div>
      </div>
    </footer>
  );
}
