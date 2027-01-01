"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlignJustify,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Columns2,
  Download,
  Edit3,
  Loader2,
  MessageSquareQuote,
  Mic,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { openBilingualPlanPrintPdf } from "@/components/bilingual-lesson/bilingual-pdf-helper";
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
  BILINGUAL_ENGLISH_LEVELS,
  BILINGUAL_LAYOUT_MODES,
} from "@/lib/ai/bilingual-lesson/schemas";
import {
  parseBilingualContentSegments,
  splitCellLines,
} from "@/lib/ai/bilingual-lesson/table-parser";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type {
  BilingualBlockItem,
  BilingualLayoutMode,
  BilingualLessonPlanRecord,
} from "@/types";

interface BilingualEditorPanelProps {
  plan: BilingualLessonPlanRecord;
  onChangePlan: (updated: BilingualLessonPlanRecord) => void;
  onSavePlan: () => Promise<void>;
  saving: boolean;
  savedNotice: string | null;
}

const BLOCK_TYPE_LABELS: Record<BilingualBlockItem["blockType"], string> = {
  heading: "Tiêu đề",
  paragraph: "Đoạn văn",
  bullet_list: "Danh sách",
  activity: "Hoạt động",
  table: "Bảng biểu",
  slide: "Slide",
};

function RichBilingualContent({
  content,
  variant,
}: {
  content: string;
  variant: "vi" | "en";
}) {
  const segments = parseBilingualContentSegments(content);
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {segments.map((seg, idx) => {
        if (seg.type === "table") {
          return (
            <div
              key={`tbl-${idx}`}
              className="my-2 overflow-x-auto rounded-lg border border-slate-300"
            >
              <table className="w-full border-collapse text-left text-xs">
                <tbody>
                  {seg.rows.map((row, rIdx) => {
                    const isHeader = rIdx === 0;
                    return (
                      <tr
                        key={`r-${rIdx}`}
                        className={cn(
                          isHeader
                            ? variant === "en"
                              ? "bg-blue-100/80 font-semibold text-blue-950"
                              : "bg-slate-100 font-semibold text-slate-900"
                            : "bg-white"
                        )}
                      >
                        {row.map((cell, cIdx) => {
                          const cellLines = splitCellLines(cell);
                          const CellTag = isHeader ? "th" : "td";
                          return (
                            <CellTag
                              key={`c-${cIdx}`}
                              className="border border-slate-300 px-2.5 py-2 align-top"
                            >
                              {cellLines.length > 0
                                ? cellLines.map((line, lIdx) => (
                                    <div key={lIdx}>{line}</div>
                                  ))
                                : "\u00A0"}
                            </CellTag>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p
            key={`p-${idx}`}
            className={cn(
              "whitespace-pre-wrap",
              variant === "en" ? "text-slate-900" : "text-slate-700"
            )}
          >
            {seg.text}
          </p>
        );
      })}
    </div>
  );
}

export function BilingualEditorPanel({
  plan,
  onChangePlan,
  onSavePlan,
  saving,
  savedNotice,
}: BilingualEditorPanelProps) {
  const [viewLayout, setViewLayout] = useState<BilingualLayoutMode>(
    plan.layoutMode
  );
  const [exportLayout, setExportLayout] = useState<BilingualLayoutMode>(
    plan.layoutMode
  );
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [regenPromptByBlock, setRegenPromptByBlock] = useState<
    Record<string, string>
  >({});
  const [regeneratingBlockId, setRegeneratingBlockId] = useState<string | null>(
    null
  );
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSpeak = (key: string, text: string) => {
    if (playingId === key) {
      audioService.stop();
      setPlayingId(null);
      return;
    }
    setPlayingId(key);
    audioService.play(text, {
      lang: "en-US",
      rate: 0.92,
      onEnd: () => setPlayingId((curr) => (curr === key ? null : curr)),
      onError: () => setPlayingId((curr) => (curr === key ? null : curr)),
    });
  };

  const updateBlock = (
    blockId: string,
    patch: Partial<BilingualBlockItem>
  ) => {
    onChangePlan({
      ...plan,
      updatedAt: new Date().toISOString(),
      blocks: plan.blocks.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      ),
    });
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= plan.blocks.length) return;
    const copy = [...plan.blocks];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    onChangePlan({
      ...plan,
      updatedAt: new Date().toISOString(),
      blocks: copy.map((b, i) => ({ ...b, orderIndex: i })),
    });
  };

  const deleteBlock = (blockId: string) => {
    if (plan.blocks.length <= 1) return;
    const remaining = plan.blocks
      .filter((b) => b.id !== blockId)
      .map((b, i) => ({ ...b, orderIndex: i }));
    onChangePlan({
      ...plan,
      updatedAt: new Date().toISOString(),
      blocks: remaining,
    });
    if (editingBlockId === blockId) setEditingBlockId(null);
  };

  const addBlock = () => {
    const nextIndex = plan.blocks.length;
    const newBlock: BilingualBlockItem = {
      id: `bblock-custom-${Date.now()}`,
      sectionKey: `sec_${nextIndex + 1}`,
      sectionTitleVi: `Mục bổ sung ${nextIndex + 1}`,
      sectionTitleEn: `Additional Section ${nextIndex + 1}`,
      blockType: "activity",
      vietnamese: "Nhập nội dung tiếng Việt của mục giáo án...",
      english: "Enter the corresponding English lesson plan content...",
      classroomCues: [],
      keyTerms: [],
      orderIndex: nextIndex,
    };
    onChangePlan({
      ...plan,
      updatedAt: new Date().toISOString(),
      blocks: [...plan.blocks, newBlock],
    });
    setEditingBlockId(newBlock.id);
  };

  const handleRegenerateBlock = async (block: BilingualBlockItem) => {
    setActionError(null);
    setRegeneratingBlockId(block.id);
    try {
      const res = await fetch("/api/bilingual-lesson-plans/regenerate-block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: plan.subjectName || "Tin học",
          gradeLevel: plan.gradeLevel || "THPT",
          englishLevel: plan.englishLevel,
          includeClassroomCues: plan.includeClassroomCues,
          sectionTitleVi: block.sectionTitleVi,
          vietnamese: block.vietnamese,
          blockType: block.blockType,
          customInstruction: regenPromptByBlock[block.id]?.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        sectionTitleEn?: string;
        english?: string;
        classroomCues?: string[];
        keyTerms?: BilingualBlockItem["keyTerms"];
      };
      if (!res.ok || !json.ok || !json.english) {
        throw new Error(json.error || "Không thể dịch lại mục này.");
      }

      updateBlock(block.id, {
        sectionTitleEn: json.sectionTitleEn || block.sectionTitleEn,
        english: json.english,
        classroomCues: json.classroomCues ?? block.classroomCues,
        keyTerms: json.keyTerms ?? block.keyTerms,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Lỗi khi dịch lại mục này."
      );
    } finally {
      setRegeneratingBlockId(null);
    }
  };

  const handleExportDocx = async (selectedMode: BilingualLayoutMode) => {
    setActionError(null);
    setExportingDocx(true);
    try {
      const res = await fetch("/api/bilingual-lesson-plans/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          layoutMode: selectedMode,
          plan: {
            ...plan,
            layoutMode: selectedMode,
          },
        }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errJson.error || "Không thể xuất tệp Word (.docx).");
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const fileNameMatch = disposition.match(/filename="([^"]+)"/);
      const fileName =
        fileNameMatch?.[1] ||
        `giao-an-song-ngu-${selectedMode === "two_column" ? "2-cot" : "xen-ke"}.docx`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Xuất file Word thất bại."
      );
    } finally {
      setExportingDocx(false);
    }
  };

  const levelMeta = BILINGUAL_ENGLISH_LEVELS[plan.englishLevel];

  return (
    <div className="space-y-5">
      {/* Sticky Summary + Layout Switcher + Export Bar */}
      <Card className="border-blue-200/80 bg-gradient-to-br from-white to-blue-50/30">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={plan.runtimeMode === "ai" ? "success" : "warning"}>
                  {plan.runtimeMode === "ai"
                    ? `AI thật (${plan.model})`
                    : "Chế độ Demo minh họa"}
                </Badge>
                <Badge variant="outline">{plan.sourceFileType}</Badge>
                <Badge variant="outline">{levelMeta.label}</Badge>
                <Badge variant="outline">{plan.blocks.length} mục song ngữ</Badge>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Tiêu đề Tiếng Việt
                  </label>
                  <Input
                    value={plan.titleVi}
                    onChange={(e) =>
                      onChangePlan({ ...plan, titleVi: e.target.value })
                    }
                    className="h-9 bg-white font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-blue-600">
                    English Lesson Title
                  </label>
                  <Input
                    value={plan.titleEn}
                    onChange={(e) =>
                      onChangePlan({ ...plan, titleEn: e.target.value })
                    }
                    className="h-9 bg-white font-semibold text-blue-800"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Môn: <strong className="text-slate-700">{plan.subjectName}</strong> •
                Cấp/Lớp: <strong className="text-slate-700">{plan.gradeLevel}</strong> •
                Nguồn: <span className="font-mono">{plan.sourceFileName}</span>
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button asChild size="sm" variant="secondary">
                <Link
                  href={`/speaking?mode=teaching-practice&bilingualPlan=${encodeURIComponent(
                    plan.id
                  )}`}
                >
                  <Mic className="h-4 w-4" />
                  Tập giảng với AI
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void onSavePlan()}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? "Đang lưu..." : "Lưu giáo án"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openBilingualPlanPrintPdf(plan, viewLayout)}
              >
                <Printer className="h-4 w-4" />
                In / Xuất PDF
              </Button>
            </div>
          </div>

          {savedNotice ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <Check className="h-4 w-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          ) : null}

          {actionError ? (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {actionError}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="border-t border-slate-200/80 pt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Live Preview Layout Switcher */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                Chế độ xem & chỉnh sửa trên màn hình
              </p>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setViewLayout("two_column");
                    onChangePlan({ ...plan, layoutMode: "two_column" });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    viewLayout === "two_column"
                      ? "bg-white text-blue-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  2 cột song song (Việt | Anh)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewLayout("interleaved");
                    onChangePlan({ ...plan, layoutMode: "interleaved" });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    viewLayout === "interleaved"
                      ? "bg-white text-blue-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <AlignJustify className="h-3.5 w-3.5" />
                  Xen kẽ từng đoạn (Việt → Anh)
                </button>
              </div>
            </div>

            {/* Word (.docx) Export Selector — Both Layouts Supported */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                Chọn kiểu định dạng Word (.docx) trước khi tải về
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Chọn kiểu bố cục xuất file Word"
                  value={exportLayout}
                  onChange={(e) =>
                    setExportLayout(e.target.value as BilingualLayoutMode)
                  }
                  className="h-9 flex-1 min-w-[220px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="two_column">
                    {BILINGUAL_LAYOUT_MODES.two_column.label} (Khổ ngang A4)
                  </option>
                  <option value="interleaved">
                    {BILINGUAL_LAYOUT_MODES.interleaved.label} (Khổ dọc A4)
                  </option>
                </select>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleExportDocx(exportLayout)}
                  disabled={exportingDocx}
                >
                  {exportingDocx ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {exportingDocx ? "Đang tạo .docx..." : "Tải Word (.docx)"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bilingual Content Blocks */}
      <div className="space-y-4">
        {plan.blocks.map((block, index) => {
          const isEditing = editingBlockId === block.id;
          const isRegenerating = regeneratingBlockId === block.id;
          const isPlaying = playingId === block.id;

          return (
            <Card
              key={block.id}
              className={cn(
                "overflow-hidden transition-colors",
                isEditing ? "border-blue-400 ring-1 ring-blue-100" : "border-slate-200"
              )}
            >
              {/* Block Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <Badge variant="outline" className="bg-white text-[11px]">
                    {BLOCK_TYPE_LABELS[block.blockType]}
                  </Badge>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {block.sectionTitleVi}
                  </h3>
                  <span className="text-slate-300">|</span>
                  <span className="text-sm font-medium text-blue-700">
                    {block.sectionTitleEn}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSpeak(block.id, block.english)}
                    className="h-8 px-2.5 text-xs text-blue-700 hover:bg-blue-50"
                  >
                    {isPlaying ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    {isPlaying ? "Dừng" : "Nghe EN"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setEditingBlockId(isEditing ? null : block.id)
                    }
                    className="h-8 px-2.5 text-xs"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {isEditing ? "Xong" : "Sửa"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={index === 0}
                    onClick={() => moveBlock(index, -1)}
                    aria-label="Di chuyển lên"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={index === plan.blocks.length - 1}
                    onClick={() => moveBlock(index, 1)}
                    aria-label="Di chuyển xuống"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-slate-400 hover:text-red-600"
                    disabled={plan.blocks.length <= 1}
                    onClick={() => deleteBlock(block.id)}
                    aria-label="Xóa mục"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <CardContent className="p-4 sm:p-5">
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Tên mục (Tiếng Việt)
                        </label>
                        <Input
                          value={block.sectionTitleVi}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              sectionTitleVi: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-blue-700">
                          Section Title (English)
                        </label>
                        <Input
                          value={block.sectionTitleEn}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              sectionTitleEn: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div
                      className={cn(
                        "grid gap-4",
                        viewLayout === "two_column" ? "lg:grid-cols-2" : "grid-cols-1"
                      )}
                    >
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                          Nội dung Tiếng Việt (Bản gốc)
                        </label>
                        <textarea
                          rows={7}
                          value={block.vietnamese}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              vietnamese: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-blue-700">
                          English Content (Bilingual Version)
                        </label>
                        <textarea
                          rows={7}
                          value={block.english}
                          onChange={(e) =>
                            updateBlock(block.id, { english: e.target.value })
                          }
                          className="w-full rounded-lg border border-blue-200 bg-blue-50/20 p-3 text-sm leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Regenerate single block with custom instruction */}
                    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
                      <Input
                        value={regenPromptByBlock[block.id] ?? ""}
                        onChange={(e) =>
                          setRegenPromptByBlock((prev) => ({
                            ...prev,
                            [block.id]: e.target.value,
                          }))
                        }
                        placeholder="Gợi ý dịch lại mục này (VD: ngắn gọn hơn cho HS lớp 10, giữ nguyên thuật ngữ)..."
                        className="h-9 flex-1 bg-white text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isRegenerating}
                        onClick={() => void handleRegenerateBlock(block)}
                      >
                        {isRegenerating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        {isRegenerating ? "Đang dịch lại..." : "AI dịch lại mục này"}
                      </Button>
                    </div>
                  </div>
                ) : viewLayout === "two_column" ? (
                  /* TWO-COLUMN SIDE-BY-SIDE VIEW */
                  <div className="grid gap-4 lg:grid-cols-2 lg:divide-x lg:divide-slate-200">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Tiếng Việt (Giáo án gốc)
                      </p>
                      <RichBilingualContent
                        content={block.vietnamese}
                        variant="vi"
                      />
                    </div>

                    <div className="space-y-3 lg:pl-5">
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">
                          English (Bilingual Version)
                        </p>
                        <RichBilingualContent
                          content={block.english}
                          variant="en"
                        />
                      </div>

                      {block.classroomCues.length > 0 ? (
                        <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                            <MessageSquareQuote className="h-3.5 w-3.5" />
                            Câu nói gợi ý trên lớp (Classroom Cues)
                          </p>
                          <ul className="space-y-1.5">
                            {block.classroomCues.map((cue, cIdx) => {
                              const cueKey = `${block.id}-cue-${cIdx}`;
                              return (
                                <li
                                  key={cueKey}
                                  className="flex items-start justify-between gap-2 text-xs text-slate-800"
                                >
                                  <span className="italic">&ldquo;{cue}&rdquo;</span>
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(cueKey, cue)}
                                    className="shrink-0 rounded p-1 text-blue-600 hover:bg-blue-100"
                                    aria-label="Nghe câu gợi ý"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  /* INTERLEAVED VIEW (Vietnamese -> English below) */
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Tiếng Việt (Giáo án gốc)
                      </p>
                      <RichBilingualContent
                        content={block.vietnamese}
                        variant="vi"
                      />
                    </div>

                    <div className="rounded-lg border-l-4 border-blue-500 bg-blue-50/40 p-3.5">
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                        English (Bilingual Version)
                      </p>
                      <RichBilingualContent
                        content={block.english}
                        variant="en"
                      />
                    </div>

                    {block.classroomCues.length > 0 ? (
                      <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
                        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                          <MessageSquareQuote className="h-3.5 w-3.5" />
                          Câu nói gợi ý trên lớp (Classroom Cues)
                        </p>
                        <div className="space-y-1">
                          {block.classroomCues.map((cue, cIdx) => {
                            const cueKey = `${block.id}-icue-${cIdx}`;
                            return (
                              <div
                                key={cueKey}
                                className="flex items-center justify-between gap-2 text-xs text-slate-800"
                              >
                                <span className="italic">&ldquo;{cue}&rdquo;</span>
                                <button
                                  type="button"
                                  onClick={() => handleSpeak(cueKey, cue)}
                                  className="shrink-0 rounded p-1 text-indigo-600 hover:bg-indigo-100"
                                  aria-label="Nghe câu gợi ý"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Inline Key Terms */}
                {block.keyTerms.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Thuật ngữ mục này:
                    </span>
                    {block.keyTerms.map((term, tIdx) => (
                      <span
                        key={`${block.id}-term-${tIdx}`}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-700"
                      >
                        <strong className="text-blue-700">{term.termEn}</strong>
                        {term.ipa ? (
                          <span className="text-[11px] text-slate-400">
                            {term.ipa}
                          </span>
                        ) : null}
                        <span className="text-slate-400">=</span>
                        <span>{term.termVi}</span>
                      </span>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}

        <div className="flex justify-center">
          <Button type="button" variant="outline" size="sm" onClick={addBlock}>
            <Plus className="h-4 w-4" />
            Thêm mục song ngữ mới
          </Button>
        </div>
      </div>

      {/* Subject Glossary Table */}
      {plan.includeGlossary && plan.glossary.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-blue-600" />
              Bảng thuật ngữ chuyên môn (Subject Glossary)
            </CardTitle>
            <CardDescription>
              Tự động tổng hợp từ giáo án — sẽ được đưa vào trang cuối khi xuất Word (.docx) hoặc PDF.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Thuật ngữ EN</th>
                    <th className="px-4 py-2.5 font-semibold">IPA / Loại từ</th>
                    <th className="px-4 py-2.5 font-semibold">Nghĩa Tiếng Việt</th>
                    <th className="px-4 py-2.5 font-semibold">Ví dụ trên lớp</th>
                    <th className="w-12 px-2 py-2.5 text-center">Nghe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plan.glossary.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold text-blue-700">
                        {item.termEn}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500">
                        {item.ipa}{" "}
                        {item.wordType ? (
                          <span className="text-slate-400">({item.wordType})</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800">{item.termVi}</td>
                      <td className="px-4 py-2.5 text-xs italic text-slate-600">
                        {item.usageExample || "—"}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSpeak(item.id, item.termEn)}
                          className="rounded p-1.5 text-blue-600 hover:bg-blue-50"
                          aria-label={`Nghe phát âm ${item.termEn}`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
