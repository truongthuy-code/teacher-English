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

  const contentType = request.headers.get("content-type") ?? "";
  let fileName = "";
  let fileSize = 0;
  let mimeType = "application/octet-stream";
  let subjectId = "sub-informatics";
  let subjectName = "Tin học";
  let courseId = "";
  let courseTitle = "";
  let topicId = "";
  let topicTitle = "";
  let lessonId = "";
  let lessonTitle = "";
  let gradeLevel = "THPT";
  let autoClassify = false;
  let buffer: Buffer;
  let storagePath = "";
  let alreadyInStorage = false;

  if (contentType.includes("application/json")) {
    if (!supabaseEnabled || !supabase) {
      return NextResponse.json(
        { error: "Chế độ tải trực tiếp qua Storage chỉ khả dụng khi đã cấu hình Supabase." },
        { status: 400 }
      );
    }

    let jsonBody: Record<string, unknown>;
    try {
      jsonBody = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Payload JSON không hợp lệ." },
        { status: 400 }
      );
    }

    const requestedPath = String(jsonBody.storagePath ?? "").trim();
    if (
      !requestedPath ||
      requestedPath.includes("..") ||
      !requestedPath.startsWith(`${userId}/`)
    ) {
      return NextResponse.json(
        { error: "Đường dẫn lưu trữ tài liệu không hợp lệ hoặc không thuộc quyền sở hữu của bạn." },
        { status: 403 }
      );
    }

    fileName = String(jsonBody.fileName ?? "").trim();
    mimeType = String(jsonBody.mimeType ?? "application/octet-stream").trim();
    subjectId = String(jsonBody.subjectId ?? "sub-informatics");
    subjectName = String(jsonBody.subjectName ?? "Tin học");
    courseId = String(jsonBody.courseId ?? "");
    courseTitle = String(jsonBody.courseTitle ?? "");
    topicId = String(jsonBody.topicId ?? "");
    topicTitle = String(jsonBody.topicTitle ?? "");
    lessonId = String(jsonBody.lessonId ?? "");
    lessonTitle = String(jsonBody.lessonTitle ?? "");
    gradeLevel = String(jsonBody.gradeLevel ?? "THPT");
    autoClassify = Boolean(jsonBody.autoClassify);

    const { data: downloadedBlob, error: downloadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(requestedPath);

    if (downloadError || !downloadedBlob) {
      return NextResponse.json(
        {
          error: `Không thể đọc tệp từ Supabase Storage: ${downloadError?.message ?? "Tệp không tồn tại"}`,
          processingStatus: "failed",
        },
        { status: 404 }
      );
    }

    buffer = Buffer.from(await downloadedBlob.arrayBuffer());
    fileSize = buffer.length;
    storagePath = requestedPath;
    alreadyInStorage = true;
  } else {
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

    fileName = file.name;
    fileSize = file.size;
    mimeType = file.type || "application/octet-stream";
    subjectId = String(formData.get("subjectId") ?? "sub-informatics");
    subjectName = String(formData.get("subjectName") ?? "Tin học");
    courseId = String(formData.get("courseId") ?? "");
    courseTitle = String(formData.get("courseTitle") ?? "");
    topicId = String(formData.get("topicId") ?? "");
    topicTitle = String(formData.get("topicTitle") ?? "");
    lessonId = String(formData.get("lessonId") ?? "");
    lessonTitle = String(formData.get("lessonTitle") ?? "");
    gradeLevel = String(formData.get("gradeLevel") ?? "THPT");
    autoClassify = String(formData.get("autoClassify") ?? "false") === "true";

    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  }

  const preCheck = validateDocumentFile({
    name: fileName,
    size: fileSize,
    type: mimeType,
  });
  if (!preCheck.valid || !preCheck.fileType) {
    if (alreadyInStorage && supabase && storagePath) {
      await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    }
    return NextResponse.json(
      { error: preCheck.error ?? "Tệp không hợp lệ." },
      { status: 400 }
    );
  }

  let supabaseRowId: string | null = null;

  // Step 1: Upload to private Supabase Storage (if not already uploaded directly) + insert initial `processing` row
  if (supabaseEnabled && supabase) {
    if (!alreadyInStorage) {
      const safeName = sanitizeStorageFileName(fileName);
      storagePath = `${userId}/${Date.now()}_${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, buffer, {
          contentType: mimeType || "application/octet-stream",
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
    }

    const { data: inserted, error: insertError } = await supabase
      .from("documents")
      .insert({
        user_id: userId,
        subject_id: null,
        course_id: null,
        topic_id: null,
        lesson_id: null,
        title: fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
        file_name: fileName,
        file_type: preCheck.fileType,
        file_size: fileSize,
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
      fileName,
      mimeType,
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
      title: fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
      fileName,
      fileType: extracted.fileType,
      fileSizeBytes: fileSize,
      fileSizeLabel: formatFileSize(fileSize),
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
