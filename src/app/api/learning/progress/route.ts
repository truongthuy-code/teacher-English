import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const sentenceProgressPayloadSchema = z.object({
  sentenceId: z.string().min(1).max(160),
  lessonId: z.string().min(1).max(160),
  status: z.enum(["new", "learning", "known", "review_due"]),
  studyCount: z.number().int().min(0).max(100000),
  correctCount: z.number().int().min(0).max(100000),
  studyTimeSeconds: z.number().int().min(0).max(1000000),
  isFavorite: z.boolean().optional(),
  personalNote: z.string().max(2000).default(""),
  lastStudiedAt: z.string().nullable().optional(),
});

async function isDemoAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lessonId = searchParams.get("lessonId");

  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      mode: "demo",
      records: [],
      note: "Tiến độ học đang được lưu cục bộ trên trình duyệt (Chế độ Demo an toàn).",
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

  let query = supabase
    .from("sentence_progress")
    .select("*")
    .eq("user_id", user.id);

  if (lessonId) {
    query = query.eq("lesson_id", lessonId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    records: data ?? [],
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = sentenceProgressPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu tiến độ học không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      mode: "demo",
      saved: parsed.data,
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

  const payload = parsed.data;
  const { data, error } = await supabase
    .from("sentence_progress")
    .upsert(
      {
        user_id: user.id,
        sentence_id: payload.sentenceId,
        lesson_id: payload.lessonId,
        status: payload.status,
        study_count: payload.studyCount,
        correct_count: payload.correctCount,
        study_time_seconds: payload.studyTimeSeconds,
        is_favorite: payload.isFavorite ?? false,
        personal_note: payload.personalNote,
        last_studied_at: payload.lastStudiedAt ?? new Date().toISOString(),
      },
      { onConflict: "user_id,sentence_id" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    saved: data,
  });
}
