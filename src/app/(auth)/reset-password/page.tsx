import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getAuthMode } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu",
};

export default function ResetPasswordPage() {
  const authMode = getAuthMode();

  return (
    <AuthShell
      title="Đặt lại mật khẩu mới"
      description="Nhập mật khẩu mới cho tài khoản Teacher English AI của bạn."
      authMode={authMode}
    >
      <ResetPasswordForm authMode={authMode} />
    </AuthShell>
  );
}
