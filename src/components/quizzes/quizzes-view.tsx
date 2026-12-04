"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  History,
  Layers,
  Play,
  Settings2,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { formatStudyDuration } from "@/components/learning/room/learning-helpers";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { QuizQuestionRenderer } from "@/components/quizzes/quiz-question-renderer";
import { QuizReportCard } from "@/components/quizzes/quiz-report-card";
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
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/state-banner";
import {
  calculatePercent,
  cn,
  LEARNING_LEVELS,
  LEARNING_LEVEL_ORDER,
} from "@/lib/utils";
import {
  ALL_QUIZ_TYPES,
  generateQuizFromLessonData,
  QUIZ_TYPE_META,
} from "@/services/quiz/quiz-generator";
import type {
  DynamicQuizQuestionType,
  GeneratedQuizQuestion,
  LearningLevel,
  QuizAnswerRecord,
  QuizAttemptRecord,
} from "@/types";

interface QuizzesViewProps {
  initialSubjectId?: string;
  initialLessonId?: string;
  initialLevel?: LearningLevel | "all";
}

function buildRecommendations(
  scorePercent: number,
  wrongAnswers: QuizAnswerRecord[],
  lessonTitle: string
): string[] {
  const recs: string[] = [];
  if (wrongAnswers.length === 0) {
    recs.push(
      `Xuất sắc! Bạn đạt 100% ở bài "${lessonTitle}". Hãy thử nâng lên cấp độ cao hơn (EXPANSION 2 / 3) hoặc thêm dạng Dịch Việt → Anh.`
    );
  } else {
    recs.push(
      `Hệ thống SM-2 đã tự động đưa ${wrongAnswers.length} câu sai vào lịch ôn sớm. Nên dành 5 phút ôn lại ngay bằng Flashcard để khắc sâu trí nhớ.`
    );
  }

  const wrongTypes = new Set(wrongAnswers.map((a) => a.questionType));
  if (wrongTypes.has("listening")) {
    recs.push(
      "Với các câu Nghe chưa chính xác, hãy vào Learning Room bật chế độ Listening + tốc độ chậm 0.7x."
    );
  }
  if (wrongTypes.has("translation") || wrongTypes.has("sentence_ordering")) {
    recs.push(
      "Nên bật mục 'Giải thích ngữ pháp & Sentence pattern' trong Learning Room để nắm chắc trật tự từ."
    );
  }
  if (scorePercent < 70) {
    recs.push(
      "Khuyến nghị ôn lại bộ câu cấp độ CORE trong 5 phút trước khi làm lại bài kiểm tra để tăng sự tự tin."
    );
  }

  return recs;
}

