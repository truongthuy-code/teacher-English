import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { saveBilingualPlanSchema } from "@/lib/ai/bilingual-lesson/schemas";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BilingualLessonPlanRecord } from "@/types";

async function isDemoAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding";
}

function mapDbRowToRecord(row: Record<string, unknown>): BilingualLessonPlanRecord {
  return {
    id: String(row.client_plan_id ?? row.id ?? ""),
    titleVi: String(row.title_vi ?? ""),
    titleEn: String(row.title_en ?? ""),
    subjectId: String(row.subject_id ?? ""),
    subjectName: String(row.subject_name ?? ""),
    gradeLevel: String(row.grade_level ?? "THPT"),
    lessonId: row.lesson_id ? String(row.lesson_id) : undefined,
    lessonTitle: row.lesson_title ? String(row.lesson_title) : undefined,
    documentId: row.document_id ? String(row.document_id) : undefined,
    sourceFileName: String(row.source_file_name ?? ""),
    sourceFileType:
      (String(row.source_file_type ?? "DOCX") as BilingualLessonPlanRecord["sourceFileType"]),
    layoutMode:
      row.layout_mode === "interleaved" ? "interleaved" : "two_column",
    englishLevel:
      row.english_level === "basic" || row.english_level === "academic"
        ? row.english_level
        : "natural",
    includeGlossary: Boolean(row.include_glossary ?? true),
    includeClassroomCues: Boolean(row.include_classroom_cues ?? true),
    blocks: Array.isArray(row.blocks_json)
      ? (row.blocks_json as BilingualLessonPlanRecord["blocks"])
      : [],
    glossary: Array.isArray(row.glossary_json)
      ? (row.glossary_json as BilingualLessonPlanRecord["glossary"])
      : [],
    runtimeMode: row.runtime_mode === "ai" ? "ai" : "demo",
    provider: String(row.provider ?? "demo"),
    model: String(row.model ?? "demo-bilingual-converter"),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, mode: "demo", plans: [] });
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
    .from("bilingual_lesson_plans")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(40);

  if (error) {
    if (error.code === "42P01" || /does not exist|schema cache/i.test(error.message)) {
      return NextResponse.json({
        ok: true,
        mode: "supabase",
        migrationPending: true,
        plans: [],
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const plans = (data ?? []).map((row) =>
    mapDbRowToRecord(row as Record<string, unknown>)
  );

  return NextResponse.json({ ok: true, mode: "supabase", plans });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = saveBilingualPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu giáo án song ngữ không hợp lệ.",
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
      savedPlanId: parsed.data.id,
      blockCount: parsed.data.blocks.length,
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

  const p = parsed.data;
  const { data, error } = await supabase
    .from("bilingual_lesson_plans")
    .upsert(
      {
        user_id: user.id,
        client_plan_id: p.id,
        title_vi: p.titleVi,
        title_en: p.titleEn,
        subject_id: p.subjectId,
        subject_name: p.subjectName,
        grade_level: p.gradeLevel,
        lesson_id: p.lessonId ?? null,
        lesson_title: p.lessonTitle ?? null,
        document_id: p.documentId ?? null,
        source_file_name: p.sourceFileName,
        source_file_type: p.sourceFileType,
        layout_mode: p.layoutMode,
        english_level: p.englishLevel,
        include_glossary: p.includeGlossary,
        include_classroom_cues: p.includeClassroomCues,
        blocks_json: p.blocks,
        glossary_json: p.glossary,
        runtime_mode: p.runtimeMode,
        provider: p.provider,
        model: p.model,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,client_plan_id" }
    )
    .select("id")
    .single();

  if (error || !data) {
    if (
      error &&
      (error.code === "42P01" || /does not exist|schema cache/i.test(error.message))
    ) {
      return NextResponse.json({
        ok: true,
        mode: "local-fallback",
        migrationPending: true,
        savedPlanId: p.id,
        blockCount: p.blocks.length,
        warning:
          "Đã lưu trên trình duyệt. Hãy chạy migration 202612050010_create_bilingual_lesson_plans.sql trên Supabase để đồng bộ đám mây.",
      });
    }
    return NextResponse.json(
      { error: error?.message ?? "Không thể lưu giáo án song ngữ." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    savedPlanId: data.id,
    blockCount: p.blocks.length,
  });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientPlanId = searchParams.get("id")?.trim();
  if (!clientPlanId) {
    return NextResponse.json(
      { error: "Thiếu mã giáo án song ngữ cần xóa." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, mode: "demo", deletedId: clientPlanId });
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

  const { error } = await supabase
    .from("bilingual_lesson_plans")
    .delete()
    .eq("user_id", user.id)
    .eq("client_plan_id", clientPlanId);

  if (error && error.code !== "42P01") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    deletedId: clientPlanId,
  });
}
