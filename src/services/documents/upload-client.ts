"use client";

import type { DocumentUploadMetadata } from "@/services/documents/types";
import type { DocumentItem } from "@/types";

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

/**
 * Uploads a document to `/api/documents` with real XHR upload progress events.
 */
export function uploadDocumentFile(
  file: File,
  metadata: DocumentUploadMetadata,
  callbacks: UploadProgressCallbacks = {}
): Promise<UploadDocumentResponse> {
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

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(85, Math.round((event.loaded / event.total) * 85));
        callbacks.onUploadProgress?.(pct);
      }
    };

    xhr.upload.onload = () => {
      callbacks.onUploadProgress?.(90);
      callbacks.onStatusChange?.("uploaded");
      window.setTimeout(() => {
        callbacks.onStatusChange?.("processing");
      }, 120);
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as UploadDocumentResponse;
        if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.document) {
          callbacks.onUploadProgress?.(100);
          callbacks.onStatusChange?.("completed");
          resolve(json);
          return;
        }
        callbacks.onStatusChange?.("failed");
        resolve({
          ok: false,
          error: json.error ?? `Tải lên thất bại (HTTP ${xhr.status}).`,
        });
      } catch {
        callbacks.onStatusChange?.("failed");
        resolve({
          ok: false,
          error: "Phản hồi máy chủ không hợp lệ khi xử lý tài liệu.",
        });
      }
    };

    xhr.onerror = () => {
      callbacks.onStatusChange?.("failed");
      resolve({
        ok: false,
        error: "Mất kết nối mạng trong quá trình tải lên. Vui lòng thử lại.",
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
