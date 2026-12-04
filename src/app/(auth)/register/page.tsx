import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getAuthMode } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản",
};

export default function RegisterPage() {
  const authMode = getAuthMode();

  return (
    <AuthShell
      title="Tạo tài khoản giáo viên"
      description="Đăng ký để xây dựng lộ trình tiếng Anh 4 cấp độ từ chính giáo án môn học của bạn."
      authMode={authMode}
    >
      <RegisterForm authMode={authMode} />
    </AuthShell>
  );
}
