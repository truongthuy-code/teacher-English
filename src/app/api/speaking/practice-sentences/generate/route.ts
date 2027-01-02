import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logAiUsageEvent } from "@/lib/admin/ai-usage-logger";
import {
  generatePracticeSentencesFromMaterial,
  normalizePracticeSentenceHash,
  practiceSentencesGenerateRequestSchema,
} from "@/lib/ai/speaking/practice-sentences-generator";
import { checkSpeakingRateLimit } from "@/lib/ai/speaking/rate-limit";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mapPracticeSentenceRow } from "@/lib/ai/speaking/practice-sentences-mapper";
import type { SpeakingPrompt } from "@/types";

async function resolveAuthenticatedUser(): Promise<{
  userKey: string;
  userId: string | null;
} | null> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const val = store.get(DEMO_SESSION_COOKIE)?.value;
    if (val === "authenticated" || val === "onboarding") {
      return { userKey: `demo:${val}`, userId: null };
    }
    return null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { userKey: `user:${user.id}`, userId: user.id };
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Server-side usage limit (10 shared practice-sentence generations / 10 minutes per teacher)
  const limitStatus = checkSpeakingRateLimit(
    `practice-gen:${auth.userKey}`,
    10,
    10 * 60 * 1000
  );
  if (!limitStatus.allowed) {
    return NextResponse.json(
      {
        error: `Bạn đã đạt giới hạn ${limitStatus.limit} lần tạo bộ câu mẫu trong 10 phút. Vui lòng thử lại sau ${limitStatus.retryAfterSeconds} giây.`,
        retryAfterSeconds: limitStatus.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limitStatus.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = practiceSentencesGenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Dữ liệu tài liệu tạo câu mẫu không hợp lệ.",
        details: parsed.error.issues.slice(0, 4).map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const startedAt = Date.now();
  const reqData = parsed.data;

  try {
    const generated = await generatePracticeSentencesFromMaterial(reqData);

    logAiUsageEvent({
      userId: auth.userId,
      feature: "speaking",
      provider: generated.provider,
      model: generated.model,
      runtimeMode: generated.runtimeMode,
      status: "success",
      latencyMs: Date.now() - startedAt,
      inputChars: reqData.sourceText.length,
      outputItemsCount: generated.sentences.length,
    });

    const finalLessonTitle =
      reqData.lessonTitle.trim() || generated.detectedLessonTitle;
    const finalSubjectName =
      reqData.subjectName.trim() || generated.detectedSubject || "Chuyên môn";

    // Demo mode (no Supabase): return generated prompts for client localStorage persistence
    if (!isSupabaseConfigured() || !auth.userId) {
      const now = new Date().toISOString();
      const localPrompts: SpeakingPrompt[] = generated.sentences.map(
        (item, idx) => ({
          id: `practice-${Date.now()}-${idx}`,
          title: item.title,
          subjectId: reqData.subjectId || "general",
          subjectName: finalSubjectName,
          lessonTitle: finalLessonTitle,
          sourceFileName: reqData.sourceFileName || undefined,
          level: item.level,
          scenario: item.scenario,
          teacherCueVietnamese: item.teacherCueVietnamese,
          sampleAnswerEnglish: item.sampleAnswerEnglish,
          phoneticGuide: item.phoneticGuide,
          keyTips: item.keyTips,
          estimatedSeconds: item.estimatedSeconds,
          contributorName: "Giáo viên (Demo)",
          isSystemSeed: false,
          isOwnedByCurrentUser: true,
          runtimeMode: generated.runtimeMode,
          createdAt: now,
        })
      );

      return NextResponse.json({
        ok: true,
        runtimeMode: generated.runtimeMode,
        provider: generated.provider,
        model: generated.model,
        notice: generated.notice,
        savedToSharedBank: false,
        insertedCount: localPrompts.length,
        duplicateSkippedCount: 0,
        prompts: localPrompts,
      });
    }

    // Real Supabase mode: auto-save to shared system bank `public.practice_sentences`
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase unavailable" },
        { status: 503 }
      );
    }

    // Fetch teacher display name ONLY (never email/PII) for attribution
    let contributorName = "Giáo viên";
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", auth.userId)
      .maybeSingle();
    if (profile?.full_name && String(profile.full_name).trim().length > 0) {
      contributorName = String(profile.full_name).trim().slice(0, 60);
    }

    const rowsToInsert = generated.sentences
      .map((item) => {
        const normalizedHash = normalizePracticeSentenceHash(
          item.sampleAnswerEnglish
        );
        if (!normalizedHash) return null;
        return {
          created_by: auth.userId,
          contributor_name: contributorName,
          subject_id: reqData.subjectId || "general",
          subject_name: finalSubjectName,
          lesson_title: finalLessonTitle,
          source_file_name: reqData.sourceFileName || "",
          level: item.level,
          title: item.title,
          scenario: item.scenario,
          teacher_cue_vietnamese: item.teacherCueVietnamese,
          sample_answer_english: item.sampleAnswerEnglish,
          phonetic_guide: item.phoneticGuide,
          key_tips: item.keyTips,
          estimated_seconds: item.estimatedSeconds,
          normalized_hash: normalizedHash,
          is_system_seed: false,
          runtime_mode: generated.runtimeMode,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const hashes = rowsToInsert.map((r) => r.normalized_hash);

    const { data: insertedRows, error: insertError } = await supabase
      .from("practice_sentences")
      .upsert(rowsToInsert, {
        onConflict: "normalized_hash",
        ignoreDuplicates: true,
      })
      .select("*");

    if (insertError) {
      if (
        insertError.code === "42P01" ||
        /does not exist|schema cache/i.test(insertError.message)
      ) {
        const now = new Date().toISOString();
        const fallbackPrompts: SpeakingPrompt[] = rowsToInsert.map((r, idx) => ({
          id: `practice-fallback-${Date.now()}-${idx}`,
          title: r.title,
          subjectId: r.subject_id,
          subjectName: r.subject_name,
          lessonTitle: r.lesson_title,
          sourceFileName: r.source_file_name || undefined,
          level: r.level,
          scenario: r.scenario,
          teacherCueVietnamese: r.teacher_cue_vietnamese,
          sampleAnswerEnglish: r.sample_answer_english,
          phoneticGuide: r.phonetic_guide,
          keyTips: r.key_tips,
          estimatedSeconds: r.estimated_seconds,
          contributorName: r.contributor_name,
          isSystemSeed: false,
          isOwnedByCurrentUser: true,
          runtimeMode: generated.runtimeMode,
          createdAt: now,
        }));
        return NextResponse.json({
          ok: true,
          runtimeMode: generated.runtimeMode,
          provider: generated.provider,
          model: generated.model,
          notice:
            "Đã tạo câu mẫu thành công nhưng bảng practice_sentences chưa được migrate trên Supabase nên tạm lưu cục bộ.",
          savedToSharedBank: false,
          insertedCount: fallbackPrompts.length,
          duplicateSkippedCount: 0,
          prompts: fallbackPrompts,
        });
      }

      return NextResponse.json(
        {
          error: `Đã tạo câu mẫu nhưng lỗi lưu vào Kho câu mẫu chung: ${insertError.message}`,
        },
        { status: 500 }
      );
    }

    const insertedCount = (insertedRows ?? []).length;
    const duplicateSkippedCount = Math.max(0, rowsToInsert.length - insertedCount);

    // Fetch all rows matching generated hashes (including any pre-existing shared duplicates)
    const { data: matchingRows } = await supabase
      .from("practice_sentences")
      .select("*")
      .in("normalized_hash", hashes)
      .order("created_at", { ascending: false });

    const returnedRows =
      matchingRows && matchingRows.length > 0
        ? matchingRows
        : (insertedRows ?? []);

    const prompts = returnedRows.map((row) =>
      mapPracticeSentenceRow(row as Record<string, unknown>, auth.userId)
    );

    return NextResponse.json({
      ok: true,
      runtimeMode: generated.runtimeMode,
      provider: generated.provider,
      model: generated.model,
      notice: generated.notice,
      savedToSharedBank: true,
      insertedCount,
      duplicateSkippedCount,
      prompts,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Không thể phân tích tài liệu để tạo câu mẫu.";
    logAiUsageEvent({
      userId: auth.userId,
      feature: "speaking",
      provider: "ai",
      model: "",
      runtimeMode: "ai",
      status: "failed",
      latencyMs: Date.now() - startedAt,
      inputChars: reqData.sourceText.length,
      errorMessage: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
