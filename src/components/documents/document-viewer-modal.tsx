"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  FileImage,
  FileText,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getSignedDocumentPreviewUrl } from "@/services/documents/upload-client";
import { cn } from "@/lib/utils";
import type { DocumentItem, DocumentProcessingStatus } from "@/types";

interface DocumentViewerModalProps {
  document: DocumentItem | null;
  authMode: "supabase" | "demo";
  onClose: () => void;
}

const PROCESSING_STATUS_BADGE: Record<
  DocumentProcessingStatus,
  { label: string; variant: "outline" | "default" | "warning" | "success" }
> = {
  uploaded: { label: "Uploaded", variant: "outline" },
  processing: { label: "Processing", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  failed: { label: "Failed", variant: "warning" },
};

export function DocumentViewerModal({
  document,
  authMode,
  onClose,
}: DocumentViewerModalProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "extracted">(
    "extracted"
  );
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isPdf = document?.fileType === "PDF";
  const isImage =
    document?.fileType === "JPG" ||
    document?.fileType === "PNG" ||
    document?.fileType === "WEBP";

  const resolvedPreviewUrl = document?.previewUrl || signedUrl;

  useEffect(() => {
    if (!document) return;
    setCopied(false);
    setSignedUrl(null);

    if (document.previewUrl && (isPdf || isImage)) {
      setActiveTab("preview");
    } else {
      setActiveTab("extracted");
    }

    if (authMode === "supabase" && !document.previewUrl && document.storagePath) {
      void getSignedDocumentPreviewUrl(document.id).then((url) => {
        if (url) {
          setSignedUrl(url);
          if (isPdf || isImage) setActiveTab("preview");
        }
      });
    }
  }, [document, authMode, isPdf, isImage]);

  if (!document) return null;

  const statusMeta =
    PROCESSING_STATUS_BADGE[document.processingStatus] ??
    PROCESSING_STATUS_BADGE.completed;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(document.extractedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const wordCount = document.extractedText
    ? document.extractedText.split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{document.fileType}</Badge>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <span className="text-xs text-slate-500">
                {document.fileSizeLabel}
              </span>
              {document.pageCount ? (
                <span className="text-xs text-slate-500">
                  • {document.pageCount}{" "}
                  {document.fileType === "PPTX" ? "slide" : "trang"}
                </span>
              ) : null}
            </div>
            <h2
              id="doc-viewer-title"
              className="truncate text-lg font-bold text-slate-900"
            >
              {document.title}
            </h2>
            <p className="truncate text-xs text-slate-500">
              {document.fileName} • {document.subjectName}
              {document.lessonTitle ? ` • ${document.lessonTitle}` : ""}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Đóng trình xem tài liệu"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Mode switch tabs when PDF or Image */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 sm:px-6">
          <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5">
            {isPdf || isImage ? (
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  activeTab === "preview"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {isPdf ? "Xem trước PDF" : "Xem trước hình ảnh"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setActiveTab("extracted")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === "extracted"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              Nội dung trích xuất ({wordCount} từ)
            </button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopyText}
            disabled={!document.extractedText}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Sao chép văn bản
              </>
            )}
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {document.aiSuggestion ? (
            <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 text-xs text-blue-950">
              <p className="font-semibold text-blue-800">
                Phân tích & gợi ý phân loại:
              </p>
              <p className="mt-1 text-slate-700">
                {document.aiSuggestion.confidenceNote}
                {document.aiSuggestion.suggestedSubjectName
                  ? ` Gợi ý môn: ${document.aiSuggestion.suggestedSubjectName}.`
                  : ""}
              </p>
              {document.aiSuggestion.detectedKeywords.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {document.aiSuggestion.detectedKeywords.map((kw) => (
                    <Badge key={kw} variant="default">
                      #{kw}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {activeTab === "preview" && isPdf ? (
            resolvedPreviewUrl ? (
              <iframe
                src={resolvedPreviewUrl}
                title={`Xem trước PDF ${document.fileName}`}
                className="h-[58vh] w-full rounded-xl border border-slate-200 bg-slate-100"
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
                <FileText className="h-8 w-8 text-blue-600" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Bản xem trước PDF gốc chỉ khả dụng với tệp bạn vừa tải lên hoặc lưu trên Supabase Storage
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Bạn vẫn có thể xem toàn bộ nội dung văn bản đã trích xuất ở tab “Nội dung trích xuất”.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setActiveTab("extracted")}
                >
                  Chuyển sang văn bản trích xuất
                </Button>
              </div>
            )
          ) : null}

          {activeTab === "preview" && isImage ? (
            resolvedPreviewUrl ? (
              <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedPreviewUrl}
                  alt={document.title}
                  className="max-h-[58vh] rounded-lg object-contain shadow-sm"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
                <FileImage className="h-8 w-8 text-blue-600" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  Chưa có đường dẫn xem trước ảnh gốc
                </p>
              </div>
            )
          ) : null}

          {activeTab === "extracted" ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
              {document.extractedText ? (
                <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-800">
                  {document.extractedText}
                </pre>
              ) : (
                <p className="text-sm text-slate-500">
                  Chưa có văn bản trích xuất cho tài liệu này.
                </p>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-white px-5 py-3.5 sm:px-6">
          <p className="text-xs text-slate-500">
            Tải lên: {document.uploadedAt}
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Đóng
            </Button>
            <Button asChild>
              <Link
                href={
                  document.lessonId
                    ? `/learning?lesson=${document.lessonId}`
                    : `/learning?subject=${document.subjectId}`
                }
              >
                <Sparkles className="h-4 w-4" />
                Tạo / Mở bài học AI
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
