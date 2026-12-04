import { NextResponse } from "next/server";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
  type DemoSessionValue,
} from "@/lib/supabase/config";

/**
 * Demo session endpoint ONLY active when Supabase is not configured.
 * Strictly disabled (HTTP 403) once real Supabase credentials are present.
 */
export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Chế độ Demo đã tắt vì hệ thống đang dùng Supabase Auth thật." },
      { status: 403 }
    );
  }

  let mode: DemoSessionValue = "authenticated";
  try {
    const body = (await request.json()) as { mode?: string };
    if (body.mode === "onboarding") {
      mode = "onboarding";
    }
  } catch {
    mode = "authenticated";
  }

  const response = NextResponse.json({ ok: true, mode });
  response.cookies.set(DEMO_SESSION_COOKIE, mode, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(DEMO_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
