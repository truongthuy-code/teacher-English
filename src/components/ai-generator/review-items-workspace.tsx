"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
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
import { ErrorBanner, SuccessBanner } from "@/components/ui/state-banner";
import type {
  AiGenerationResponsePayload,
  AiLearningItem,
} from "@/lib/ai/schemas";
import { speakEnglishText } from "@/lib/speech";
import { cn, LEARNING_LEVELS, LEARNING_LEVEL_ORDER } from "@/lib/utils";
import type { LearningLevel } from "@/types";

interface ReviewItemsWorkspaceProps {
  generation: AiGenerationResponsePayload;
  items: AiLearningItem[];
  lessonId: string;
  onChangeItems: (next: AiLearningItem[]) => void;
  onRegenerateItem: (item: AiLearningItem) => Promise<void>;
  onGenerateMore: (level: LearningLevel, count: number) => Promise<void>;
  onSaveLesson: () => Promise<void>;
  regeneratingId: string | null;
  generatingMore: boolean;
  saving: boolean;
  savedLessonHref: string | null;
  saveError: string | null;
}

export function ReviewItemsWorkspace({
  generation,
  items,
  lessonId,
  onChangeItems,
  onRegenerateItem,
  onGenerateMore,
  onSaveLesson,
  regeneratingId,
  generatingMore,
  saving,
  savedLessonHref,
  saveError,
}: ReviewItemsWorkspaceProps) {
  const [filterTab, setFilterTab] = useState<string>("ALL");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    english_sentence: string;
    vietnamese_translation: string;
    ipa: string;
    grammar_explanation: string;
    teacher_note: string;
  } | null>(null);

  // Manual add sentence state
  const [addingManual, setAddingManual] = useState(false);
  const [manualLevel, setManualLevel] = useState<LearningLevel>("CORE");
  const [manualEnglish, setManualEnglish] = useState("");
  const [manualVietnamese, setManualVietnamese] = useState("");
  const [manualIpa, setManualIpa] = useState("");
  const [manualNote, setManualNote] = useState("");

  // Generate more controls
  const [moreLevel, setMoreLevel] = useState<LearningLevel>("CORE");
  const [moreCount, setMoreCount] = useState(3);

  const filteredItems = useMemo(() => {
    if (filterTab === "ALL") return items;
    if (filterTab === "FAVORITES") return items.filter((i) => i.is_favorite);
    return items.filter((i) => i.level === filterTab);
  }, [items, filterTab]);

  const countsByLevel = useMemo(() => {
    return {
      ALL: items.length,
      CORE: items.filter((i) => i.level === "CORE").length,
      EXPANSION_1: items.filter((i) => i.level === "EXPANSION_1").length,
      EXPANSION_2: items.filter((i) => i.level === "EXPANSION_2").length,
      EXPANSION_3: items.filter((i) => i.level === "EXPANSION_3").length,
      FAVORITES: items.filter((i) => i.is_favorite).length,
    };
  }, [items]);

  const startEditing = (item: AiLearningItem) => {
    setEditingId(item.id);
    setEditDraft({
      english_sentence: item.english_sentence,
      vietnamese_translation: item.vietnamese_translation,
      ipa: item.ipa,
      grammar_explanation: item.grammar_explanation,
      teacher_note: item.teacher_note,
    });
  };

  const commitEdit = (itemId: string) => {
    if (!editDraft) return;
    onChangeItems(
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              english_sentence:
                editDraft.english_sentence.trim() || item.english_sentence,
              vietnamese_translation:
                editDraft.vietnamese_translation.trim() ||
                item.vietnamese_translation,
              ipa: editDraft.ipa.trim(),
              grammar_explanation: editDraft.grammar_explanation.trim(),
              teacher_note: editDraft.teacher_note.trim(),
            }
          : item
      )
    );
    setEditingId(null);
    setEditDraft(null);
  };

  const handleToggleFavorite = (itemId: string) => {
    onChangeItems(
      items.map((item) =>
        item.id === itemId
          ? { ...item, is_favorite: !item.is_favorite }
          : item
      )
    );
  };

  const handleChangeLevel = (itemId: string, nextLevel: LearningLevel) => {
    onChangeItems(
      items.map((item) =>
        item.id === itemId ? { ...item, level: nextLevel } : item
      )
    );
  };

  const handleDelete = (itemId: string) => {
    onChangeItems(items.filter((item) => item.id !== itemId));
  };

  const handleAddManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEnglish.trim() || !manualVietnamese.trim()) return;

    const newItem: AiLearningItem = {
      id: `manual-${Date.now()}`,
      english_sentence: manualEnglish.trim(),
      vietnamese_translation: manualVietnamese.trim(),
      ipa: manualIpa.trim() || "/.../",
      vocabulary: [],
      grammar_explanation: "Câu do giáo viên tự bổ sung cho bài học.",
      sentence_pattern: "Câu tự biên soạn",
      usage_context: "Áp dụng trực tiếp trên lớp",
      teaching_context: "Bổ sung theo nhu cầu thực tế của giáo viên",
      level: manualLevel,
      difficulty: manualLevel === "CORE" ? "easy" : "medium",
      tags: ["tự thêm", manualLevel],
      source_lesson: generation.analysis.lesson_title,
      source_reference: "Giáo viên tự thêm",
      example: manualEnglish.trim(),
      teacher_note: manualNote.trim() || "Đọc chậm và rõ từ khóa chính.",
      confidence: 1,
      source_relevance: 1,
      is_favorite: true,
    };

    onChangeItems([newItem, ...items]);
    setManualEnglish("");
    setManualVietnamese("");
    setManualIpa("");
    setManualNote("");
    setAddingManual(false);
  };

  return (
    <div className="space-y-6">
      {/* Honest Demo vs Real AI notice */}
      {generation.notice ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
          <p className="font-semibold">
            Chế độ Demo minh họa (Chưa cấu hình AI API key)
          </p>
          <p className="mt-1">{generation.notice}</p>
        </div>
      ) : null}

      {saveError ? <ErrorBanner title={saveError} /> : null}

      {savedLessonHref ? (
        <SuccessBanner
          title={`Đã lưu ${items.length} câu vào bài học thành công!`}
          description="Toàn bộ các câu đã chỉnh sửa đã được đồng bộ sang Khu vực học tập và lưu bền vững."
          action={
            <Button asChild size="sm">
              <Link href={savedLessonHref}>
                Học ngay trên /learning
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
        />
      ) : null}

      {/* Document Analysis & Quality Control Summary */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">
                Phân tích bài học: {generation.analysis.lesson_title}
              </CardTitle>
              <Badge variant={generation.mode === "ai" ? "success" : "warning"}>
                {generation.mode === "ai"
                  ? `AI thật (${generation.provider} • ${generation.model})`
                  : "Demo minh họa"}
              </Badge>
            </div>
            <CardDescription>{generation.analysis.english_title}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-500">
                Kiến thức trọng tâm
              </p>
              <ul className="mt-1.5 space-y-1 text-slate-700">
                {generation.analysis.core_concepts.map((c) => (
                  <li key={c} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            {generation.analysis.key_terms.length > 0 ? (
              <div>
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Thuật ngữ chuyên môn phát hiện
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {generation.analysis.key_terms.map((t) => (
                    <Badge key={t.term} variant="outline">
                      {t.term} — {t.vietnamese}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Kiểm soát chất lượng (Quality Control)
            </CardTitle>
            <CardDescription>
              Đánh giá độ tự nhiên, độ liên quan tài liệu và loại câu trùng
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-blue-50/70 p-2.5">
                <p className="text-lg font-bold text-blue-700">{items.length}</p>
                <p className="text-[11px] text-slate-600">Câu hợp lệ</p>
              </div>
              <div className="rounded-xl bg-emerald-50/70 p-2.5">
                <p className="text-lg font-bold text-emerald-700">
                  {Math.round(generation.qualityReport.averageConfidence * 100)}%
                </p>
                <p className="text-[11px] text-slate-600">Confidence</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2.5">
                <p className="text-lg font-bold text-slate-800">
                  {Math.round(
                    generation.qualityReport.averageSourceRelevance * 100
                  )}
                  %
                </p>
                <p className="text-[11px] text-slate-600">Bám nguồn</p>
              </div>
            </div>

            <ul className="space-y-1 text-xs text-slate-600">
              {generation.qualityReport.passedChecks.map((check) => (
                <li key={check} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{check}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Review Toolbar: Tabs + Add Manual + Generate More + Save Lesson */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "ALL", label: `Tất cả (${countsByLevel.ALL})` },
                { id: "CORE", label: `CORE (${countsByLevel.CORE})` },
                { id: "EXPANSION_1", label: `EXP 1 (${countsByLevel.EXPANSION_1})` },
                { id: "EXPANSION_2", label: `EXP 2 (${countsByLevel.EXPANSION_2})` },
                { id: "EXPANSION_3", label: `EXP 3 (${countsByLevel.EXPANSION_3})` },
                { id: "FAVORITES", label: `Yêu thích (${countsByLevel.FAVORITES})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    filterTab === tab.id
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-200"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddingManual((prev) => !prev)}
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm câu thủ công
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={saving || items.length === 0 || !lessonId}
                onClick={() => void onSaveLesson()}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Lưu bài học ({items.length} câu)
              </Button>
            </div>
          </div>

          {/* Generate more sentences inline control */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs font-medium text-slate-600">
              Cần bổ sung thêm câu cho một cấp độ cụ thể?
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Chọn cấp độ tạo thêm"
                value={moreLevel}
                onChange={(e) => setMoreLevel(e.target.value as LearningLevel)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
              >
                {LEARNING_LEVEL_ORDER.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {LEARNING_LEVELS[lvl].label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Số câu tạo thêm"
                value={moreCount}
                onChange={(e) => setMoreCount(Number(e.target.value))}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
              >
                {[1, 2, 3, 5].map((n) => (
                  <option key={n} value={n}>
                    +{n} câu
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8"
                disabled={generatingMore}
                onClick={() => void onGenerateMore(moreLevel, moreCount)}
              >
                {generatingMore ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Tạo thêm câu
              </Button>
            </div>
          </div>

          {/* Manual Add Sentence Form */}
          {addingManual ? (
            <form
              onSubmit={handleAddManualSubmit}
              className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-blue-800">
                  Thêm câu mới thủ công
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setAddingManual(false)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input
                  value={manualEnglish}
                  onChange={(e) => setManualEnglish(e.target.value)}
                  placeholder="Câu tiếng Anh *"
                  className="sm:col-span-2"
                  required
                />
                <select
                  value={manualLevel}
                  onChange={(e) =>
                    setManualLevel(e.target.value as LearningLevel)
                  }
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  {LEARNING_LEVEL_ORDER.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {LEARNING_LEVELS[lvl].label}
                    </option>
                  ))}
                </select>
                <Input
                  value={manualVietnamese}
                  onChange={(e) => setManualVietnamese(e.target.value)}
                  placeholder="Nghĩa tiếng Việt *"
                  className="sm:col-span-2"
                  required
                />
                <Input
                  value={manualIpa}
                  onChange={(e) => setManualIpa(e.target.value)}
                  placeholder="Phiên âm IPA (tùy chọn)"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Input
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="Ghi chú đứng lớp cho giáo viên (tùy chọn)"
                />
                <Button type="submit" size="sm" className="shrink-0">
                  <Plus className="h-3.5 w-3.5" />
                  Thêm vào danh sách
                </Button>
              </div>
            </form>
          ) : null}
        </CardContent>
      </Card>

      {/* Review Learning Items List */}
      <div className="space-y-3">
        {filteredItems.map((item, idx) => {
          const isEditing = editingId === item.id;
          const isExpanded = Boolean(expandedIds[item.id]);
          const isRegenerating = regeneratingId === item.id;
          const levelMeta = LEARNING_LEVELS[item.level];

          return (
            <Card
              key={item.id}
              className={cn(
                "transition-colors",
                item.is_favorite && "border-blue-200 bg-blue-50/15"
              )}
            >
              <CardContent className="space-y-3 p-4 sm:p-5">
                {/* Top Meta & Quick Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <Badge variant={levelMeta.badgeVariant}>
                      {levelMeta.label}
                    </Badge>
                    <Badge variant="outline">
                      Tin cậy {Math.round(item.confidence * 100)}%
                    </Badge>
                    <Badge variant="outline">
                      Bám nguồn {Math.round(item.source_relevance * 100)}%
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {/* Move item to another level */}
                    <select
                      aria-label="Chuyển cấp độ câu"
                      value={item.level}
                      onChange={(e) =>
                        handleChangeLevel(
                          item.id,
                          e.target.value as LearningLevel
                        )
                      }
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                    >
                      {LEARNING_LEVEL_ORDER.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          Chuyển: {LEARNING_LEVELS[lvl].shortLabel}
                        </option>
                      ))}
                    </select>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() =>
                        speakEnglishText(item.english_sentence, { rate: 0.9 })
                      }
                      aria-label="Nghe câu tiếng Anh"
                    >
                      <Volume2 className="h-4 w-4 text-blue-600" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleToggleFavorite(item.id)}
                      aria-label="Đánh dấu yêu thích"
                    >
                      <Star
                        className={cn(
                          "h-4 w-4",
                          item.is_favorite
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-400"
                        )}
                      />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:text-blue-600"
                      onClick={() => startEditing(item)}
                      aria-label="Chỉnh sửa câu"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:text-blue-600"
                      disabled={isRegenerating}
                      onClick={() => void onRegenerateItem(item)}
                      aria-label="Tạo lại câu này"
                      title="Tạo lại câu này"
                    >
                      <RefreshCw
                        className={cn(
                          "h-3.5 w-3.5",
                          isRegenerating && "animate-spin text-blue-600"
                        )}
                      />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-400 hover:text-red-600"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Xóa câu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Inline Edit Form or Display */}
                {isEditing && editDraft ? (
                  <div className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/40 p-3.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600">
                        Câu tiếng Anh
                      </label>
                      <Input
                        value={editDraft.english_sentence}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            english_sentence: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600">
                        Dịch tiếng Việt
                      </label>
                      <Input
                        value={editDraft.vietnamese_translation}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            vietnamese_translation: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        value={editDraft.ipa}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, ipa: e.target.value })
                        }
                        placeholder="Phiên âm IPA"
                      />
                      <Input
                        value={editDraft.teacher_note}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            teacher_note: e.target.value,
                          })
                        }
                        placeholder="Ghi chú giáo viên"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                      >
                        Hủy
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => commitEdit(item.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Cập nhật câu
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-base font-bold leading-relaxed text-slate-900 sm:text-lg">
                      {item.english_sentence}
                    </p>
                    {item.ipa ? (
                      <p className="mt-0.5 text-xs font-medium text-blue-600">
                        {item.ipa}
                      </p>
                    ) : null}
                    <p className="mt-1.5 text-sm text-slate-700">
                      {item.vietnamese_translation}
                    </p>
                  </div>
                )}

                {/* Expandable Full Learning Item Details */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <div className="flex flex-wrap gap-1.5">
                    {item.sentence_pattern ? (
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                        Mẫu: {item.sentence_pattern}
                      </span>
                    ) : null}
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({
                        ...prev,
                        [item.id]: !prev[item.id],
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {isExpanded ? (
                      <>
                        Thu gọn chi tiết
                        <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Từ vựng & ngữ pháp
                        <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {isExpanded ? (
                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="font-semibold text-slate-700">
                          Giải thích ngữ pháp
                        </p>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          {item.grammar_explanation}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">
                          Ngữ cảnh sử dụng & đứng lớp
                        </p>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          {item.usage_context} — {item.teaching_context}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">
                          Ví dụ mở rộng
                        </p>
                        <p className="mt-0.5 italic text-slate-700">
                          “{item.example}”
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-700">
                          Ghi chú giáo viên
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          {item.teacher_note}
                        </p>
                      </div>
                    </div>

                    {item.vocabulary.length > 0 ? (
                      <div>
                        <p className="font-semibold text-slate-700">
                          Từ vựng chi tiết ({item.vocabulary.length})
                        </p>
                        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                          {item.vocabulary.map((v) => (
                            <div
                              key={v.word}
                              className="rounded-lg border border-slate-200 bg-white p-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-900">
                                  {v.word}{" "}
                                  <span className="font-normal text-slate-400">
                                    ({v.word_type})
                                  </span>
                                </span>
                                <span className="text-[11px] text-blue-600">
                                  {v.ipa}
                                </span>
                              </div>
                              <p className="mt-0.5 text-slate-700">
                                {v.vietnamese_meaning}
                              </p>
                              {v.example ? (
                                <p className="mt-0.5 text-[11px] italic text-slate-500">
                                  VD: {v.example}
                                </p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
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
