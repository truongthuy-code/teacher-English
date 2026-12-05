import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  teachingScriptLevelSchema,
  teachingScriptLineSchema,
  teachingSlideBlockSchema,
} from "@/lib/ai/teaching-script/schemas";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const saveScriptSchema = z.object({
  id: z.string().min(1).max(160),
  title: z.string().min(1).max(240),
  subjectId: z.string().min(1),
  subjectName: z.string().default(""),
  lessonId: z.string().min(1),
  lessonTitle: z.string().default(""),
  documentId: z.string().optional(),
  documentTitle: z.string().optional(),
  documentFileType: z.string().optional(),
  teacherEnglishLevel: z.string().default("beginner"),
  scriptLevel: teachingScriptLevelSchema,
  hasSlideMode: z.boolean().default(false),
  slides: z.array(teachingSlideBlockSchema).default([]),
  lines: z.array(teachingScriptLineSchema).min(1),
  runtimeMode: z.enum(["ai", "demo"]).default("demo"),
  provider: z.string().default("demo"),
  model: z.string().default("demo-teaching-script-generator"),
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
    return NextResponse.json({ ok: true, mode: "demo", scripts: [] });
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
    .from("teaching_scripts")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, mode: "supabase", scripts: data ?? [] });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = saveScriptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu kịch bản giảng dạy không hợp lệ.",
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
      savedScriptId: parsed.data.id,
      lineCount: parsed.data.lines.length,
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
  const { data, error } = await supabase
    .from("teaching_scripts")
    .upsert(
      {
        user_id: user.id,
        client_script_id: s.id,
        title: s.title,
        subject_id: s.subjectId,
        subject_name: s.subjectName,
        lesson_id: s.lessonId,
        lesson_title: s.lessonTitle,
        document_id: s.documentId ?? null,
        document_title: s.documentTitle ?? null,
        document_file_type: s.documentFileType ?? null,
        teacher_english_level: s.teacherEnglishLevel,
        script_level: s.scriptLevel,
        has_slide_mode: s.hasSlideMode,
        slides_json: s.slides,
        lines_json: s.lines,
        runtime_mode: s.runtimeMode,
        provider: s.provider,
        model: s.model,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,client_script_id" }
    )
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to save script" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    savedScriptId: data.id,
    lineCount: s.lines.length,
  });
}
