import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { buildBilingualLessonPlanDocxBuffer } from "@/lib/ai/bilingual-lesson/docx-exporter";
import { exportBilingualDocxRequestSchema } from "@/lib/ai/bilingual-lesson/schemas";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BilingualLessonPlanRecord } from "@/types";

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
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "giao-an-song-ngu"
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

  const parsed = exportBilingualDocxRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu giáo án song ngữ để xuất Word (.docx) không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const { layoutMode, plan } = parsed.data;
  const planRecord: BilingualLessonPlanRecord = {
    ...plan,
    layoutMode,
  };

  const docxBuffer = await buildBilingualLessonPlanDocxBuffer(
    planRecord,
    layoutMode
  );
  const layoutSuffix = layoutMode === "two_column" ? "2-cot" : "xen-ke";
  const fileName = `${safeFileSlug(plan.titleVi)}-${layoutSuffix}.docx`;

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
