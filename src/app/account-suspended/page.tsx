"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, LogOut, BookOpenCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { signOutUser } from "@/services/auth/auth-service";

export default function AccountSuspendedPage() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutUser();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-lg border-amber-200 shadow-sm">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <CardTitle className="text-xl text-slate-900">
            Tài khoản đang được tạm khóa
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 text-sm text-slate-600">
          <p className="text-center leading-relaxed">
            Tài khoản Teacher English AI của bạn hiện đang tạm ngưng hoạt động theo quyết
            định từ quản trị viên hệ thống.
          </p>

          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-blue-900">
            <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            <div className="space-y-1">
              <p className="font-medium">Dữ liệu học tập của bạn vẫn được bảo toàn</p>
              <p className="text-xs leading-relaxed text-blue-800/90">
                Toàn bộ môn học, giáo án đã tải lên, bài học tiếng Anh và tiến độ học tập
                của bạn không bị xóa. Khi quản trị viên mở khóa lại tài khoản, bạn có thể
                tiếp tục học ngay tại vị trí trước đó.
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            Nếu bạn cho rằng đây là sự nhầm lẫn hoặc cần hỗ trợ mở lại tài khoản, vui lòng
            liên hệ quản trị viên nhà trường / đơn vị vận hành.
          </p>

          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleSignOut}
              disabled={signingOut}
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              {signingOut ? "Đang đăng xuất..." : "Đăng xuất khỏi tài khoản"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
