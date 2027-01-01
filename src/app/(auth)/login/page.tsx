import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getAuthMode } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string; notice?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolved = await searchParams;
  const authMode = getAuthMode();

  const initialError =
    resolved.error === "auth-callback-failed"
      ? "Liên kết xác thực không hợp lệ hoặc đã hết hạn. Vui lòng thử đăng nhập lại."
      : resolved.error === "supabase-timeout"
        ? "Không thể kết nối máy chủ xác thực Supabase (dự án Supabase có thể đang tạm dừng hoặc phản hồi chậm). Vui lòng kiểm tra Supabase Dashboard rồi thử đăng nhập lại."
        : undefined;

  const initialNotice =
    resolved.notice === "signed-out"
      ? "Bạn đã đăng xuất an toàn."
      : resolved.notice === "password-updated"
        ? "Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới."
        : undefined;

  return (
    <AuthShell
      title="Đăng nhập"
      description="Tiếp tục hành trình học tiếng Anh từ chính giáo án môn học của bạn."
      authMode={authMode}
    >
      <LoginForm
        authMode={authMode}
        nextPath={resolved.next}
        initialNotice={initialNotice}
        initialError={initialError}
      />
    </AuthShell>
  );
}
