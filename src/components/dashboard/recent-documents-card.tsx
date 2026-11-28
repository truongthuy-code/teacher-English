import Link from "next/link";
import { ArrowRight, FileText, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DocumentItem } from "@/types";

interface RecentDocumentsCardProps {
  documents: DocumentItem[];
}

export function RecentDocumentsCard({ documents }: RecentDocumentsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div>
          <CardTitle>Tài liệu gần đây</CardTitle>
          <CardDescription>Giáo án và slide đã tải lên để AI tạo bài học</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="text-blue-600">
          <Link href="/documents">
            Kho tài liệu
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {documents.slice(0, 3).map((doc) => (
          <div
            key={doc.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-200/70 bg-white p-3.5 transition-colors hover:border-blue-200 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {doc.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{doc.subjectName}</span>
                  <span>•</span>
                  <span>{doc.fileType}</span>
                  <span>•</span>
                  <span>{doc.extractedSentences} câu tiếng Anh</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
              <Badge variant={doc.status === "ready" ? "success" : "warning"}>
                {doc.status === "ready" ? "Sẵn sàng học" : "Đang phân tích"}
              </Badge>
              {doc.status === "ready" ? (
                <Button asChild variant="secondary" size="sm">
                  <Link href="/learning">
                    <Sparkles className="h-3.5 w-3.5" />
                    Học
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