export function QuizzesView({
  initialSubjectId = "all",
  initialLessonId = "all",
  initialLevel = "all",
}: QuizzesViewProps) {
  const {
    teacher,
    subjects,
    lessons,
    sentences,
    quizAttempts,
    saveQuizAttempt,
  } = useDemoStore();

  // Quiz configuration state
  const [subjectId, setSubjectId] = useState<string>(initialSubjectId);
  const [lessonId, setLessonId] = useState<string>(initialLessonId);
  const [level, setLevel] = useState<LearningLevel | "all">(initialLevel);
  const [questionCount, setQuestionCount] = useState<number>(6);
  const [selectedTypes, setSelectedTypes] =
    useState<DynamicQuizQuestionType[]>([...ALL_QUIZ_TYPES]);

  // Quiz lifecycle state
  const [phase, setPhase] = useState<"setup" | "active" | "report">("setup");
  const [generatedQuestions, setGeneratedQuestions] = useState<
    GeneratedQuizQuestion[]
  >([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeReport, setActiveReport] = useState<QuizAttemptRecord | null>(
    null
  );
  const [saveStatusNote, setSaveStatusNote] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (phase !== "active") return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const filteredLessons = useMemo(() => {
    if (subjectId === "all") return lessons;
    return lessons.filter((l) => l.subjectId === subjectId);
  }, [lessons, subjectId]);

  const matchingSentenceCount = useMemo(() => {
    return sentences.filter((s) => {
      if (subjectId !== "all" && s.subjectId !== subjectId) return false;
      if (lessonId !== "all" && s.lessonId !== lessonId) return false;
      if (level !== "all" && s.level !== level) return false;
      return true;
    }).length;
  }, [sentences, subjectId, lessonId, level]);

  const toggleQuestionType = (type: DynamicQuizQuestionType) => {
    setSelectedTypes((prev) => {
      if (prev.includes(type)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== type);
      }
      return [...prev, type];
    });
  };

  const handleStartQuiz = () => {
    setConfigError(null);
    const created = generateQuizFromLessonData(
      {
        subjectId,
        lessonId,
        level,
        questionCount,
        questionTypes: selectedTypes,
      },
      sentences,
      lessons,
      subjects
    );

    if (created.length === 0) {
      setConfigError(
        "Không có câu tiếng Anh nào khớp bộ lọc hiện tại. Hãy chọn 'Tất cả cấp độ' hoặc bài học khác."
      );
      return;
    }

    setGeneratedQuestions(created);
    setCurrentIndex(0);
    setAnswers([]);
    setElapsedSeconds(0);
    setActiveReport(null);
    setSaveStatusNote(null);
    startedAtRef.current = Date.now();
    setPhase("active");
  };

  const handleAnswered = (record: QuizAnswerRecord) => {
    setAnswers((prev) => [...prev, record]);
  };

  const handleNextOrFinish = async () => {
    if (currentIndex + 1 < generatedQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    );
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const totalQuestions = generatedQuestions.length;
    const wrongCount = Math.max(0, totalQuestions - correctCount);
    const scorePercent = calculatePercent(correctCount, totalQuestions);
    const subjectObj = subjects.find((s) => s.id === subjectId);
    const lessonObj = lessons.find((l) => l.id === lessonId);
    const lessonTitle =
      lessonObj?.title ??
      (subjectObj ? `Tổng hợp môn ${subjectObj.name}` : "Tổng hợp các bài học");

    const attempt: QuizAttemptRecord = {
      id: `attempt-${Date.now()}`,
      subjectId,
      subjectName: subjectObj?.name ?? "Tất cả môn học",
      lessonId,
      lessonTitle,
      level,
      questionTypes: selectedTypes,
      totalQuestions,
      correctCount,
      wrongCount,
      scorePercent,
      durationSeconds,
      completedAt: new Date().toISOString(),
      answers,
      recommendations: buildRecommendations(
        scorePercent,
        answers.filter((a) => !a.isCorrect),
        lessonTitle
      ),
    };

    const result = await saveQuizAttempt(attempt);
    setActiveReport(attempt);
    setSaveStatusNote(
      result.mode === "supabase"
        ? "Đã lưu kết quả vào cơ sở dữ liệu Supabase (quiz_attempts, quiz_questions, quiz_answers) và cập nhật lịch ôn SM-2."
        : "Đã lưu kết quả kiểm tra thật trên trình duyệt (Chế độ Demo an toàn) và tự động cập nhật lịch ôn SM-2 + Daily Review."
    );
    setPhase("report");
  };

  const activeQuestion = generatedQuestions[currentIndex];
  const activeProgressPercent = calculatePercent(
    answers.length,
    Math.max(1, generatedQuestions.length)
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Kiểm tra kiến thức (Quiz Generator)"
        description="Tạo bài kiểm tra động từ dữ liệu bài học với 6 dạng câu hỏi, lưu kết quả thật và tự động đồng bộ lịch ôn SM-2."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/flashcards?session=daily-5m">
              <Layers className="h-4 w-4 text-blue-600" />
              Flashcards & Ôn 5 phút
            </Link>
          </Button>
        }
      />

      {phase === "setup" ? (
        <div className="space-y-6">
          {/* Quiz Configuration Card */}
          <Card className="border-blue-200/80">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-blue-600" />
                Thiết lập bài kiểm tra
              </CardTitle>
              <CardDescription>
                Chọn môn học, bài học, cấp độ, số lượng và các dạng câu hỏi muốn luyện tập
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Row 1: Subject, Lesson, Level, Count */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="quiz-subject"
                    className="text-xs font-medium text-slate-700"
                  >
                    Môn học
                  </label>
                  <select
                    id="quiz-subject"
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setLessonId("all");
                    }}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="all">Tất cả môn học</option>
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quiz-lesson"
                    className="text-xs font-medium text-slate-700"
                  >
                    Bài học
                  </label>
                  <select
                    id="quiz-lesson"
                    value={lessonId}
                    onChange={(e) => setLessonId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="all">Tất cả bài học</option>
                    {filteredLessons.map((les) => (
                      <option key={les.id} value={les.id}>
                        {les.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quiz-level"
                    className="text-xs font-medium text-slate-700"
                  >
                    Cấp độ
                  </label>
                  <select
                    id="quiz-level"
                    value={level}
                    onChange={(e) =>
                      setLevel(e.target.value as LearningLevel | "all")
                    }
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  >
                    <option value="all">Tất cả 4 cấp độ</option>
                    {LEARNING_LEVEL_ORDER.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {LEARNING_LEVELS[lvl].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="quiz-count"
                    className="text-xs font-medium text-slate-700"
                  >
                    Số câu hỏi
                  </label>
                  <Input
                    id="quiz-count"
                    type="number"
                    min={1}
                    max={20}
                    value={questionCount}
                    onChange={(e) =>
                      setQuestionCount(
                        Math.max(1, Math.min(20, Number(e.target.value) || 6))
                      )
                    }
                    className="h-10"
                  />
                </div>
              </div>

              {/* Row 2: 6 Question Types Multi-Select */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Chọn dạng câu hỏi ({selectedTypes.length}/6 dạng)
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedTypes([...ALL_QUIZ_TYPES])}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Chọn tất cả 6 dạng
                  </button>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {ALL_QUIZ_TYPES.map((qType) => {
                    const selected = selectedTypes.includes(qType);
                    const meta = QUIZ_TYPE_META[qType];
                    return (
                      <button
                        key={qType}
                        type="button"
                        onClick={() => toggleQuestionType(qType)}
                        className={cn(
                          "flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all",
                          selected
                            ? "border-blue-600 bg-blue-50/60 shadow-sm"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">
                            {meta.label}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                            {meta.description}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-300 bg-white"
                          )}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {configError ? (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {configError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-500">
                  Nguồn dữ liệu khả dụng:{" "}
                  <strong className="text-slate-800">
                    {matchingSentenceCount} câu tiếng Anh
                  </strong>{" "}
                  khớp bộ lọc hiện tại.
                </p>
                <Button
                  type="button"
                  size="lg"
                  disabled={matchingSentenceCount === 0}
                  onClick={handleStartQuiz}
                >
                  <Play className="h-4 w-4" />
                  Bắt đầu tạo & làm bài kiểm tra
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Saved Quiz History (Real Persistence Across Reload) */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-blue-600" />
                Lịch sử kết quả kiểm tra đã lưu ({quizAttempts.length})
              </CardTitle>
              <CardDescription>
                Mỗi bài làm hoàn thành đều được lưu chi tiết điểm số, đáp án và đề xuất ôn tập
              </CardDescription>
            </CardHeader>
            <CardContent>
              {quizAttempts.length === 0 ? (
                <EmptyState
                  title="Chưa có lịch sử bài kiểm tra nào"
                  description="Hãy tạo và hoàn thành bài kiểm tra đầu tiên ở phía trên — kết quả thật và câu sai sẽ được lưu lại tại đây."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {quizAttempts.slice(0, 8).map((att) => (
                    <div
                      key={att.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {att.lessonTitle}
                          </span>
                          <Badge
                            variant={
                              att.scorePercent >= 80
                                ? "success"
                                : att.scorePercent >= 50
                                  ? "core"
                                  : "warning"
                            }
                          >
                            {att.scorePercent}% ({att.correctCount}/
                            {att.totalQuestions})
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {att.subjectName} • Thời gian:{" "}
                          {formatStudyDuration(att.durationSeconds)} •{" "}
                          {new Date(att.completedAt).toLocaleString("vi-VN")}
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setActiveReport(att);
                          setSaveStatusNote(null);
                          setPhase("report");
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                        Xem báo cáo
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : phase === "active" && activeQuestion ? (
        <div className="space-y-4">
          {/* Active Quiz Header Progress */}
          <Card>
            <CardContent className="space-y-2.5 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
                <span>
                  Tiến độ: {currentIndex + 1}/{generatedQuestions.length} câu •
                  Đúng:{" "}
                  <strong className="text-emerald-700">
                    {answers.filter((a) => a.isCorrect).length}
                  </strong>
                </span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                    <Clock className="h-3.5 w-3.5" />
                    {formatStudyDuration(elapsedSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhase("setup")}
                    className="text-slate-500 hover:text-slate-900 hover:underline"
                  >
                    Thoát bài
                  </button>
                </div>
              </div>
              <Progress value={activeProgressPercent} />
            </CardContent>
          </Card>

          <QuizQuestionRenderer
            question={activeQuestion}
            questionIndex={currentIndex}
            totalQuestions={generatedQuestions.length}
            preferredLang={teacher.preferredVoice}
            onAnswered={handleAnswered}
            onNext={() => void handleNextOrFinish()}
            isLastQuestion={currentIndex + 1 >= generatedQuestions.length}
          />
        </div>
      ) : activeReport ? (
        <QuizReportCard
          attempt={activeReport}
          saveStatusNote={saveStatusNote}
          onStartNewQuiz={() => setPhase("setup")}
        />
      ) : null}
    </div>
  );
}
