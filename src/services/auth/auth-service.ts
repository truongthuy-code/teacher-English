"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getAuthMode,
  getPublicSiteUrl,
  type DemoSessionValue,
} from "@/lib/supabase/config";
import type { TeacherProfile } from "@/types";

export interface AuthActionResult {
  ok: boolean;
  mode: "supabase" | "demo";
  message?: string;
  needsEmailVerification?: boolean;
  redirectTo?: string;
}

export async function enterDemoMode(
  mode: DemoSessionValue = "authenticated"
): Promise<AuthActionResult> {
  const res = await fetch("/api/auth/demo-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
  });

  if (!res.ok) {
    return {
      ok: false,
      mode: getAuthMode(),
      message: "Không thể khởi tạo phiên Demo. Hệ thống có thể đang dùng Supabase Auth thật.",
    };
  }

  return {
    ok: true,
    mode: "demo",
    redirectTo: mode === "onboarding" ? "/onboarding" : "/dashboard",
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "demo",
      message:
        "Supabase chưa được cấu hình nên xác thực email/mật khẩu thật chưa hoạt động. Bạn có thể dùng nút 'Vào Chế độ Demo an toàn' bên dưới.",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      mode: "supabase",
      message:
        error?.message === "Invalid login credentials"
          ? "Email hoặc mật khẩu không chính xác."
          : error?.message || "Đăng nhập thất bại. Vui lòng thử lại.",
    };
  }

  let onboardingCompleted = false;
  let role = "teacher";
  let accountStatus = "active";

  const { data: fullProfile, error: fullProfileError } = await supabase
    .from("profiles")
    .select("onboarding_completed, role, account_status")
    .eq("id", data.user.id)
    .maybeSingle();

  if (fullProfileError) {
    const { data: basicProfile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", data.user.id)
      .maybeSingle();
    onboardingCompleted = Boolean(basicProfile?.onboarding_completed);
  } else {
    onboardingCompleted = Boolean(fullProfile?.onboarding_completed);
    role = (fullProfile?.role ?? "teacher") as string;
    accountStatus = (fullProfile?.account_status ?? "active") as string;
  }

  const redirectTo =
    accountStatus !== "active"
      ? "/account-suspended"
      : role === "super_admin"
        ? "/admin"
        : onboardingCompleted
          ? "/dashboard"
          : "/onboarding";

  return {
    ok: true,
    mode: "supabase",
    redirectTo,
  };
}

export async function registerWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "demo",
      message:
        "Supabase chưa được cấu hình nên không thể tạo tài khoản thật. Hãy dùng nút 'Tạo hồ sơ Demo & thử Onboarding 6 bước' để trải nghiệm quy trình.",
    };
  }

  const siteUrl = getPublicSiteUrl();
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: {
        display_name: input.displayName.trim(),
        full_name: input.displayName.trim(),
      },
    },
  });

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: error.message || "Không thể đăng ký tài khoản. Vui lòng thử lại.",
    };
  }

  // If Supabase requires email confirmation, session is null until verified
  if (!data.session) {
    return {
      ok: true,
      mode: "supabase",
      needsEmailVerification: true,
      message:
        "Đăng ký thành công! Vui lòng mở hộp thư email và nhấn vào liên kết xác thực trước khi đăng nhập.",
    };
  }

  return {
    ok: true,
    mode: "supabase",
    redirectTo: "/onboarding",
  };
}

export async function sendPasswordReset(
  email: string
): Promise<AuthActionResult> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "demo",
      message:
        "Supabase chưa được cấu hình nên hệ thống không gửi email khôi phục thật. Bạn có thể xem trước giao diện đặt lại mật khẩu hoặc cấu hình Supabase theo hướng dẫn trong README.",
    };
  }

  const siteUrl = getPublicSiteUrl();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: error.message || "Không thể gửi yêu cầu khôi phục mật khẩu.",
    };
  }

  return {
    ok: true,
    mode: "supabase",
    message:
      "Nếu email đã được đăng ký, liên kết khôi phục mật khẩu đã được gửi tới hộp thư của bạn.",
  };
}

export async function updateUserPassword(
  newPassword: string
): Promise<AuthActionResult> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false,
      mode: "demo",
      message:
        "Chưa cấu hình Supabase Auth — không thể cập nhật mật khẩu thật trong Chế độ Demo.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return {
      ok: false,
      mode: "supabase",
      message: error.message || "Không thể cập nhật mật khẩu. Liên kết có thể đã hết hạn.",
    };
  }

  return {
    ok: true,
    mode: "supabase",
    message: "Đã cập nhật mật khẩu mới thành công.",
    redirectTo: "/dashboard",
  };
}

export async function signOutUser(): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  await fetch("/api/auth/demo-session", { method: "DELETE" });
}

export async function persistProfileToBackend(
  profile: Partial<TeacherProfile>
): Promise<{ ok: boolean; mode: "supabase" | "demo"; error?: string }> {
  const res = await fetch("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return {
      ok: false,
      mode: getAuthMode(),
      error: data.error || "Không thể đồng bộ hồ sơ lên máy chủ.",
    };
  }

  const data = (await res.json()) as { mode?: "supabase" | "demo" };
  return { ok: true, mode: data.mode ?? getAuthMode() };
}
