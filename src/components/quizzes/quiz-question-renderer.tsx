"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Headphones,
  RotateCcw,
  Send,
  Turtle,
  Volume2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SuccessBanner } from "@/components/ui/state-banner";
import { cn, LEARNING_LEVELS } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import {
  gradeQuizQuestion,
  QUIZ_TYPE_META,
} from "@/services/quiz/quiz-generator";
import type { GeneratedQuizQuestion, QuizAnswerRecord } from "@/types";

interface QuizQuestionRendererProps {
  question: GeneratedQuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  preferredLang: string;
  onAnswered: (record: QuizAnswerRecord) => void;
  onNext: () => void;
  isLastQuestion: boolean;
}

export function QuizQuestionRenderer({
  question,
  questionIndex,
  totalQuestions,
  preferredLang,
  onAnswered,
  onNext,
  isLastQuestion,
}: QuizQuestionRendererProps) {
  const [submittedRecord, setSubmittedRecord] =
    useState<QuizAnswerRecord | null>(null);
  const [feedbackText, setFeedbackText] = useState<string>("");

  // Per-type interactive inputs
  const [selectedChoice, setSelectedChoice] = useState<string>("");
  const [textInput, setTextInput] = useState<string>("");
  const [orderedIndices, setOrderedIndices] = useState<number[]>([]);

  // Vocabulary matching state
  const [selectedLeftWord, setSelectedLeftWord] = useState<string | null>(null);
  const [matchedPairsMap, setMatchedPairsMap] = useState<Record<string, string>>(
    {}
  );

  // Stable shuffled right column for vocabulary matching
  const shuffledMeanings = useMemo(() => {
    if (!question.matchingPairs) return [];
    return [...question.matchingPairs]
      .map((p) => p.meaning)
      .sort((a, b) => a.localeCompare(b));
  }, [question.matchingPairs]);

  useEffect(() => {
    audioService.stop();
    setSubmittedRecord(null);
    setFeedbackText("");
    setSelectedChoice("");
    setTextInput("");
    setOrderedIndices([]);
    setSelectedLeftWord(null);
    setMatchedPairsMap({});
  }, [question.id]);

  const submitAnswer = (rawUserAnswer: string) => {
    if (submittedRecord) return;
    const grade = gradeQuizQuestion(question, rawUserAnswer);
    const record: QuizAnswerRecord = {
      questionId: question.id,
      questionType: question.type,
      sourceSentenceId: question.sourceSentenceId,
      lessonId: question.lessonId,
      promptVietnamese: question.promptVietnamese,
      promptEnglish: question.promptEnglish ?? question.blankSentence,
      userAnswer: rawUserAnswer,
      correctAnswer: question.correctAnswer,
      isCorrect: grade.isCorrect,
      scorePercent: grade.scorePercent,
      explanation: question.explanation,
    };
    setSubmittedRecord(record);
    setFeedbackText(grade.feedback);
    onAnswered(record);
  };

  const handleSelectOption = (option: string) => {
    if (submittedRecord) return;
    setSelectedChoice(option);
    submitAnswer(option);
  };

  const handleToggleToken = (tokenIdx: number) => {
    if (submittedRecord) return;
    setOrderedIndices((prev) =>
      prev.includes(tokenIdx)
        ? prev.filter((idx) => idx !== tokenIdx)
        : [...prev, tokenIdx]
    );
  };

  const handlePairRightMeaning = (meaning: string) => {
    if (submittedRecord || !selectedLeftWord) return;
    setMatchedPairsMap((prev) => {
      const next = { ...prev };
      // Ensure 1-to-1 pairing
      for (const [k, v] of Object.entries(next)) {
        if (v === meaning) delete next[k];
      }
      next[selectedLeftWord] = meaning;
      return next;
    });
    setSelectedLeftWord(null);
  };

  const handleSubmitMatching = () => {
    if (!question.matchingPairs) return;
    const serialized = question.matchingPairs
      .map((p) => `${p.word} = ${matchedPairsMap[p.word] ?? ""}`)
      .join(" | ");
    submitAnswer(serialized);
  };

  const playQuestionAudio = (slow = false) => {
    if (!question.audioText) return;
    if (slow) {
      audioService.playSlow(question.audioText, { lang: preferredLang });
    } else {
      audioService.playNormal(question.audioText, { lang: preferredLang });
    }
  };

  const assembledSentence =
    question.shuffledTokens
      ? orderedIndices.map((idx) => question.shuffledTokens![idx]).join(" ")
      : "";

  const allPairsSelected =
    Boolean(question.matchingPairs) &&
    Object.keys(matchedPairsMap).length === (question.matchingPairs?.length ?? 0);

  return (
    <Card className="border-blue-100 shadow-sm">
      <CardContent className="space-y-5 p-5 sm:p-7">
        {/* Header strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={LEARNING_LEVELS[question.level].badgeVariant}>
              {LEARNING_LEVELS[question.level].label}
            </Badge>
            <Badge variant="outline">{question.subjectName}</Badge>
            <Badge variant="core">{QUIZ_TYPE_META[question.type].shortLabel}</Badge>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Câu {questionIndex + 1} / {totalQuestions}
          </span>
        </div>

        {/* Prompt */}
        <div className="space-y-3">
          <h3 className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
            {question.promptVietnamese}
          </h3>

          {question.type === "multiple_choice" && question.promptEnglish ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3.5">
              <p className="text-base font-bold text-blue-950 sm:text-lg">
                {question.promptEnglish}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => playQuestionAudio(false)}
                className="bg-white"
              >
                <Volume2 className="h-4 w-4 text-blue-600" />
                Nghe
              </Button>
            </div>
          ) : null}

          {question.type === "translation" && question.promptEnglish ? (
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3.5">
              <p className="text-base font-bold text-slate-900 sm:text-lg">
                “{question.promptEnglish}”
              </p>
            </div>
          ) : null}

          {question.type === "listening" ? (
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white">
                <Headphones className="h-5 w-5" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="default"
                  onClick={() => playQuestionAudio(false)}
                >
                  <Volume2 className="h-4 w-4" />
                  Nghe câu hỏi (1.0x)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={() => playQuestionAudio(true)}
                  className="bg-white"
                >
                  <Turtle className="h-4 w-4 text-blue-600" />
                  Nghe chậm (0.7x)
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        {/* === INTERACTIVE AREA PER QUESTION TYPE === */}
        {(question.type === "multiple_choice" ||
          question.type === "listening") &&
        question.options ? (
          <div className="space-y-2.5">
            {question.options.map((opt) => {
              const isSelected = selectedChoice === opt;
              const isCorrect = opt === question.correctAnswer;
              const revealed = Boolean(submittedRecord);

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleSelectOption(opt)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition-all",
                    !revealed &&
                      "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40",
                    revealed &&
                      isCorrect &&
                      "border-emerald-300 bg-emerald-50 text-emerald-950",
                    revealed &&
                      isSelected &&
                      !isCorrect &&
                      "border-rose-300 bg-rose-50 text-rose-900",
                    revealed &&
                      !isSelected &&
                      !isCorrect &&
                      "border-slate-200 bg-slate-50 text-slate-400"
                  )}
                >
                  <span>{opt}</span>
                  {revealed && isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : null}
                  {revealed && isSelected && !isCorrect ? (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {question.type === "fill_blank" ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-base font-bold leading-relaxed text-slate-900 sm:text-lg">
                {question.blankSentence}
              </p>
              {question.blankHint ? (
                <p className="mt-1.5 text-xs text-blue-700">
                  {question.blankHint}
                </p>
              ) : null}
            </div>

            {question.wordBank && question.wordBank.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500">
                  Gợi ý nhanh (nhấn để điền hoặc tự gõ):
                </p>
                <div className="flex flex-wrap gap-2">
                  {question.wordBank.map((word) => (
                    <button
                      key={word}
                      type="button"
                      disabled={Boolean(submittedRecord)}
                      onClick={() => setTextInput(word)}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                        textInput.toLowerCase() === word.toLowerCase()
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                      )}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={textInput}
                disabled={Boolean(submittedRecord)}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && textInput.trim() && !submittedRecord) {
                    submitAnswer(textInput);
                  }
                }}
                placeholder="Nhập từ còn thiếu..."
                className="h-11"
              />
              {!submittedRecord ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={!textInput.trim()}
                  onClick={() => submitAnswer(textInput)}
                  className="h-11 shrink-0"
                >
                  <Send className="h-4 w-4" />
                  Kiểm tra
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {question.type === "sentence_ordering" && question.shuffledTokens ? (
          <div className="space-y-4">
            {/* Answer construction tray */}
            <div className="min-h-[68px] rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/30 p-3">
              {orderedIndices.length === 0 ? (
                <p className="py-2 text-center text-xs text-slate-400">
                  Nhấn vào các mảnh từ bên dưới theo đúng thứ tự câu tiếng Anh...
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {orderedIndices.map((tokenIdx, pos) => (
                    <button
                      key={`placed-${tokenIdx}-${pos}`}
                      type="button"
                      disabled={Boolean(submittedRecord)}
                      onClick={() => handleToggleToken(tokenIdx)}
                      className="rounded-lg border border-blue-500 bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm"
                    >
                      {question.shuffledTokens![tokenIdx]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Available shuffled tokens */}
            <div className="flex flex-wrap gap-2">
              {question.shuffledTokens.map((token, idx) => {
                const used = orderedIndices.includes(idx);
                return (
                  <button
                    key={`bank-${token}-${idx}`}
                    type="button"
                    disabled={used || Boolean(submittedRecord)}
                    onClick={() => handleToggleToken(idx)}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm font-semibold transition-all",
                      used
                        ? "border-slate-100 bg-slate-100 text-slate-300"
                        : "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/50"
                    )}
                  >
                    {token}
                  </button>
                );
              })}
            </div>

            {!submittedRecord ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  disabled={orderedIndices.length !== question.shuffledTokens.length}
                  onClick={() => submitAnswer(assembledSentence)}
                >
                  <Send className="h-4 w-4" />
                  Kiểm tra trật tự câu
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={orderedIndices.length === 0}
                  onClick={() => setOrderedIndices([])}
                >
                  <RotateCcw className="h-4 w-4" />
                  Xếp lại
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {question.type === "translation" ? (
          <div className="space-y-3">
            <textarea
              rows={2}
              value={textInput}
              disabled={Boolean(submittedRecord)}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Gõ câu dịch tiếng Anh của bạn..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {!submittedRecord ? (
              <Button
                type="button"
                disabled={!textInput.trim()}
                onClick={() => submitAnswer(textInput)}
              >
                <Send className="h-4 w-4" />
                Chấm câu dịch
              </Button>
            ) : null}
          </div>
        ) : null}

        {question.type === "vocabulary_matching" && question.matchingPairs ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Chọn 1 thuật ngữ tiếng Anh bên trái, sau đó chọn nghĩa tiếng Việt tương ứng bên phải để ghép cặp.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Từ tiếng Anh
                </p>
                {question.matchingPairs.map((pair) => {
                  const pairedMeaning = matchedPairsMap[pair.word];
                  const isActive = selectedLeftWord === pair.word;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      disabled={Boolean(submittedRecord)}
                      onClick={() => setSelectedLeftWord(pair.word)}
                      className={cn(
                        "flex w-full flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all",
                        isActive
                          ? "border-blue-600 bg-blue-50 ring-2 ring-blue-500/20"
                          : pairedMeaning
                            ? "border-emerald-300 bg-emerald-50/60"
                            : "border-slate-200 bg-white hover:border-blue-200"
                      )}
                    >
                      <span className="text-sm font-bold text-slate-900">
                        {pair.word}{" "}
                        <span className="text-xs font-normal text-blue-600">
                          {pair.phonetic}
                        </span>
                      </span>
                      {pairedMeaning ? (
                        <span className="mt-1 text-xs font-medium text-emerald-700">
                          → {pairedMeaning}
                        </span>
                      ) : (
                        <span className="mt-0.5 text-[11px] text-slate-400">
                          Chưa ghép
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Nghĩa tiếng Việt
                </p>
                {shuffledMeanings.map((meaning) => {
                  const assignedWord = Object.entries(matchedPairsMap).find(
                    ([, val]) => val === meaning
                  )?.[0];
                  return (
                    <button
                      key={meaning}
                      type="button"
                      disabled={Boolean(submittedRecord) || !selectedLeftWord}
                      onClick={() => handlePairRightMeaning(meaning)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-all",
                        assignedWord
                          ? "border-emerald-300 bg-emerald-50/60 text-emerald-900"
                          : selectedLeftWord
                            ? "border-blue-300 bg-white text-slate-800 hover:bg-blue-50/50"
                            : "border-slate-200 bg-slate-50/60 text-slate-600"
                      )}
                    >
                      <span>{meaning}</span>
                      {assignedWord ? (
                        <Badge variant="success" className="shrink-0 text-[10px]">
                          {assignedWord}
                        </Badge>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {!submittedRecord ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  disabled={!allPairsSelected}
                  onClick={handleSubmitMatching}
                >
                  <Send className="h-4 w-4" />
                  Kiểm tra các cặp ghép
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Object.keys(matchedPairsMap).length === 0}
                  onClick={() => {
                    setMatchedPairsMap({});
                    setSelectedLeftWord(null);
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  Ghép lại
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Answer Explanation & Next Action */}
        {submittedRecord ? (
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <SuccessBanner
              title={
                submittedRecord.isCorrect
                  ? `✓ ${feedbackText}`
                  : `✗ ${feedbackText}`
              }
              description={question.explanation}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              {question.audioText ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => playQuestionAudio(false)}
                >
                  <Volume2 className="h-4 w-4 text-blue-600" />
                  Nghe câu chuẩn
                </Button>
              ) : (
                <span />
              )}

              <Button type="button" size="lg" onClick={onNext}>
                {isLastQuestion ? "Xem báo cáo kết quả" : "Câu tiếp theo"}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
