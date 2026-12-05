import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTeachingScriptDocxBuffer } from "@/lib/ai/teaching-script/docx-exporter";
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
import type { TeachingScriptRecord } from "@/types";

const exportRequestSchema = z.object({
  format: z.enum(["docx"]).default("docx"),
  script: z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    subjectId: z.string().default(""),
    subjectName: z.string().default(""),
    lessonId: z.string().default(""),
    lessonTitle: z.string().default(""),
    teacherEnglishLevel: z.enum(["beginner", "A1", "A2", "B1", "B2", "C1"]).default("beginner"),
    scriptLevel: teachingScriptLevelSchema,
    hasSlideMode: z.boolean().default(false),
    slides: z.array(teachingSlideBlockSchema).default([]),
    lines: z.array(teachingScriptLineSchema).min(1),
    runtimeMode: z.enum(["ai", "demo"]).default("demo"),
    provider: z.string().default("demo"),
    model: z.string().default("demo"),
    createdAt: z.string().default(""),
    updatedAt: z.string().default(""),
  }),
});

async function isAuthorized(): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const val = store.get(DEMO_SESSION_COOKIE)?.value;
    return val === "authenticated" || val === "onboarding";
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return Boolean(user);
}

function safeFileSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "teaching-script"
  );
}

export async function POST(request: Request) {
  if (!(await isAuthorized())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = exportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Kịch bản xuất tệp không hợp lệ." },
      { status: 400 }
    );
  }

  const scriptRecord: TeachingScriptRecord = parsed.data.script;
  const docxBuffer = await buildTeachingScriptDocxBuffer(scriptRecord);
  const fileName = `${safeFileSlug(scriptRecord.lessonTitle || scriptRecord.title)}.docx`;

  return new NextResponse(new Uint8Array(docxBuffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
