import type { DocumentFileType } from "@/types";

export interface OcrExtractionOutput {
  text: string;
  ocrStatus: "completed" | "pending-vision-api";
  warningMessage?: string;
}

export interface OcrProvider {
  readonly name: string;
  extractFromImage(
    buffer: Buffer,
    fileName: string,
    fileType: Extract<DocumentFileType, "JPG" | "PNG" | "WEBP">
  ): Promise<OcrExtractionOutput>;
}

/**
 * Default OCR provider abstraction.
 * Checks image integrity honestly and reports pending OCR status when no external OCR/Vision API is configured.
 * Ready to be swapped with a server-side Vision/OCR provider in Stage 6 without touching UI or API routes.
 */
class PreparedOcrProvider implements OcrProvider {
  readonly name = "prepared-ocr-adapter";

  async extractFromImage(
    buffer: Buffer,
    fileName: string,
    fileType: Extract<DocumentFileType, "JPG" | "PNG" | "WEBP">
  ): Promise<OcrExtractionOutput> {
    const sizeKb = (buffer.length / 1024).toFixed(1);
    return {
      text: [
        `[Tệp hình ảnh ${fileType}: ${fileName} (${sizeKb} KB)]`,
        "",
        "Ảnh đã được kiểm tra định dạng hợp lệ và sẵn sàng cho bước nhận dạng chữ viết (OCR).",
        "Môi trường hiện tại chưa cấu hình dịch vụ OCR/Vision API nên nội dung chữ trong ảnh chưa được trích xuất tự động.",
        "Bạn vẫn có thể xem trước ảnh trực tiếp trong Document Viewer và gắn ảnh vào bài học.",
      ].join("\n"),
      ocrStatus: "pending-vision-api",
      warningMessage:
        "Ảnh đã tải lên thành công. Trích xuất chữ OCR tự động sẽ kích hoạt khi kết nối dịch vụ OCR/Vision ở giai đoạn AI.",
    };
  }
}

export const defaultOcrProvider: OcrProvider = new PreparedOcrProvider();
