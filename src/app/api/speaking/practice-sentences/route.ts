import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_SPEAKING_PROMPTS } from "@/data/speaking";
import {
  mapPracticeSentenceRow,
  mergeWithStarterSeeds,
} from "@/lib/ai/speaking/practice-sentences-mapper";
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
      prompts: DEMO_SPEAKING_PROMPTS.map((p) => ({
        ...p,
        contributorName: "Hệ thống",
        isSystemSeed: true,
        isOwnedByCurrentUser: false,
        runtimeMode: "seed" as const,
      })),
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase unavailable" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("practice_sentences")
    .select("*")
    .order("is_system_seed", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(250);

  if (error) {
    if (
      error.code === "42P01" ||
      /does not exist|schema cache/i.test(error.message)
    ) {
      return NextResponse.json({
        ok: true,
        mode: "supabase",
        migrationPending: true,
        prompts: mergeWithStarterSeeds([]),
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const mapped = (data ?? []).map((row) =>
    mapPracticeSentenceRow(row as Record<string, unknown>, user.id)
  );
  const prompts = mergeWithStarterSeeds(mapped);

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    prompts,
    communityCount: prompts.filter((p) => !p.isSystemSeed).length,
  });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { error: "Thiếu mã câu mẫu cần xóa." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    if (!(await isDemoAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, mode: "demo", deletedId: id });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase unavailable" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("practice_sentences")
    .delete()
    .eq("id", id)
    .eq("created_by", user.id)
    .eq("is_system_seed", false);

  if (error && error.code !== "42P01") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    deletedId: id,
  });
}
