import {
  MAX_DOCUMENT_SIZE_BYTES,
  MAX_DOCUMENT_SIZE_LABEL,
  type DocumentValidationResult,
} from "@/services/documents/types";
import type { DocumentFileType } from "@/types";

const EXTENSION_MAP: Record<string, DocumentFileType> = {
  ".pdf": "PDF",
  ".docx": "DOCX",
  ".pptx": "PPTX",
  ".txt": "TXT",
  ".jpg": "JPG",
  ".jpeg": "JPG",
  ".png": "PNG",
  ".webp": "WEBP",
};

const MIME_MAP: Record<string, DocumentFileType> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "DOCX",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "PPTX",
  "text/plain": "TXT",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WEBP",
};

export function detectDocumentFileType(
  fileName: string,
  mimeType?: string
): DocumentFileType | null {
  const lower = fileName.toLowerCase().trim();
  for (const [ext, type] of Object.entries(EXTENSION_MAP)) {
    if (lower.endsWith(ext)) return type;
  }
  if (mimeType && MIME_MAP[mimeType.toLowerCase()]) {
    return MIME_MAP[mimeType.toLowerCase()];
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateDocumentFile(input: {
  name: string;
  size: number;
  type?: string;
}): DocumentValidationResult {
  if (!input.name || input.name.trim().length === 0) {
    return { valid: false, error: "Tên tệp không hợp lệ." };
  }

  if (input.size <= 0) {
    return {
      valid: false,
      error: "Tệp rỗng (0 bytes). Vui lòng kiểm tra lại tệp trước khi tải lên.",
    };
  }

  if (input.size > MAX_DOCUMENT_SIZE_BYTES) {
    return {
      valid: false,
      error: `Dung lượng tệp (${formatFileSize(input.size)}) vượt quá giới hạn tối đa ${MAX_DOCUMENT_SIZE_LABEL}.`,
    };
  }

  const fileType = detectDocumentFileType(input.name, input.type);
  if (!fileType) {
    return {
      valid: false,
      error:
        "Định dạng chưa được hỗ trợ. Chỉ chấp nhận: PDF, DOCX, PPTX, TXT, JPG, PNG và WEBP.",
    };
  }

  return { valid: true, fileType };
}

/**
 * Verifies file header magic bytes on the server to prevent spoofed file extensions.
 */
export function verifyFileMagicBytes(
  buffer: Buffer,
  fileType: DocumentFileType
): { ok: boolean; error?: string } {
  if (buffer.length < 4 && fileType !== "TXT") {
    return { ok: false, error: "Tệp bị hỏng hoặc không đủ dữ liệu hợp lệ." };
  }

  switch (fileType) {
    case "PDF": {
      const header = buffer.subarray(0, 5).toString("ascii");
      if (!header.startsWith("%PDF-")) {
        return {
          ok: false,
          error: "Tệp không đúng định dạng PDF hợp lệ (sai chữ ký tệp).",
        };
      }
      return { ok: true };
    }
    case "DOCX":
    case "PPTX": {
      // OOXML files are ZIP archives starting with PK\x03\x04
      if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
        return {
          ok: false,
          error: `Tệp ${fileType} không đúng chuẩn Office Open XML (.docx/.pptx).`,
        };
      }
      return { ok: true };
    }
    case "PNG": {
      if (
        buffer[0] !== 0x89 ||
        buffer[1] !== 0x50 ||
        buffer[2] !== 0x4e ||
        buffer[3] !== 0x47
      ) {
        return { ok: false, error: "Tệp ảnh PNG không hợp lệ." };
      }
      return { ok: true };
    }
    case "JPG": {
      if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
        return { ok: false, error: "Tệp ảnh JPG không hợp lệ." };
      }
      return { ok: true };
    }
    case "WEBP": {
      const riff = buffer.subarray(0, 4).toString("ascii");
      const webp = buffer.subarray(8, 12).toString("ascii");
      if (riff !== "RIFF" || webp !== "WEBP") {
        return { ok: false, error: "Tệp ảnh WEBP không hợp lệ." };
      }
      return { ok: true };
    }
    case "TXT":
      return { ok: true };
  }
}

export function sanitizeStorageFileName(fileName: string): string {
  const cleaned = fileName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\.{2,}/g, "_")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 120);
  return cleaned || "document";
}
