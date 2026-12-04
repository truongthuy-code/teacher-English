"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Languages,
  Lightbulb,
  Mic,
  MicOff,
  Send,
  Sparkles,
  StickyNote,
  Volume2,
} from "lucide-react";
import { AudioPlayerBar } from "@/components/learning/room/audio-player-bar";
import {
  evaluateEnglishAttempt,
  formatStudyDuration,
  SENTENCE_STATUS_META,
  type AttemptEvaluation,
} from "@/components/learning/room/learning-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn, LEARNING_LEVELS } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type {
  LearningMode,
  SentenceItem,
  SentenceProgressRecord,
} from "@/types";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface SentenceCardProps {
  sentence: SentenceItem;
  progress: SentenceProgressRecord;
  mode: LearningMode;
  sentenceIndex: number;
  totalSentences: number;
  preferredLang: string;
  preferredRate: number;
  showVietnamese: boolean;
  showIpa: boolean;
  showVocabulary: boolean;
  showGrammar: boolean;
  onToggleVietnamese: () => void;
  onToggleIpa: () => void;
  onToggleVocabulary: () => void;
  onToggleGrammar: () => void;
  onToggleAllDetails: () => void;
  onRecordPractice: (isCorrect: boolean) => void;
  onSavePersonalNote: (note: string) => void;
}

