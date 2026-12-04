"use client";

import Link from "next/link";
import { ArrowRight, FileText, Sparkles, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state-banner";
import type { DocumentItem } from "@/types";

interface RecentDocumentsCardProps {
  documents: DocumentItem[];
  onUploadDocument: () => void;
}

export function RecentDocumentsCard({
  documents,
  onUploadDocument,
}: RecentDocumentsCardProps) {
  const recentFive = documents.slice(0, 5);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Tài liệu gần đây</CardTitle>
          <CardDescription>
            Hiển thị 5 giáo án, slide mới nhất đã tải lên hệ thống
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onUploadDocument}
          >
            <Upload className="h-3.5 w-3.5" />
            Tải tài liệu
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-blue-600">
            <Link href="/documents">
              Kho tài liệu
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {recentFive.length === 0 ? (
          <EmptyState
            title="Chưa có tài liệu giáo án nào"
            description="Hãy tải giáo án hoặc tài liệu để AI tạo bài học tiếng Anh chuyên môn cho bạn."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={onUploadDocument}>
                  <Upload className="h-4 w-4" />
                  Tải tài liệu ngay
                </Button>
                <Button asChild variant="outline">
                  <Link href="/documents">Mở kho tài liệu</Link>
                </Button>
              </div>
            }
          />
        ) : (
          recentFive.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200/70 bg-white p-3.5 transition-colors hover:border-blue-200 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {doc.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {doc.subjectName}
                    </span>
                    <span>•</span>
                    <span>{doc.fileType}</span>
                    <span>•</span>
                    <span>{doc.extractedSentences} câu</span>
                    <span>•</span>
                    <span>{doc.uploadedAt}</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <Badge variant={doc.status === "ready" ? "success" : "warning"}>
                  {doc.status === "ready" ? "Sẵn sàng học" : "Đang phân tích"}
                </Badge>
                {doc.status === "ready" ? (
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/learning?subject=${doc.subjectId}`}>
                      <Sparkles className="h-3.5 w-3.5" />
                      Học
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
