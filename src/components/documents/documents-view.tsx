"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  EmptyState,
  ErrorBanner,
  SuccessBanner,
} from "@/components/ui/state-banner";
import { LEARNING_LEVELS } from "@/lib/utils";
import type { DocumentFileType, DocumentItem } from "@/types";

function detectFileType(fileName: string): DocumentFileType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "PDF";
  if (lower.endsWith(".docx") || lower.endsWith(".doc")) return "DOCX";
  if (lower.endsWith(".pptx") || lower.endsWith(".ppt")) return "PPTX";
  if (lower.endsWith(".txt")) return "TXT";
  return null;
}

export function DocumentsView() {
  const { documents, subjects, addDocument, removeDocument } = useDemoStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState("all");
  const [uploadSubjectId, setUploadSubjectId] = useState(
    subjects[0]?.id ?? "sub-informatics"
  );
  const [gradeLevel, setGradeLevel] = useState("Lớp 10");
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const filteredDocuments = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesSubject =
        selectedSubjectFilter === "all" || doc.subjectId === selectedSubjectFilter;
      const matchesSearch =
        !keyword ||
        doc.title.toLowerCase().includes(keyword) ||
        doc.fileName.toLowerCase().includes(keyword) ||
        doc.subjectName.toLowerCase().includes(keyword);
      return matchesSubject && matchesSearch;
    });
  }, [documents, search, selectedSubjectFilter]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const fileType = detectFileType(file.name);
    if (!fileType) {
      setErrorMessage(
        "Định dạng chưa được hỗ trợ. Vui lòng chọn tệp PDF, Word (.docx), PowerPoint (.pptx) hoặc .txt."
      );
      event.target.value = "";
      return;
    }

    const subject =
      subjects.find((s) => s.id === uploadSubjectId) ?? subjects[0];
    const sizeMb = Math.max(0.1, file.size / (1024 * 1024)).toFixed(1);

    setIsUploading(true);
    window.setTimeout(() => {
      const newDoc: DocumentItem = {
        id: `doc-demo-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "),
        fileName: file.name,
        fileType,
        fileSizeLabel: `${sizeMb} MB`,
        subjectId: subject.id,
        subjectName: subject.name,
        gradeLevel,
        uploadedAt: "Vừa xong",
        status: "ready",
        extractedSentences: 16,
        generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
        summary:
          "Bản xem trước (Chế độ Demo). Hệ thống lưu trữ Supabase Storage và AI trích xuất nội dung thật sẽ được kích hoạt ở giai đoạn tiếp theo.",
      };

      addDocument(newDoc);
      setIsUploading(false);
      setSuccessMessage(
        `Đã thêm giáo án "${file.name}" vào kho tài liệu và cập nhật Dashboard.`
      );
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }, 650);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kho tài liệu giáo án"
        description="Tải giáo án, slide bài giảng hoặc phiếu học tập lên để AI chuyển đổi thành bài học tiếng Anh 4 cấp độ."
      />

      {errorMessage ? (
        <ErrorBanner
          title="Không thể tải tệp lên"
          description={errorMessage}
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
          description="Bạn có thể chuyển sang Khu vực học tập để trải nghiệm bài học 4 cấp độ."
          action={
            <Button asChild size="sm">
              <Link href="/learning">
                Vào học ngay
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        />
      ) : null}

      {/* Upload Dropzone Card */}
      <Card className="border-blue-200/80 bg-gradient-to-br from-blue-50/50 via-white to-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-blue-600" />
            Tải giáo án mới lên hệ thống
          </CardTitle>
          <CardDescription>
            Hỗ trợ PDF, Word (.docx), PowerPoint (.pptx) và văn bản (.txt). Không cần chỉnh sửa định dạng trước.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="upload-subject"
                className="text-xs font-medium text-slate-700"
              >
                Môn học của tài liệu
              </label>
              <select
                id="upload-subject"
                value={uploadSubjectId}
                onChange={(e) => setUploadSubjectId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="upload-grade"
                className="text-xs font-medium text-slate-700"
              >
                Khối lớp / Trình độ
              </label>
              <Input
                id="upload-grade"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="Ví dụ: Lớp 10, THCS, THPT..."
              />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-200 bg-white px-4 py-8 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
              onChange={handleFileChange}
              className="hidden"
              id="lesson-file-input"
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              {isUploading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <Upload className="h-6 w-6" />
              )}
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              {isUploading
                ? "Đang đọc cấu trúc tài liệu mẫu..."
                : "Chọn tệp giáo án từ thiết bị của bạn"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PDF, DOCX, PPTX, TXT • Đồng bộ ngay với Dashboard
            </p>
            <Button
              type="button"
              className="mt-4"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? "Đang xử lý..." : "Chọn tệp giáo án"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên giáo án hoặc môn học..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="filter-subject" className="sr-only">
            Lọc theo môn học
          </label>
          <select
            id="filter-subject"
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Tất cả môn học</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Document List */}
      {documents.length === 0 ? (
        <EmptyState
          title="Chưa có tài liệu nào trong kho"
          description="Hãy tải giáo án hoặc tài liệu để AI tạo bài học tiếng Anh chuyên môn cho bạn."
          action={
            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Tải giáo án đầu tiên
            </Button>
          }
        />
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          title="Chưa có tài liệu nào khớp bộ lọc"
          description="Hãy thử xóa từ khóa tìm kiếm hoặc tải lên một giáo án mới."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setSelectedSubjectFilter("all");
              }}
            >
              Xem tất cả tài liệu
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {filteredDocuments.map((doc) => (
            <Card key={doc.id} className="transition-colors hover:border-blue-200">
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {doc.title}
                        </h3>
                        <Badge
                          variant={
                            doc.status === "ready" ? "success" : "warning"
                          }
                        >
                          {doc.status === "ready"
                            ? "Đã tạo bài học"
                            : "Đang phân tích"}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">{doc.summary}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">
                          {doc.subjectName}
                        </span>
                        <span>•</span>
                        <span>{doc.gradeLevel}</span>
                        <span>•</span>
                        <span>
                          {doc.fileType} ({doc.fileSizeLabel})
                        </span>
                        <span>•</span>
                        <span>{doc.uploadedAt}</span>
                        <span>•</span>
                        <span>{doc.extractedSentences} câu tiếng Anh</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {doc.generatedLevels.map((lvl) => (
                          <Badge
                            key={lvl}
                            variant={LEARNING_LEVELS[lvl].badgeVariant}
                          >
                            {LEARNING_LEVELS[lvl].shortLabel}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-start lg:self-center">
                    <Button asChild size="sm">
                      <Link href={`/learning?subject=${doc.subjectId}`}>
                        <Sparkles className="h-3.5 w-3.5" />
                        Mở bài học
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeDocument(doc.id)}
                      aria-label={`Xóa tài liệu ${doc.title}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
