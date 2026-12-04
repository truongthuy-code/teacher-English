import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getAuthMode } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Quên mật khẩu",
};

export default function ForgotPasswordPage() {
  const authMode = getAuthMode();

  return (
    <AuthShell
      title="Khôi phục mật khẩu"
      description="Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu an toàn qua Supabase Auth."
      authMode={authMode}
    >
      <ForgotPasswordForm authMode={authMode} />
    </AuthShell>
  );
}
