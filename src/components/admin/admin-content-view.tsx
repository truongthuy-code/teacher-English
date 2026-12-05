"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, HardDrive, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminDocItem {
  id: string;
  userId: string;
  userEmail: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  processingStatus: string;
  errorMessage: string | null;
  createdAt: string;
}

interface AdminDocsResponse {
  ok: boolean;
  mode: "supabase" | "demo";
  readOnly: boolean;
  summary: {
    totalDocuments: number;
    failedDocuments: number;
    totalStorageBytes: number;
    byType: Record<string, number>;
  };
  documents: AdminDocItem[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminContentView() {
  const [data, setData] = useState<AdminDocsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fileType, setFileType] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        fileType,
        status,
      });
      const res = await fetch(`/api/admin/documents?${params.toString()}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as AdminDocsResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Không thể tải danh sách tài liệu.");
        return;
      }
      setData(json);
    } catch {
      setError("Lỗi kết nối khi tải danh sách tài liệu.");
    } finally {
      setLoading(false);
    }
  }, [page, fileType, status]);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  async function handleDeleteDoc(doc: AdminDocItem) {
    const reason = window.prompt(
      `Nhập lý do xóa tài liệu "${doc.fileName}" (tối thiểu 5 ký tự):`
    );
    if (!reason || reason.trim().length < 5) return;

    const res = await fetch("/api/admin/documents", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: doc.id, reason: reason.trim() }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error || "Không thể xóa tài liệu.");
      return;
    }
    await loadDocs();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Giám sát Tài liệu & Storage
          </h1>
          <p className="text-sm text-slate-600">
            Chỉ hiển thị metadata tệp và trạng thái xử lý (bảo vệ quyền riêng tư nội dung giáo án giáo viên).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadDocs} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Làm mới
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Tổng số tài liệu</p>
              <p className="mt-1 text-2xl font-bold">{data.summary.totalDocuments}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">Tổng dung lượng Storage</p>
                <HardDrive className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-1 text-2xl font-bold">
                {formatBytes(data.summary.totalStorageBytes)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Tài liệu xử lý lỗi</p>
              <p className="mt-1 text-2xl font-bold text-rose-600">
                {data.summary.failedDocuments}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="flex flex-wrap gap-3 p-4">
          <select
            value={fileType}
            onChange={(e) => {
              setFileType(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="all">Tất cả định dạng</option>
            <option value="PDF">PDF</option>
            <option value="DOCX">DOCX</option>
            <option value="PPTX">PPTX</option>
            <option value="TXT">TXT</option>
            <option value="JPG">JPG</option>
            <option value="PNG">PNG</option>
            <option value="WEBP">WEBP</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="processing">Processing</option>
            <option value="uploaded">Uploaded</option>
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Metadata tệp tải lên</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : !data || data.documents.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Không có tài liệu phù hợp bộ lọc.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tên tệp</th>
                    <th className="px-4 py-3">Định dạng</th>
                    <th className="px-4 py-3">Dung lượng</th>
                    <th className="px-4 py-3">Chủ sở hữu</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Dọn tệp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.documents.map((doc) => (
                    <tr key={doc.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{doc.fileName}</p>
                        {doc.errorMessage && (
                          <p className="mt-0.5 text-xs text-rose-600">{doc.errorMessage}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">{doc.fileType}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatBytes(doc.fileSize)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {doc.userEmail || doc.userId}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="secondary"
                          className={
                            doc.processingStatus === "completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : doc.processingStatus === "failed"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                          }
                        >
                          {doc.processingStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={data.readOnly}
                          onClick={() => handleDeleteDoc(doc)}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          title={
                            data.readOnly
                              ? "Chế độ Demo chỉ cho xem trước"
                              : "Xóa tệp lỗi / vi phạm"
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
