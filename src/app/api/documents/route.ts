import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  DEMO_SESSION_COOKIE,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { documentProcessingService } from "@/services/documents/processor";
import {
  formatFileSize,
  sanitizeStorageFileName,
  validateDocumentFile,
} from "@/services/documents/validation";
import type { DocumentItem } from "@/types";

const STORAGE_BUCKET = "teacher-documents";

async function verifyDemoAuth(): Promise<boolean> {
  const store = await cookies();
  const val = store.get(DEMO_SESSION_COOKIE)?.value;
  return val === "authenticated" || val === "onboarding";
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    const allowed = await verifyDemoAuth();
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ mode: "demo", documents: [] }, { status: 200 });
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
    .from("documents")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ mode: "supabase", documents: data ?? [] });
}

export async function POST(request: Request) {
  const supabaseEnabled = isSupabaseConfigured();

  let userId = "demo-user";
  let supabase: Awaited<ReturnType<typeof createSupabaseServerClient>> = null;

  if (supabaseEnabled) {
    supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase unavailable" },
        { status: 503 }
      );
    }
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    userId = user.id;
  } else {
    const allowed = await verifyDemoAuth();
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu tải lên không hợp lệ (multipart/form-data)." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Vui lòng chọn một tệp tài liệu để tải lên." },
      { status: 400 }
    );
  }

  const preCheck = validateDocumentFile({
    name: file.name,
    size: file.size,
    type: file.type,
  });
  if (!preCheck.valid || !preCheck.fileType) {
    return NextResponse.json(
      { error: preCheck.error ?? "Tệp không hợp lệ." },
      { status: 400 }
    );
  }

  const subjectId = String(formData.get("subjectId") ?? "sub-informatics");
  const subjectName = String(formData.get("subjectName") ?? "Tin học");
  const courseId = String(formData.get("courseId") ?? "");
  const courseTitle = String(formData.get("courseTitle") ?? "");
  const topicId = String(formData.get("topicId") ?? "");
  const topicTitle = String(formData.get("topicTitle") ?? "");
  const lessonId = String(formData.get("lessonId") ?? "");
  const lessonTitle = String(formData.get("lessonTitle") ?? "");
  const gradeLevel = String(formData.get("gradeLevel") ?? "THPT");
  const autoClassify = String(formData.get("autoClassify") ?? "false") === "true";

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let storagePath = "";
  let supabaseRowId: string | null = null;

  // Step 1: Upload to private Supabase Storage + insert initial `uploaded` row when Supabase is configured
  if (supabaseEnabled && supabase) {
    const safeName = sanitizeStorageFileName(file.name);
    storagePath = `${userId}/${Date.now()}_${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `Lỗi tải tệp lên Supabase Storage: ${uploadError.message}`,
          processingStatus: "failed",
        },
        { status: 500 }
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("documents")
      .insert({
        user_id: userId,
        subject_id: null,
        course_id: null,
        topic_id: null,
        lesson_id: null,
        title: file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
        file_name: file.name,
        file_type: preCheck.fileType,
        file_size: file.size,
        storage_path: storagePath,
        processing_status: "processing",
      })
      .select("id")
      .single();

    if (!insertError && inserted?.id) {
      supabaseRowId = String(inserted.id);
    }
  }

  // Step 2: Run real server-side text extraction (never arbitrarily sending raw files to AI)
  try {
    const extracted = await documentProcessingService.processDocument({
      buffer,
      fileName: file.name,
      mimeType: file.type,
    });

    const finalSubjectId =
      autoClassify && extracted.aiSuggestion.suggestedSubjectId
        ? extracted.aiSuggestion.suggestedSubjectId
        : subjectId;
    const finalSubjectName =
      autoClassify && extracted.aiSuggestion.suggestedSubjectName
        ? extracted.aiSuggestion.suggestedSubjectName
        : subjectName;

    if (supabaseEnabled && supabase && supabaseRowId) {
      await supabase
        .from("documents")
        .update({
          extracted_text: extracted.extractedText,
          summary: extracted.summary,
          page_count: extracted.pageCount,
          processing_status: "completed",
          ai_suggested_classification: extracted.aiSuggestion,
        })
        .eq("id", supabaseRowId)
        .eq("user_id", userId);
    }

    const estimatedSentenceCount = Math.min(
      36,
      Math.max(4, Math.round(extracted.wordCount / 18))
    );

    const documentItem: DocumentItem = {
      id: supabaseRowId ?? `doc-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
      fileName: file.name,
      fileType: extracted.fileType,
      fileSizeBytes: file.size,
      fileSizeLabel: formatFileSize(file.size),
      subjectId: finalSubjectId,
      subjectName: finalSubjectName,
      courseId: courseId || undefined,
      courseTitle: courseTitle || undefined,
      topicId: topicId || undefined,
      topicTitle:
        topicTitle ||
        (autoClassify ? extracted.aiSuggestion.suggestedTopicTitle : undefined),
      lessonId: lessonId || undefined,
      lessonTitle:
        lessonTitle ||
        (autoClassify ? extracted.aiSuggestion.suggestedLessonTitle : undefined),
      gradeLevel,
      storagePath: storagePath || undefined,
      extractedText: extracted.extractedText,
      pageCount: extracted.pageCount,
      uploadedAt: "Vừa xong",
      status: "ready",
      processingStatus: "completed",
      aiSuggestion: extracted.aiSuggestion,
      extractedSentences: estimatedSentenceCount,
      generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
      summary: extracted.summary,
    };

    return NextResponse.json({
      ok: true,
      mode: supabaseEnabled ? "supabase" : "demo",
      document: documentItem,
      warningMessage: extracted.warningMessage,
      ocrStatus: extracted.ocrStatus,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Lỗi không xác định khi trích xuất nội dung tài liệu.";

    if (supabaseEnabled && supabase && supabaseRowId) {
      await supabase
        .from("documents")
        .update({
          processing_status: "failed",
          error_message: message,
        })
        .eq("id", supabaseRowId)
        .eq("user_id", userId);
    }

    return NextResponse.json(
      {
        ok: false,
        processingStatus: "failed",
        error: message,
      },
      { status: 422 }
    );
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const storagePath = searchParams.get("storagePath");

  if (!id) {
    return NextResponse.json({ error: "Missing document id" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    const allowed = await verifyDemoAuth();
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, mode: "demo" });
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

  // Verify ownership before removing storage object + database record
  const { data: docRow } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  const pathToDelete = docRow?.storage_path || storagePath;
  if (pathToDelete && pathToDelete.startsWith(`${user.id}/`)) {
    await supabase.storage.from(STORAGE_BUCKET).remove([pathToDelete]);
  }

  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, mode: "supabase" });
}
