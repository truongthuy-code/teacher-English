import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mapSupabaseRowToTeacherProfile } from "@/lib/supabase/profile-mapper";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SupabaseProfileRow } from "@/types";

const ALLOWED_ENGLISH_LEVELS = new Set([
  "beginner",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "unknown",
]);
const ALLOWED_DAILY_MINUTES = new Set([5, 10, 15, 20, 30]);
const ALLOWED_UI_LANGUAGES = new Set(["vi", "bilingual", "en"]);
const ALLOWED_VOICES = new Set(["en-US", "en-GB", "en-AU"]);

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { mode: "demo", profile: null },
      { status: 200 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Không thể tải hồ sơ người dùng." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    profile: data ? mapSupabaseRowToTeacherProfile(data as SupabaseProfileRow) : null,
  });
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { mode: "demo", savedLocallyOnly: true },
      { status: 200 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as Record<string, unknown>;

  const englishLevel =
    typeof body.englishStartLevel === "string" &&
    ALLOWED_ENGLISH_LEVELS.has(body.englishStartLevel)
      ? body.englishStartLevel
      : "beginner";

  const dailyStudyMinutes =
    typeof body.dailyGoalMinutes === "number" &&
    ALLOWED_DAILY_MINUTES.has(body.dailyGoalMinutes)
      ? body.dailyGoalMinutes
      : 15;

  const uiLanguage =
    typeof body.uiLanguage === "string" &&
    ALLOWED_UI_LANGUAGES.has(body.uiLanguage)
      ? body.uiLanguage
      : "vi";

  const preferredVoice =
    typeof body.preferredVoice === "string" &&
    ALLOWED_VOICES.has(body.preferredVoice)
      ? body.preferredVoice
      : "en-US";

  const speechRateRaw = Number(body.preferredSpeechRate);
  const preferredSpeechRate =
    Number.isFinite(speechRateRaw) && speechRateRaw >= 0.5 && speechRateRaw <= 1.25
      ? Number(speechRateRaw.toFixed(2))
      : 0.9;

  // Strictly bind `id` to authenticated `user.id` — prevents cross-user writes at both API & RLS layers.
  const payload = {
    id: user.id,
    email: user.email ?? "",
    display_name:
      typeof body.displayName === "string" ? body.displayName.trim().slice(0, 120) : "",
    full_name:
      typeof body.fullName === "string" ? body.fullName.trim().slice(0, 120) : "",
    education_level:
      typeof body.educationLevel === "string"
        ? body.educationLevel.trim().slice(0, 60)
        : "THPT",
    school_name:
      typeof body.schoolName === "string" ? body.schoolName.trim().slice(0, 160) : "",
    country:
      typeof body.country === "string" ? body.country.trim().slice(0, 80) : "Việt Nam",
    subjects: Array.isArray(body.activeSubjectIds)
      ? body.activeSubjectIds.filter((s): s is string => typeof s === "string").slice(0, 20)
      : [],
    english_level: englishLevel,
    learning_goals: Array.isArray(body.learningGoals)
      ? body.learningGoals.filter((g): g is string => typeof g === "string").slice(0, 12)
      : [],
    daily_study_minutes: dailyStudyMinutes,
    ui_language: uiLanguage,
    preferred_voice: preferredVoice,
    preferred_speech_rate: preferredSpeechRate,
    onboarding_completed:
      typeof body.onboardingCompleted === "boolean"
        ? body.onboardingCompleted
        : true,
  };

  const { data, error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    console.error("[api/profile] upsert failed:", error.code, error.message);
    const detail =
      error.code === "42P01"
        ? "Bảng public.profiles chưa tồn tại trên Supabase. Vui lòng chạy các tệp SQL migration trong supabase/migrations/."
        : error.code === "42501"
          ? "Không có quyền cập nhật hồ sơ (kiểm tra RLS policy của bảng public.profiles)."
          : `Không thể lưu hồ sơ lên Supabase (${error.code ?? "DB"}: ${error.message}).`;
    return NextResponse.json(
      { error: detail },
      { status: 500 }
    );
  }

  return NextResponse.json({
    mode: "supabase",
    profile: mapSupabaseRowToTeacherProfile(data as SupabaseProfileRow),
  });
}
