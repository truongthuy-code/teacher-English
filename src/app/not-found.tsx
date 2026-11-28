import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
        404 • Không tìm thấy trang
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        Trang bạn tìm kiếm không tồn tại
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Đường dẫn có thể đã thay đổi hoặc chưa được kích hoạt ở giai đoạn hiện tại.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Quay về Dashboard
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Trang giới thiệu</Link>
        </Button>
      </div>
    </div>
  );
}
