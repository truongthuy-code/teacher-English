import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  speakingDifficultySchema,
  speakingModeSchema,
} from "@/lib/ai/speaking/schemas";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const saveSessionSchema = z.object({
  id: z.string().min(1).max(160),
  mode: speakingModeSchema,
  title: z.string().min(1).max(240),
  topic: z.string().max(240).default(""),
  difficulty: speakingDifficultySchema.default("beginner"),
  subjectId: z.string().optional(),
  subjectName: z.string().optional(),
  lessonId: z.string().optional(),
  lessonTitle: z.string().optional(),
  teachingTask: z.string().optional(),
  runtimeMode: z.enum(["ai", "demo"]).default("demo"),
  messages: z
    .array(
      z.object({
        id: z.string().min(1),
        role: z.enum(["ai", "user"]),
        speakerLabel: z.string().default(""),
        text: z.string().min(1),
        vietnameseHelper: z.string().optional(),
        inputMethod: z.enum(["voice", "text"]).optional(),
        durationSeconds: z.number().int().min(0).optional(),
        feedback: z.unknown().optional(),
      })
    )
    .min(1)
    .max(100),
});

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
      sessions: [],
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

  const { data, error } = await supabase
    .from("speaking_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    sessions: data ?? [],
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = saveSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu phiên luyện nói không hợp lệ.",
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
      savedSessionId: parsed.data.id,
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

  const s = parsed.data;
  const upsertPayload = {
    user_id: user.id,
    client_session_id: s.id,
    mode: s.mode,
    title: s.title,
    topic: s.topic,
    difficulty: s.difficulty,
    subject_id: s.subjectId ?? null,
    subject_name: s.subjectName ?? null,
    lesson_id: s.lessonId ?? null,
    lesson_title: s.lessonTitle ?? null,
    teaching_task: s.teachingTask ?? null,
    runtime_mode: s.runtimeMode,
    updated_at: new Date().toISOString(),
  };

  let { data: sessionRow, error: sErr } = await supabase
    .from("speaking_sessions")
    .upsert(upsertPayload, { onConflict: "user_id,client_session_id" })
    .select("id")
    .single();

  // Graceful fallback if migration #11 hasn't been executed on Supabase yet
  if (sErr && sErr.code === "23514" && s.mode === "live-scenario") {
    const retry = await supabase
      .from("speaking_sessions")
      .upsert(
        {
          ...upsertPayload,
          mode: "free-conversation",
          title: s.title.startsWith("[Tình huống")
            ? s.title
            : `[Tình huống trực tiếp] ${s.title}`,
        },
        { onConflict: "user_id,client_session_id" }
      )
      .select("id")
      .single();
    sessionRow = retry.data;
    sErr = retry.error;
  }

  if (sErr || !sessionRow) {
    return NextResponse.json(
      { error: sErr?.message ?? "Failed to save speaking session" },
      { status: 500 }
    );
  }

  await supabase
    .from("speaking_messages")
    .delete()
    .eq("session_id", sessionRow.id)
    .eq("user_id", user.id);

  const msgRows = s.messages.map((m, idx) => ({
    session_id: sessionRow.id,
    user_id: user.id,
    message_index: idx,
    role: m.role,
    speaker_label: m.speakerLabel,
    message_text: m.text,
    vietnamese_helper: m.vietnameseHelper ?? null,
    input_method: m.inputMethod ?? null,
    duration_seconds: m.durationSeconds ?? 0,
    feedback_json: m.feedback ?? null,
  }));

  const { error: mErr } = await supabase
    .from("speaking_messages")
    .insert(msgRows);

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    savedSessionId: sessionRow.id,
  });
}