export function SentenceCard({
  sentence,
  progress,
  mode,
  sentenceIndex,
  totalSentences,
  preferredLang,
  preferredRate,
  showVietnamese,
  showIpa,
  showVocabulary,
  showGrammar,
  onToggleVietnamese,
  onToggleIpa,
  onToggleVocabulary,
  onToggleGrammar,
  onToggleAllDetails,
  onRecordPractice,
  onSavePersonalNote,
}: SentenceCardProps) {
  const levelMeta = LEARNING_LEVELS[sentence.level];
  const statusMeta = SENTENCE_STATUS_META[progress.status];

  // Mode-specific interactive state (reset whenever sentence or mode changes)
  const [revealedEnglish, setRevealedEnglish] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<AttemptEvaluation | null>(null);
  const [hasRecordedAttempt, setHasRecordedAttempt] = useState(false);

  // Speaking mode speech recognition state
  const [speechRecognitionSupported, setSpeechRecognitionSupported] =
    useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState("");
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Notes section
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [noteDraft, setNoteDraft] = useState(progress.personalNote);
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  useEffect(() => {
    setSpeechRecognitionSupported(Boolean(getSpeechRecognitionCtor()));
  }, []);

  useEffect(() => {
    setRevealedEnglish(false);
    setTypedAnswer("");
    setEvaluation(null);
    setHasRecordedAttempt(false);
    setSpokenTranscript("");
    setMicMessage(null);
    setIsListeningMic(false);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  }, [sentence.id, mode]);

  useEffect(() => {
    setNoteDraft(progress.personalNote);
    setNoteSavedToast(false);
  }, [sentence.id, progress.personalNote]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const isEnglishHidden =
    (mode === "listening" || mode === "vi-to-en") && !revealedEnglish;
  const allDetailsVisible =
    showVietnamese && showIpa && showVocabulary && showGrammar;

  const handleCheckTypedAnswer = () => {
    const result = evaluateEnglishAttempt(typedAnswer, sentence.english);
    setEvaluation(result);
    if (!hasRecordedAttempt && typedAnswer.trim().length > 0) {
      onRecordPractice(result.passed);
      setHasRecordedAttempt(true);
    }
    if (result.passed) {
      setRevealedEnglish(true);
    }
  };

  const handleStartMic = (target: "speaking" | "vi-to-en") => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicMessage(
        "Trình duyệt này chưa hỗ trợ nhận diện giọng nói (Web Speech Recognition). Bạn vẫn có thể luyện đọc theo audio mẫu và tự đánh giá bên dưới."
      );
      return;
    }

    if (isListeningMic) {
      recognitionRef.current?.stop();
      setIsListeningMic(false);
      return;
    }

    try {
      audioService.stop();
      setMicMessage(null);
      const rec = new Ctor();
      rec.lang = preferredLang || "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        if (!transcript) return;
        setSpokenTranscript(transcript);
        if (target === "vi-to-en") {
          setTypedAnswer(transcript);
        }
        const result = evaluateEnglishAttempt(transcript, sentence.english);
        setEvaluation(result);
        onRecordPractice(result.passed);
        setHasRecordedAttempt(true);
        if (result.passed && target === "vi-to-en") {
          setRevealedEnglish(true);
        }
      };

      rec.onerror = () => {
        setIsListeningMic(false);
        setMicMessage(
          "Không thu được giọng nói hoặc micro chưa được cấp quyền. Hãy kiểm tra quyền micro hoặc tự đánh giá bên dưới."
        );
      };

      rec.onend = () => {
        setIsListeningMic(false);
      };

      recognitionRef.current = rec;
      setIsListeningMic(true);
      rec.start();
    } catch {
      setIsListeningMic(false);
      setMicMessage("Không thể khởi động micro trên trình duyệt này.");
    }
  };

  const handleSaveNote = () => {
    onSavePersonalNote(noteDraft.trim());
    setNoteSavedToast(true);
    window.setTimeout(() => setNoteSavedToast(false), 2000);
  };

  const usageText = sentence.usageContext || sentence.teachingContext;

  return (
    <Card className="border-blue-100/90 shadow-sm">
      <CardContent className="space-y-5 p-4 sm:p-6">
        {/* Card top bar: Level + Index + Status + Compact Progress Stats */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={levelMeta.badgeVariant}>{levelMeta.label}</Badge>
            <span className="text-xs font-semibold text-slate-600">
              Câu {sentenceIndex + 1} / {totalSentences}
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                statusMeta.badgeClass
              )}
            >
              {statusMeta.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
            <span>Học: {progress.studyCount} lần</span>
            <span>Đúng: {progress.correctCount}</span>
            <span>Thời gian: {formatStudyDuration(progress.studyTimeSeconds)}</span>
          </div>
        </div>

        {/* === PRIMARY SENTENCE AREA (Adapts to the 5 Learning Modes) === */}
        {mode === "vi-to-en" ? (
          <div className="space-y-4 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 sm:p-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Chế độ Việt → Anh • Hãy diễn đạt câu này bằng tiếng Anh
              </p>
              <p className="text-lg font-bold leading-relaxed text-slate-900 sm:text-2xl">
                {sentence.vietnamese}
              </p>
            </div>

            {/* Type or speak English response */}
            <div className="space-y-2.5">
              <label htmlFor="vi-to-en-input" className="sr-only">
                Nhập câu tiếng Anh của bạn
              </label>
              <textarea
                id="vi-to-en-input"
                rows={2}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="Gõ câu tiếng Anh của bạn vào đây (hoặc bấm Micro để nói)..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="default"
                  onClick={handleCheckTypedAnswer}
                  disabled={typedAnswer.trim().length === 0}
                  className="h-10"
                >
                  <Send className="h-4 w-4" />
                  Kiểm tra đáp án
                </Button>
                {speechRecognitionSupported ? (
                  <Button
                    type="button"
                    variant={isListeningMic ? "destructive" : "outline"}
                    size="default"
                    onClick={() => handleStartMic("vi-to-en")}
                    className="h-10 bg-white"
                  >
                    {isListeningMic ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        Đang nghe... (Dừng)
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 text-blue-600" />
                        Nói câu tiếng Anh
                      </>
                    )}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="default"
                  onClick={() => setRevealedEnglish((prev) => !prev)}
                  className="h-10 text-blue-700"
                >
                  {revealedEnglish ? (
                    <>
                      <EyeOff className="h-4 w-4" />
                      Ẩn đáp án mẫu
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" />
                      Xem đáp án mẫu
                    </>
                  )}
                </Button>
              </div>
            </div>

            {revealedEnglish ? (
              <div className="rounded-xl border border-emerald-200 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                  Câu tiếng Anh mẫu
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
                  {sentence.english}
                </p>
                {showIpa ? (
                  <p className="mt-1.5 text-sm font-medium text-blue-600">
                    {sentence.phoneticHint}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : mode === "listening" ? (
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-6">
            {isEnglishHidden ? (
              <div className="space-y-3 text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Chế độ Luyện nghe • Câu tiếng Anh đang được ẩn
                </p>
                <p className="text-sm text-slate-600">
                  Hãy bấm <strong>Nghe phát âm</strong> hoặc{" "}
                  <strong>Nghe chậm (0.7x)</strong> bên dưới, nghe kỹ rồi đoán hoặc gõ lại câu bạn nghe được.
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Đáp án câu tiếng Anh
                </p>
                <p className="mt-1.5 text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
                  {sentence.english}
                </p>
                {showIpa ? (
                  <p className="mt-1.5 text-sm font-medium text-blue-600">
                    {sentence.phoneticHint}
                  </p>
                ) : null}
              </div>
            )}

            {/* Listening dictation check */}
            <div className="space-y-2.5 pt-1">
              <label htmlFor="listening-input" className="sr-only">
                Gõ lại câu tiếng Anh bạn nghe được
              </label>
              <input
                id="listening-input"
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && typedAnswer.trim()) {
                    handleCheckTypedAnswer();
                  }
                }}
                placeholder="Gõ những gì bạn nghe được (không bắt buộc)..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="default"
                  onClick={handleCheckTypedAnswer}
                  disabled={typedAnswer.trim().length === 0}
                  className="h-10"
                >
                  <Check className="h-4 w-4" />
                  Kiểm tra câu nghe
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={() => setRevealedEnglish((prev) => !prev)}
                  className="h-10 bg-white"
                >
                  {revealedEnglish ? (
                    <>
                      <EyeOff className="h-4 w-4" />
                      Ẩn lại câu tiếng Anh
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 text-blue-600" />
                      Hiện câu tiếng Anh
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* Study, Speaking, and Review modes show the English sentence clearly */
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:p-6">
            <p className="text-xl font-bold leading-relaxed tracking-tight text-slate-900 sm:text-2xl">
              {sentence.english}
            </p>

            {showIpa ? (
              <p className="mt-2 text-sm font-medium text-blue-600">
                {sentence.phoneticHint}
              </p>
            ) : null}

            {showVietnamese ? (
              <p className="mt-3.5 border-t border-slate-200/80 pt-3.5 text-base leading-relaxed text-slate-700">
                {sentence.vietnamese}
              </p>
            ) : null}
          </div>
        )}

        {/* Evaluation Feedback Banner (Listening / Speaking / Vi-to-En) */}
        {evaluation ? (
          <div
            className={cn(
              "rounded-xl border p-3.5 text-sm",
              evaluation.passed
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                : "border-amber-200 bg-amber-50/70 text-amber-950"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{evaluation.feedback}</span>
              <Badge variant={evaluation.passed ? "success" : "warning"}>
                Độ khớp: {evaluation.score}%
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {evaluation.wordMatches.map((wm, idx) => (
                <span
                  key={`${wm.word}-${idx}`}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-xs font-medium",
                    wm.matched
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-white text-slate-500 line-through decoration-amber-400"
                  )}
                >
                  {wm.word}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {/* Audio Player Bar */}
        <AudioPlayerBar
          text={sentence.english}
          lang={preferredLang}
          defaultRate={preferredRate}
          prominent={mode === "listening" || mode === "speaking"}
        />

        {/* Speaking Mode dedicated practice box */}
        {mode === "speaking" ? (
          <div className="space-y-3 rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Luyện đọc theo câu mẫu
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Bước 1: Nghe câu mẫu (hoặc 0.7x). Bước 2: Đọc to rõ theo nhịp điệu rồi ghi nhận kết quả.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {speechRecognitionSupported ? (
                <Button
                  type="button"
                  size="lg"
                  variant={isListeningMic ? "destructive" : "default"}
                  onClick={() => handleStartMic("speaking")}
                  className="h-11"
                >
                  {isListeningMic ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Đang nghe... (Bấm để dừng)
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      Bắt đầu đọc (Micro)
                    </>
                  )}
                </Button>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  onRecordPractice(true);
                  setHasRecordedAttempt(true);
                  setMicMessage("Đã ghi nhận 1 lần luyện đọc đạt yêu cầu.");
                }}
                className="h-11 border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Tôi đã đọc trôi chảy
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  onRecordPractice(false);
                  setHasRecordedAttempt(true);
                  setMicMessage(
                    "Đã ghi nhận cần luyện thêm — hãy nghe chậm 0.7x và đọc lại."
                  );
                }}
                className="h-11 bg-white text-slate-700"
              >
                Cần luyện thêm
              </Button>
            </div>

            {spokenTranscript ? (
              <p className="rounded-lg bg-white px-3 py-2 text-xs text-slate-700">
                <span className="font-semibold text-blue-700">
                  Hệ thống nghe được:
                </span>{" "}
                “{spokenTranscript}”
              </p>
            ) : null}

            {micMessage ? (
              <p className="text-xs font-medium text-slate-600">{micMessage}</p>
            ) : null}
          </div>
        ) : null}

        {/* === PROGRESSIVE DISCLOSURE TOGGLE CHIPS (Hidden by default to keep card uncluttered) === */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Bật / tắt hỗ trợ học tập
            </p>
            <button
              type="button"
              onClick={onToggleAllDetails}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              {allDetailsVisible ? "Thu gọn tất cả" : "Hiện tất cả chi tiết"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {mode !== "vi-to-en" ? (
              <ToggleChip
                active={showVietnamese}
                onClick={onToggleVietnamese}
                icon={Languages}
                label="Nghĩa tiếng Việt"
              />
            ) : null}
            <ToggleChip
              active={showIpa}
              onClick={onToggleIpa}
              icon={Sparkles}
              label="Phiên âm IPA"
            />
            <ToggleChip
              active={showVocabulary}
              onClick={onToggleVocabulary}
              icon={BookOpen}
              label={`Từ vựng (${sentence.keyVocabulary.length})`}
            />
            <ToggleChip
              active={showGrammar}
              onClick={onToggleGrammar}
              icon={Lightbulb}
              label="Giải thích ngữ pháp"
            />
            <ToggleChip
              active={showNotesPanel}
              onClick={() => setShowNotesPanel((prev) => !prev)}
              icon={StickyNote}
              label={
                progress.personalNote.trim() ? "Ghi chú (Đã có)" : "Ghi chú"
              }
            />
          </div>

          {/* Vietnamese meaning when toggled in Listening mode */}
          {mode === "listening" && showVietnamese ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                Gợi ý nghĩa tiếng Việt
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {sentence.vietnamese}
              </p>
            </div>
          ) : null}

          {/* Vocabulary Section (when toggled ON) */}
          {showVocabulary ? (
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Từ vựng trọng tâm (nhấn để nghe từng từ)
              </p>
              {sentence.keyVocabulary.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Câu này chưa có danh sách từ vựng tách riêng.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {sentence.keyVocabulary.map((vocab) => (
                    <button
                      key={vocab.word}
                      type="button"
                      onClick={() =>
                        audioService.play(vocab.word, {
                          lang: preferredLang,
                          rate: 0.85,
                        })
                      }
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {vocab.word}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            ({vocab.partOfSpeech})
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {vocab.meaning}
                        </p>
                        {vocab.example ? (
                          <p className="mt-1 text-[11px] italic text-slate-500">
                            VD: {vocab.example}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                        <span className="text-[11px] font-medium text-blue-600">
                          {vocab.phonetic}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* Grammar + Sentence Pattern + Usage Context (when toggled ON) */}
          {showGrammar ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Lightbulb className="h-3.5 w-3.5 text-blue-600" />
                  Giải thích ngữ pháp
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {sentence.grammarTip}
                </p>
                {sentence.sentencePattern ? (
                  <div className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Cấu trúc mẫu câu (Sentence pattern)
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-blue-700">
                      {sentence.sentencePattern}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                  <FileText className="h-3.5 w-3.5 text-blue-600" />
                  Ngữ cảnh sử dụng (Usage context)
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {usageText}
                </p>
                {sentence.example ? (
                  <p className="mt-2.5 border-t border-blue-100 pt-2 text-xs italic text-slate-600">
                    Ví dụ tương tự: {sentence.example}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Notes Section (Teacher tip + Editable Personal Note persisted across reload) */}
          {showNotesPanel ? (
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              {sentence.teacherNote ? (
                <div className="rounded-lg border border-blue-100 bg-white px-3 py-2.5 text-xs text-slate-700">
                  <span className="font-semibold text-blue-700">
                    Lưu ý phát âm & đứng lớp:
                  </span>{" "}
                  {sentence.teacherNote}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label
                  htmlFor="sentence-personal-note"
                  className="text-xs font-semibold text-slate-700"
                >
                  Ghi chú cá nhân của bạn (tự lưu cho câu này)
                </label>
                <textarea
                  id="sentence-personal-note"
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Ví dụ: Dùng ở hoạt động khởi động lớp 11A2, chú ý nhấn trọng âm..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-emerald-700">
                    {noteSavedToast ? "✓ Đã lưu ghi chú" : ""}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSaveNote}
                    className="h-8 bg-white text-xs"
                  >
                    Lưu ghi chú
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

interface ToggleChipProps {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

function ToggleChip({ active, onClick, icon: Icon, label }: ToggleChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
        active
          ? "border-blue-600 bg-blue-50 text-blue-700 shadow-sm"
          : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-slate-50"
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}
