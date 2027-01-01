"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  FileImage,
  FileText,
  Languages,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DocumentUploadPanel } from "@/components/documents/document-upload-panel";
import { DocumentViewerModal } from "@/components/documents/document-viewer-modal";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { ConfirmDeleteModal } from "@/components/subjects/subject-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  EmptyState,
  ErrorBanner,
  SuccessBanner,
} from "@/components/ui/state-banner";
import { SUPPORTED_DOCUMENT_TYPES } from "@/services/documents/types";
import { deleteDocumentFromServer } from "@/services/documents/upload-client";
import type { DocumentItem, DocumentProcessingStatus } from "@/types";

const STATUS_BADGE_MAP: Record<
  DocumentProcessingStatus,
  { label: string; variant: "outline" | "warning" | "success" }
> = {
  uploaded: { label: "Uploaded", variant: "outline" },
  processing: { label: "Processing", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  failed: { label: "Failed", variant: "warning" },
};

export function DocumentsView() {
  const {
    authMode,
    documents,
    subjects,
    courses,
    topics,
    lessons,
    addDocument,
    removeDocument,
  } = useDemoStore();

  const [search, setSearch] = useState("");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState("all");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocumentItem | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const filteredDocuments = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesSubject =
        selectedSubjectFilter === "all" ||
        doc.subjectId === selectedSubjectFilter;
      const matchesType =
        selectedTypeFilter === "all" || doc.fileType === selectedTypeFilter;
      const matchesStatus =
        selectedStatusFilter === "all" ||
        doc.processingStatus === selectedStatusFilter;
      const matchesSearch =
        !keyword ||
        doc.title.toLowerCase().includes(keyword) ||
        doc.fileName.toLowerCase().includes(keyword) ||
        doc.subjectName.toLowerCase().includes(keyword) ||
        (doc.lessonTitle?.toLowerCase().includes(keyword) ?? false);
      return matchesSubject && matchesType && matchesStatus && matchesSearch;
    });
  }, [
    documents,
    search,
    selectedSubjectFilter,
    selectedTypeFilter,
    selectedStatusFilter,
  ]);

  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    setErrorMessage(null);
    const res = await deleteDocumentFromServer(
      deletingDoc.id,
      deletingDoc.storagePath
    );
    if (!res.ok) {
      setErrorMessage(res.error ?? "Không thể xóa tài liệu khỏi máy chủ.");
      setDeletingDoc(null);
      return;
    }

    if (deletingDoc.previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(deletingDoc.previewUrl);
    }
    removeDocument(deletingDoc.id);
    setSuccessMessage(`Đã xóa tài liệu "${deletingDoc.fileName}".`);
    setDeletingDoc(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kho tài liệu (Document Library)"
        description="Tải lên PDF, Word, PowerPoint, TXT hoặc ảnh bài giảng; xem trước văn bản trích xuất và tạo bài học tiếng Anh cùng AI."
      />

      {errorMessage ? (
        <ErrorBanner
          title={errorMessage}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setErrorMessage(null)}
            >
              Đóng
            </Button>
          }
        />
      ) : null}

      {successMessage ? (
        <SuccessBanner
          title={successMessage}
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSuccessMessage(null)}
            >
              Đóng
            </Button>
          }
        />
      ) : null}

      {/* Upload Dropzone + Metadata + Progress + Retry */}
      <DocumentUploadPanel
        subjects={subjects}
        courses={courses}
        topics={topics}
        lessons={lessons}
        onUploadCompleted={(doc) => {
          addDocument(doc);
          setSuccessMessage(
            `Đã tải lên và trích xuất xong "${doc.fileName}". Bấm "Xem" để kiểm tra nội dung trích xuất.`
          );
        }}
      />

      {/* Filters: Search + Subject + File Type + Processing Status */}
      <div className="grid gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên tài liệu, môn học, bài học..."
            className="pl-9"
          />
        </div>

        <select
          aria-label="Lọc theo môn học"
          value={selectedSubjectFilter}
          onChange={(e) => setSelectedSubjectFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none md:col-span-3"
        >
          <option value="all">Tất cả môn học</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo loại file"
          value={selectedTypeFilter}
          onChange={(e) => setSelectedTypeFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none md:col-span-2"
        >
          <option value="all">Mọi loại file</option>
          {SUPPORTED_DOCUMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc theo trạng thái xử lý"
          value={selectedStatusFilter}
          onChange={(e) => setSelectedStatusFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none md:col-span-2"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="uploaded">Uploaded</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {/* Document Library List */}
      {documents.length === 0 ? (
        <EmptyState
          title="Chưa có tài liệu nào trong kho"
          description="Hãy tải giáo án hoặc tài liệu để AI tạo bài học tiếng Anh chuyên môn cho bạn."
        />
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          title="Không có tài liệu nào khớp bộ lọc"
          description="Hãy thử đặt lại bộ lọc môn học, loại file hoặc từ khóa tìm kiếm."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setSelectedSubjectFilter("all");
                setSelectedTypeFilter("all");
                setSelectedStatusFilter("all");
              }}
            >
              Đặt lại bộ lọc
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3.5">
          {filteredDocuments.map((doc) => {
            const statusMeta =
              STATUS_BADGE_MAP[doc.processingStatus] ??
              STATUS_BADGE_MAP.completed;
            const isImage =
              doc.fileType === "JPG" ||
              doc.fileType === "PNG" ||
              doc.fileType === "WEBP";

            return (
              <Card
                key={doc.id}
                className="transition-colors hover:border-blue-200"
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        {isImage ? (
                          <FileImage className="h-5 w-5" />
                        ) : (
                          <FileText className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            className="truncate text-left text-base font-semibold text-slate-900 hover:text-blue-700"
                          >
                            {doc.title}
                          </button>
                          <Badge variant="outline">{doc.fileType}</Badge>
                          <Badge variant={statusMeta.variant}>
                            {statusMeta.label}
                          </Badge>
                        </div>

                        <p className="line-clamp-2 text-sm text-slate-600">
                          {doc.summary}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-slate-700">
                            {doc.subjectName}
                          </span>
                          {doc.lessonTitle ? (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[260px]">
                                Bài: {doc.lessonTitle}
                              </span>
                            </>
                          ) : null}
                          <span>•</span>
                          <span>{doc.fileSizeLabel}</span>
                          <span>•</span>
                          <span>{doc.uploadedAt}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 self-start lg:self-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setViewingDoc(doc)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem
                      </Button>

                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={`/bilingual-lesson-plans?document=${doc.id}&subject=${doc.subjectId}${
                            doc.lessonId ? `&lesson=${doc.lessonId}` : ""
                          }`}
                        >
                          <Languages className="h-3.5 w-3.5 text-blue-600" />
                          Giáo án song ngữ
                        </Link>
                      </Button>

                      <Button asChild size="sm">
                        <Link
                          href={`/ai-generator?document=${doc.id}&subject=${doc.subjectId}${
                            doc.lessonId ? `&lesson=${doc.lessonId}` : ""
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          ✨ Tạo bài học tiếng Anh bằng AI
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeletingDoc(doc)}
                        aria-label={`Xóa tài liệu ${doc.title}`}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Document Viewer Modal */}
      <DocumentViewerModal
        document={viewingDoc}
        authMode={authMode}
        onClose={() => setViewingDoc(null)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        open={Boolean(deletingDoc)}
        title={`Xóa tài liệu "${deletingDoc?.fileName ?? ""}"?`}
        description="Tài liệu sẽ bị xóa khỏi kho tài liệu (và xóa khỏi Supabase Storage nếu đang dùng tài khoản Supabase)."
        onCancel={() => setDeletingDoc(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
