"use client";

import { useMemo, useState } from "react";
import { AiAssistantPanel } from "@/components/dashboard/ai-assistant-panel";
import { AiSuggestionsCard } from "@/components/dashboard/ai-suggestions-card";
import { DailyLearningCard } from "@/components/dashboard/daily-learning-card";
import { DailyReviewCard } from "@/components/dashboard/daily-review-card";
import { GreetingBanner } from "@/components/dashboard/greeting-banner";
import {
  AddSubjectModal,
  QuickUploadModal,
} from "@/components/dashboard/quick-modals";
import { RecentDocumentsCard } from "@/components/dashboard/recent-documents-card";
import { StatsGrid } from "@/components/dashboard/stats-grid";
import { SubjectProgressCard } from "@/components/dashboard/subject-progress-card";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { SuccessBanner } from "@/components/ui/state-banner";
import { Button } from "@/components/ui/button";
import type { AiSuggestion } from "@/types";

interface DashboardViewProps {
  baseSuggestions: AiSuggestion[];
}

export function DashboardView({ baseSuggestions }: DashboardViewProps) {
  const {
    teacher,
    subjects,
    documents,
    lessons,
    sentences,
    reviewSchedule,
    vocabularyProgress,
    quizAttempts,
    recentWrongSentenceIds,
    stats,
    resumeState,
    toggleSubject,
    addCustomSubject,
    addDocument,
  } = useDemoStore();

  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === resumeState.lessonId) ?? lessons[0],
    [lessons, resumeState.lessonId]
  );

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeLesson?.subjectId),
    [subjects, activeLesson]
  );

  const currentSentence = useMemo(
    () =>
      sentences.find((s) => s.id === resumeState.sentenceId) ??
      sentences.find((s) => s.lessonId === activeLesson?.id && !s.isLearned) ??
      sentences.find((s) => s.lessonId === activeLesson?.id),
    [sentences, resumeState.sentenceId, activeLesson]
  );

  const remainingInLesson = useMemo(() => {
    const lessonSents = sentences.filter((s) => s.lessonId === activeLesson?.id);
    return lessonSents.filter((s) => !s.isLearned).length;
  }, [sentences, activeLesson]);

  const unlearnedTotal = useMemo(
    () => sentences.filter((s) => !s.isLearned).length,
    [sentences]
  );

  const dynamicSuggestions = useMemo<AiSuggestion[]>(() => {
    return baseSuggestions.map((item) => {
      if (item.category === "continue" && activeLesson) {
        return {
          ...item,
          title: `Học tiếp: ${activeLesson.title}`,
          subjectName: activeLesson.subjectName,
          level: resumeState.level,
          targetHref: `/learning/${activeLesson.id}?level=${resumeState.level}&sentence=${resumeState.sentenceId}`,
        };
      }
      if (item.category === "review") {
        return {
          ...item,
          title:
            unlearnedTotal > 0
              ? `Ôn lại ${unlearnedTotal} câu chưa nhớ`
              : "Ôn củng cố các câu đã học hôm nay",
          targetHref: `/learning/${activeLesson?.id ?? "lesson-informatics-01"}?mode=review`,
        };
      }
      return item;
    });
  }, [baseSuggestions, activeLesson, resumeState, unlearnedTotal]);

  const todayLearnedCount = useMemo(
    () => sentences.filter((s) => s.isLearned).length,
    [sentences]
  );

  return (
    <div className="space-y-6">
      {notice ? (
        <SuccessBanner
          title={notice}
          action={
            <Button variant="ghost" size="sm" onClick={() => setNotice(null)}>
              Đóng
            </Button>
          }
        />
      ) : null}

      {/* 1. Welcome section */}
      <GreetingBanner
        teacher={teacher}
        resumeState={resumeState}
        todayLearnedCount={todayLearnedCount}
        onOpenUpload={() => setUploadOpen(true)}
      />

      {/* 2. Daily learning */}
      {activeLesson ? (
        <DailyLearningCard
          lesson={activeLesson}
          subject={activeSubject}
          resumeState={resumeState}
          currentSentence={currentSentence}
          remainingSentences={remainingInLesson}
        />
      ) : null}

      {/* 2b. Daily Review (Stage 8 Spaced Repetition) */}
      <DailyReviewCard
        reviewSchedule={reviewSchedule}
        vocabularyProgress={vocabularyProgress}
        recentWrongSentenceIds={recentWrongSentenceIds}
        quizAttempts={quizAttempts}
      />

      {/* 3. Learning statistics (5 metrics) */}
      <StatsGrid stats={stats} />

      {/* 4. My subjects + Recent documents + AI suggestions + AI Assistant */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <SubjectProgressCard
            subjects={subjects}
            onAddSubject={() => setAddSubjectOpen(true)}
          />
          <RecentDocumentsCard
            documents={documents}
            onUploadDocument={() => setUploadOpen(true)}
          />
        </div>

        <div className="space-y-6 lg:col-span-5 xl:col-span-4">
          <AiSuggestionsCard suggestions={dynamicSuggestions} />
          <AiAssistantPanel />
        </div>
      </div>

      {/* Interactive Modals */}
      <AddSubjectModal
        open={addSubjectOpen}
        subjects={subjects}
        onClose={() => setAddSubjectOpen(false)}
        onToggleSubject={(id) => {
          toggleSubject(id);
          const sub = subjects.find((s) => s.id === id);
          if (sub) {
            setNotice(
              sub.isSelected
                ? `Đã bỏ chọn môn ${sub.name} khỏi Dashboard.`
                : `Đã thêm môn ${sub.name} vào danh sách môn học của bạn.`
            );
          }
        }}
        onCreateCustomSubject={(input) => {
          const created = addCustomSubject(input);
          setNotice(`Đã tạo và thêm môn học "${created.name}".`);
        }}
      />

      <QuickUploadModal
        open={uploadOpen}
        subjects={subjects}
        onClose={() => setUploadOpen(false)}
        onUploaded={(doc) => {
          addDocument(doc);
          setNotice(`Đã tải tài liệu "${doc.fileName}" vào kho tài liệu (Demo).`);
        }}
      />
    </div>
  );
}
