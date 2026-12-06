"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { DocumentUploadMetadata } from "@/services/documents/types";
import { sanitizeStorageFileName } from "@/services/documents/validation";
import type { DocumentItem } from "@/types";

const STORAGE_BUCKET = "teacher-documents";
// Vercel Serverless Functions enforce a 4.5 MB request body cap.
// Files above 3.5 MB in Supabase mode upload directly to Supabase Storage first,
// then trigger server-side extraction via a small JSON call to `/api/documents`.
const DIRECT_STORAGE_THRESHOLD_BYTES = 3.5 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 60_000;

export interface UploadProgressCallbacks {
  onUploadProgress?: (percent: number) => void;
  onStatusChange?: (status: "uploaded" | "processing" | "completed" | "failed") => void;
}

export interface UploadDocumentResponse {
  ok: boolean;
  mode?: "supabase" | "demo";
  document?: DocumentItem;
  warningMessage?: string;
  error?: string;
}

async function uploadViaDirectSupabaseStorage(
  file: File,
  metadata: DocumentUploadMetadata,
  callbacks: UploadProgressCallbacks
): Promise<UploadDocumentResponse> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Không thể khởi tạo kết nối Supabase để tải tệp dung lượng lớn.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    callbacks.onStatusChange?.("failed");
    return {
      ok: false,
      error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại trước khi tải tài liệu.",
    };
  }

  const safeName = sanitizeStorageFileName(file.name);
  const storagePath = `${user.id}/${Date.now()}_${safeName}`;

  callbacks.onUploadProgress?.(25);
  callbacks.onStatusChange?.("uploaded");

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    callbacks.onStatusChange?.("failed");
    return {
      ok: false,
      error: `Lỗi tải tệp lên Supabase Storage: ${uploadError.message}`,
    };
  }

  callbacks.onUploadProgress?.(75);
  callbacks.onStatusChange?.("processing");

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        mode: "storage-direct",
        storagePath,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        subjectId: metadata.subjectId,
        subjectName: metadata.subjectName,
        courseId: metadata.courseId,
        courseTitle: metadata.courseTitle,
        topicId: metadata.topicId,
        topicTitle: metadata.topicTitle,
        lessonId: metadata.lessonId,
        lessonTitle: metadata.lessonTitle,
        gradeLevel: metadata.gradeLevel,
        autoClassify: Boolean(metadata.autoClassify),
      }),
    });

    const text = await res.text();
    let json: UploadDocumentResponse | null = null;
    try {
      json = JSON.parse(text) as UploadDocumentResponse;
    } catch {
      json = null;
    }

    if (res.ok && json?.ok && json.document) {
      callbacks.onUploadProgress?.(100);
      callbacks.onStatusChange?.("completed");
      return json;
    }

    callbacks.onStatusChange?.("failed");
    return {
      ok: false,
      error:
        json?.error ??
        `Không thể trích xuất nội dung tài liệu (HTTP ${res.status}). Vui lòng thử lại.`,
    };
  } catch (err) {
    callbacks.onStatusChange?.("failed");
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      error: isAbort
        ? "Quá thời gian xử lý tệp (60 giây). Hãy thử tệp nhỏ hơn hoặc tách bớt slide/ảnh nặng."
        : "Mất kết nối mạng khi xử lý tài liệu. Vui lòng thử lại.",
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Uploads a document to `/api/documents` with real XHR upload progress events.
 * For files > 3.5 MB in Supabase mode, uploads directly to private Supabase Storage
 * first to bypass Vercel's 4.5 MB serverless body limit (supports up to 15 MB).
 */
export function uploadDocumentFile(
  file: File,
  metadata: DocumentUploadMetadata,
  callbacks: UploadProgressCallbacks = {}
): Promise<UploadDocumentResponse> {
  if (isSupabaseConfigured() && file.size > DIRECT_STORAGE_THRESHOLD_BYTES) {
    return uploadViaDirectSupabaseStorage(file, metadata, callbacks);
  }

  return new Promise((resolve) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("subjectId", metadata.subjectId);
    formData.append("subjectName", metadata.subjectName);
    if (metadata.courseId) formData.append("courseId", metadata.courseId);
    if (metadata.courseTitle) formData.append("courseTitle", metadata.courseTitle);
    if (metadata.topicId) formData.append("topicId", metadata.topicId);
    if (metadata.topicTitle) formData.append("topicTitle", metadata.topicTitle);
    if (metadata.lessonId) formData.append("lessonId", metadata.lessonId);
    if (metadata.lessonTitle) formData.append("lessonTitle", metadata.lessonTitle);
    if (metadata.gradeLevel) formData.append("gradeLevel", metadata.gradeLevel);
    formData.append("autoClassify", String(Boolean(metadata.autoClassify)));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");
    xhr.timeout = UPLOAD_TIMEOUT_MS;

    let settled = false;
    let processingTimer: number | null = null;

    const cleanupTimer = () => {
      if (processingTimer !== null) {
        window.clearTimeout(processingTimer);
        processingTimer = null;
      }
    };

    const finish = (
      status: "completed" | "failed",
      payload: UploadDocumentResponse
    ) => {
      if (settled) return;
      settled = true;
      cleanupTimer();
      if (status === "completed") {
        callbacks.onUploadProgress?.(100);
      }
      callbacks.onStatusChange?.(status);
      resolve(payload);
    };

    xhr.upload.onprogress = (event) => {
      if (settled) return;
      if (event.lengthComputable) {
        const pct = Math.min(85, Math.round((event.loaded / event.total) * 85));
        callbacks.onUploadProgress?.(pct);
      }
    };

    xhr.upload.onload = () => {
      if (settled) return;
      callbacks.onUploadProgress?.(90);
      callbacks.onStatusChange?.("uploaded");
      processingTimer = window.setTimeout(() => {
        if (!settled) {
          callbacks.onStatusChange?.("processing");
        }
      }, 120);
    };

    xhr.onload = () => {
      cleanupTimer();
      if (xhr.status === 413) {
        finish("failed", {
          ok: false,
          error:
            "Tệp vượt quá giới hạn request trực tiếp của máy chủ (4.5 MB). Vui lòng tải lại trang để dùng cơ chế tải thẳng lên Storage hoặc nén tệp dưới 4 MB.",
        });
        return;
      }

      try {
        const json = JSON.parse(xhr.responseText) as UploadDocumentResponse;
        if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.document) {
          finish("completed", json);
          return;
        }
        finish("failed", {
          ok: false,
          error: json.error ?? `Tải lên thất bại (HTTP ${xhr.status}).`,
        });
      } catch {
        finish("failed", {
          ok: false,
          error: `Máy chủ trả về phản hồi không hợp lệ (HTTP ${xhr.status}). Vui lòng thử lại.`,
        });
      }
    };

    xhr.onerror = () => {
      finish("failed", {
        ok: false,
        error: "Mất kết nối mạng trong quá trình tải lên. Vui lòng thử lại.",
      });
    };

    xhr.ontimeout = () => {
      finish("failed", {
        ok: false,
        error: "Quá thời gian xử lý tài liệu (60 giây). Vui lòng thử lại hoặc tách nhỏ tệp.",
      });
    };

    xhr.onabort = () => {
      finish("failed", {
        ok: false,
        error: "Quá trình tải lên đã bị hủy.",
      });
    };

    xhr.send(formData);
  });
}

export async function deleteDocumentFromServer(
  id: string,
  storagePath?: string
): Promise<{ ok: boolean; error?: string }> {
  const params = new URLSearchParams({ id });
  if (storagePath) params.set("storagePath", storagePath);
  const res = await fetch(`/api/documents?${params.toString()}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: data.error ?? "Không thể xóa tài liệu." };
  }
  return { ok: true };
}

export async function getSignedDocumentPreviewUrl(
  id: string
): Promise<string | null> {
  const res = await fetch(`/api/documents/preview?id=${encodeURIComponent(id)}`);
  if (!res.ok) return null;
  const json = (await res.json()) as { signedUrl?: string | null };
  return json.signedUrl ?? null;
}
