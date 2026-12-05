import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function isDemoAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding";
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      mode: "demo",
      source: "client-local-store",
      note: "Thống kê phân tích được tính trực tiếp từ dữ liệu học tập thực tế lưu trên trình duyệt của bạn (Chế độ Demo an toàn).",
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    progressRes,
    srsRes,
    vocabRes,
    quizRes,
    speakingRes,
    scriptsRes,
  ] = await Promise.all([
    supabase.from("sentence_progress").select("*").eq("user_id", user.id),
    supabase.from("review_schedule").select("*").eq("user_id", user.id),
    supabase.from("vocabulary_progress").select("*").eq("user_id", user.id),
    supabase
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", user.id)
      .order("completed_at", { ascending: false })
      .limit(30),
    supabase
      .from("speaking_sessions")
      .select("id, mode, updated_at")
      .eq("user_id", user.id),
    supabase
      .from("teaching_scripts")
      .select("id, script_level, updated_at")
      .eq("user_id", user.id),
  ]);

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    source: "postgresql",
    counts: {
      sentenceProgress: progressRes.data?.length ?? 0,
      reviewSchedule: srsRes.data?.length ?? 0,
      vocabularyProgress: vocabRes.data?.length ?? 0,
      quizAttempts: quizRes.data?.length ?? 0,
      speakingSessions: speakingRes.data?.length ?? 0,
      teachingScripts: scriptsRes.data?.length ?? 0,
    },
  });
}
