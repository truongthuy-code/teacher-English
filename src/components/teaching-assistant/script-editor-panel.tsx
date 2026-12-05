"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  FileText,
  Loader2,
  Pencil,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Square,
  Trash2,
  Turtle,
  Volume2,
  X,
} from "lucide-react";
import { openTeachingScriptPrintPdf } from "@/components/teaching-assistant/pdf-print-helper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  TEACHING_SCRIPT_LEVELS,
  TEACHING_SCRIPT_LEVEL_ORDER,
  TEACHING_SCRIPT_SECTIONS,
} from "@/lib/ai/teaching-script/schemas";
import { cn } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type {
  TeachingScriptLevel,
  TeachingScriptLine,
  TeachingScriptRecord,
  TeachingScriptSectionId,
} from "@/types";

interface ScriptEditorPanelProps {
  script: TeachingScriptRecord;
  preferredLang?: string;
  regeneratingSection: TeachingScriptSectionId | null;
  saving: boolean;
  savedToast: string | null;
  onChangeLines: (nextLines: TeachingScriptLine[]) => void;
  onRegenerateSection: (section: TeachingScriptSectionId) => void;
  onSaveScript: () => void;
}

export function ScriptEditorPanel({
  script,
  preferredLang = "en-US",
  regeneratingSection,
  saving,
  savedToast,
  onChangeLines,
  onRegenerateSection,
  onSaveScript,
}: ScriptEditorPanelProps) {
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TeachingScriptLine | null>(null);
  const [addingSection, setAddingSection] =
    useState<TeachingScriptSectionId | null>(null);
  const [newLineDraft, setNewLineDraft] = useState({
    english: "",
    vietnamese: "",
    ipa: "",
    teachingContext: "",
  });

  // Full script sequential audio playback state
  const [playingAllIndex, setPlayingAllIndex] = useState<number | null>(null);
  const playingAllCancelledRef = useRef(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      playingAllCancelledRef.current = true;
      audioService.stop();
    };
  }, []);

  const stopFullPlayback = () => {
    playingAllCancelledRef.current = true;
    setPlayingAllIndex(null);
    audioService.stop();
  };

  const playLineSequentially = (index: number) => {
    if (playingAllCancelledRef.current || index >= script.lines.length) {
      setPlayingAllIndex(null);
      return;
    }
    const line = script.lines[index];
    setPlayingAllIndex(index);
    const ok = audioService.play(line.english, {
      lang: preferredLang,
      rate: 0.9,
      onEnd: () => {
        if (!playingAllCancelledRef.current) {
          window.setTimeout(() => playLineSequentially(index + 1), 350);
        }
      },
      onError: () => {
        setPlayingAllIndex(null);
      },
    });
    if (!ok) {
      setPlayingAllIndex(null);
    }
  };

  const handleTogglePlayAll = () => {
    if (playingAllIndex !== null) {
      stopFullPlayback();
      return;
    }
    if (script.lines.length === 0) return;
    playingAllCancelledRef.current = false;
    playLineSequentially(0);
  };

  const handleMoveLine = (lineId: string, direction: -1 | 1) => {
    const idx = script.lines.findIndex((l) => l.id === lineId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= script.lines.length) return;
    const copy = [...script.lines];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    onChangeLines(copy);
  };

  const handleDeleteLine = (lineId: string) => {
    onChangeLines(script.lines.filter((l) => l.id !== lineId));
    if (editingLineId === lineId) {
      setEditingLineId(null);
      setEditDraft(null);
    }
  };

  const handleStartEdit = (line: TeachingScriptLine) => {
    setEditingLineId(line.id);
    setEditDraft({ ...line });
  };

  const handleCommitEdit = () => {
    if (!editDraft) return;
    onChangeLines(
      script.lines.map((l) => (l.id === editDraft.id ? editDraft : l))
    );
    setEditingLineId(null);
    setEditDraft(null);
  };

  const handleAddCustomLine = (section: TeachingScriptSectionId) => {
    if (!newLineDraft.english.trim() || !newLineDraft.vietnamese.trim()) return;
    const added: TeachingScriptLine = {
      id: `line-custom-${Date.now()}`,
      section,
      slideNumber: script.hasSlideMode ? 1 : undefined,
      english: newLineDraft.english.trim(),
      vietnamese: newLineDraft.vietnamese.trim(),
      ipa: newLineDraft.ipa.trim(),
      teachingContext:
        newLineDraft.teachingContext.trim() ||
        "Câu giáo viên bổ sung thêm cho kịch bản lớp học.",
      alternativeExpressions: [],
      vocabulary: [],
      level: script.scriptLevel,
    };

    // Insert right after the last line of that section
    let insertAt = script.lines.length;
    for (let i = script.lines.length - 1; i >= 0; i--) {
      if (script.lines[i].section === section) {
        insertAt = i + 1;
        break;
      }
    }
    const next = [...script.lines];
    next.splice(insertAt, 0, added);
    onChangeLines(next);
    setAddingSection(null);
    setNewLineDraft({
      english: "",
      vietnamese: "",
      ipa: "",
      teachingContext: "",
    });
  };

  const handleExportPdf = () => {
    setExportMessage(null);
    const ok = openTeachingScriptPrintPdf(script);
    if (!ok) {
      setExportMessage(
        "Trình duyệt đã chặn cửa sổ bật lên — hãy cho phép pop-up để in/xuất PDF."
      );
    }
  };

  const handleExportDocx = async () => {
    setExportingDocx(true);
    setExportMessage(null);
    try {
      const res = await fetch("/api/teaching-scripts/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format: "docx", script }),
      });
      if (!res.ok) {
        throw new Error("Không thể xuất tệp DOCX.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${script.lessonId || "teaching-script"}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportMessage("✓ Đã tải xuống tệp Word (.docx) thành công.");
    } catch (err) {
      setExportMessage(
        err instanceof Error ? err.message : "Lỗi khi xuất tệp DOCX."
      );
    } finally {
      setExportingDocx(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sticky Action Bar: Play Full Script, Save, Export PDF, Export DOCX */}
      <Card className="border-blue-200/80 bg-blue-50/40">
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">
                {script.title}
              </p>
              <p className="text-xs text-slate-600">
                {script.lines.length} câu kịch bản •{" "}
                {TEACHING_SCRIPT_LEVELS[script.scriptLevel].label}
                {playingAllIndex !== null
                  ? ` • Đang đọc câu ${playingAllIndex + 1}/${script.lines.length}`
                  : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={playingAllIndex !== null ? "destructive" : "default"}
                onClick={handleTogglePlayAll}
              >
                {playingAllIndex !== null ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-white" />
                    Dừng nghe toàn bài
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Nghe toàn bộ script
                  </>
                )}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={onSaveScript}
                className="bg-white"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-blue-600" />
                )}
                Lưu kịch bản
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleExportPdf}
                className="bg-white"
              >
                <Printer className="h-3.5 w-3.5 text-blue-600" />
                Xuất PDF
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={exportingDocx}
                onClick={() => void handleExportDocx()}
                className="bg-white"
              >
                {exportingDocx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-blue-600" />
                )}
                Xuất DOCX
              </Button>
            </div>
          </div>

          {savedToast ? (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              ✓ {savedToast}
            </p>
          ) : null}
          {exportMessage ? (
            <p className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-900">
              {exportMessage}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* 12 Sections List */}
      <div className="space-y-4">
        {TEACHING_SCRIPT_SECTIONS.map((sec, secIdx) => {
          const sectionLines = script.lines.filter((l) => l.section === sec.id);
          const isRegenerating = regeneratingSection === sec.id;

          return (
            <Card key={sec.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    {secIdx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {sec.label}{" "}
                      <span className="font-normal text-slate-500">
                        — {sec.vietnameseLabel}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isRegenerating}
                    onClick={() => onRegenerateSection(sec.id)}
                    className="h-7 px-2 text-xs text-blue-700"
                  >
                    <RefreshCw
                      className={cn("h-3 w-3", isRegenerating && "animate-spin")}
                    />
                    Tạo lại phần này
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAddingSection(addingSection === sec.id ? null : sec.id)
                    }
                    className="h-7 bg-white px-2 text-xs"
                  >
                    <Plus className="h-3 w-3" />
                    Thêm câu
                  </Button>
                </div>
              </div>

              <CardContent className="space-y-3 p-4">
                {sectionLines.length === 0 ? (
                  <p className="text-xs italic text-slate-400">
                    Phần này chưa có câu nào. Nhấn “Thêm câu” hoặc “Tạo lại phần này”.
                  </p>
                ) : (
                  sectionLines.map((line) => {
                    const globalIdx = script.lines.findIndex(
                      (item) => item.id === line.id
                    );
                    const isPlayingThis = playingAllIndex === globalIdx;
                    const isEditing =
                      editingLineId === line.id && editDraft !== null;

                    if (isEditing && editDraft) {
                      return (
                        <div
                          key={line.id}
                          className="space-y-2.5 rounded-xl border-2 border-blue-300 bg-blue-50/30 p-3.5"
                        >
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="space-y-1 sm:col-span-2">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Câu tiếng Anh
                              </label>
                              <Input
                                value={editDraft.english}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    english: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Nghĩa tiếng Việt
                              </label>
                              <Input
                                value={editDraft.vietnamese}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    vietnamese: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Phiên âm IPA
                              </label>
                              <Input
                                value={editDraft.ipa}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    ipa: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Mức độ
                              </label>
                              <select
                                value={editDraft.level}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    level: e.target.value as TeachingScriptLevel,
                                  })
                                }
                                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                              >
                                {TEACHING_SCRIPT_LEVEL_ORDER.map((lvl) => (
                                  <option key={lvl} value={lvl}>
                                    {TEACHING_SCRIPT_LEVELS[lvl].shortLabel}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Ngữ cảnh sử dụng trên lớp
                              </label>
                              <Input
                                value={editDraft.teachingContext}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    teachingContext: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingLineId(null);
                                setEditDraft(null);
                              }}
                            >
                              <X className="h-3.5 w-3.5" />
                              Hủy
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleCommitEdit}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Lưu chỉnh sửa
                            </Button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={line.id}
                        className={cn(
                          "space-y-2.5 rounded-xl border p-4 transition-all",
                          isPlayingThis
                            ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20"
                            : "border-slate-200/80 bg-white"
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="core">
                              {TEACHING_SCRIPT_LEVELS[line.level].shortLabel}
                            </Badge>
                            {line.slideNumber ? (
                              <Badge variant="outline">
                                Slide {line.slideNumber}
                              </Badge>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              disabled={globalIdx <= 0}
                              onClick={() => handleMoveLine(line.id, -1)}
                              aria-label="Đưa câu lên"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              disabled={globalIdx >= script.lines.length - 1}
                              onClick={() => handleMoveLine(line.id, 1)}
                              aria-label="Đưa câu xuống"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-500 hover:text-blue-600"
                              onClick={() => handleStartEdit(line)}
                              aria-label="Chỉnh sửa câu"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-500 hover:text-rose-600"
                              onClick={() => handleDeleteLine(line.id)}
                              aria-label="Xóa câu"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div>
                          <p className="text-base font-bold leading-relaxed text-slate-900">
                            {line.english}
                          </p>
                          {line.ipa ? (
                            <p className="mt-0.5 text-xs font-medium text-blue-600">
                              {line.ipa}
                            </p>
                          ) : null}
                          <p className="mt-1.5 text-sm text-slate-700">
                            {line.vietnamese}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => {
                              stopFullPlayback();
                              audioService.playNormal(line.english, {
                                lang: preferredLang,
                              });
                            }}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Nghe câu
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs"
                            onClick={() => {
                              stopFullPlayback();
                              audioService.playSlow(line.english, {
                                lang: preferredLang,
                              });
                            }}
                          >
                            <Turtle className="h-3.5 w-3.5 text-blue-600" />
                            Chậm (0.7x)
                          </Button>
                        </div>

                        <div className="grid gap-2 rounded-lg bg-slate-50/80 p-3 text-xs sm:grid-cols-2">
                          <div>
                            <p className="font-semibold text-slate-700">
                              Ngữ cảnh giảng dạy:
                            </p>
                            <p className="mt-0.5 text-slate-600">
                              {line.teachingContext}
                            </p>
                          </div>
                          {line.alternativeExpressions.length > 0 ? (
                            <div>
                              <p className="font-semibold text-slate-700">
                                Cách diễn đạt thay thế:
                              </p>
                              <ul className="mt-0.5 space-y-0.5 text-slate-600">
                                {line.alternativeExpressions.map((alt, i) => (
                                  <li key={i}>• {alt}</li>
                                ))}
                              </ul>
                            </div>
                          ) : null}
                        </div>

                        {line.vocabulary.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                              <FileText className="h-3 w-3" />
                              Từ vựng:
                            </span>
                            {line.vocabulary.map((v, i) => (
                              <button
                                key={`${v.word}-${i}`}
                                type="button"
                                onClick={() =>
                                  audioService.play(v.word, {
                                    lang: preferredLang,
                                    rate: 0.85,
                                  })
                                }
                                className="rounded-full border border-blue-100 bg-blue-50/70 px-2.5 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                              >
                                <strong>{v.word}</strong> — {v.meaning}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}

                {/* Inline Add Sentence Form */}
                {addingSection === sec.id ? (
                  <div className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-3.5">
                    <p className="text-xs font-bold text-blue-900">
                      Thêm câu mới vào mục {sec.label}
                    </p>
                    <Input
                      placeholder="Câu tiếng Anh (ví dụ: Please open page 12 now.)"
                      value={newLineDraft.english}
                      onChange={(e) =>
                        setNewLineDraft((p) => ({
                          ...p,
                          english: e.target.value,
                        }))
                      }
                    />
                    <Input
                      placeholder="Nghĩa tiếng Việt..."
                      value={newLineDraft.vietnamese}
                      onChange={(e) =>
                        setNewLineDraft((p) => ({
                          ...p,
                          vietnamese: e.target.value,
                        }))
                      }
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="IPA (không bắt buộc)"
                        value={newLineDraft.ipa}
                        onChange={(e) =>
                          setNewLineDraft((p) => ({ ...p, ipa: e.target.value }))
                        }
                      />
                      <Input
                        placeholder="Ngữ cảnh dùng trên lớp..."
                        value={newLineDraft.teachingContext}
                        onChange={(e) =>
                          setNewLineDraft((p) => ({
                            ...p,
                            teachingContext: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setAddingSection(null)}
                      >
                        Hủy
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={
                          !newLineDraft.english.trim() ||
                          !newLineDraft.vietnamese.trim()
                        }
                        onClick={() => handleAddCustomLine(sec.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm vào kịch bản
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
