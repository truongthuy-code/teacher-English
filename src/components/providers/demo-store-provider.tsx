"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  AuthMode,
  DashboardStats,
  DocumentItem,
  LearningResumeState,
  LessonItem,
  SentenceItem,
  SubjectItem,
  TeacherProfile,
} from "@/types";

const STORAGE_KEY = "teacher_english_ai_stage2_v1";

interface PersistedDemoPayload {
  teacher: TeacherProfile;
  subjects: SubjectItem[];
  documents: DocumentItem[];
  sentences: SentenceItem[];
  resumeState: LearningResumeState;
}

interface DemoStoreContextValue {
  authMode: AuthMode;
  teacher: TeacherProfile;
  subjects: SubjectItem[];
  documents: DocumentItem[];
  lessons: LessonItem[];
  sentences: SentenceItem[];
  stats: DashboardStats;
  resumeState: LearningResumeState;
  toggleSubject: (subjectId: string) => void;
  setSelectedSubjectIds: (subjectIds: string[]) => void;
  addCustomSubject: (input: { name: string; englishName: string }) => SubjectItem;
  addDocument: (doc: DocumentItem) => void;
  removeDocument: (docId: string) => void;
  toggleSentenceLearned: (sentenceId: string) => void;
  toggleSentenceBookmark: (sentenceId: string) => void;
  updateResumeState: (next: LearningResumeState) => void;
  updateTeacherProfile: (partial: Partial<TeacherProfile>) => void;
  resetDemoData: () => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

interface DemoStoreProviderProps {
  authMode: AuthMode;
  initialTeacher: TeacherProfile;
  initialSubjects: SubjectItem[];
  initialDocuments: DocumentItem[];
  initialLessons: LessonItem[];
  initialSentences: SentenceItem[];
  initialStats: DashboardStats;
  children: React.ReactNode;
}

const DEFAULT_RESUME_STATE: LearningResumeState = {
  lessonId: "lesson-informatics-01",
  level: "EXPANSION_1",
  sentenceId: "sent-inf-05",
  sentenceIndex: 1,
};

export function DemoStoreProvider({
  authMode,
  initialTeacher,
  initialSubjects,
  initialDocuments,
  initialLessons,
  initialSentences,
  initialStats,
  children,
}: DemoStoreProviderProps) {
  const [teacher, setTeacher] = useState<TeacherProfile>(initialTeacher);
  const [subjects, setSubjects] = useState<SubjectItem[]>(initialSubjects);
  const [documents, setDocuments] = useState<DocumentItem[]>(initialDocuments);
  const [sentences, setSentences] = useState<SentenceItem[]>(initialSentences);
  const [resumeState, setResumeState] =
    useState<LearningResumeState>(DEFAULT_RESUME_STATE);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted demo state ONLY in demo mode (never overwrite authenticated Supabase user profile)
  useEffect(() => {
    if (authMode === "supabase") {
      setHydrated(true);
      return;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDemoPayload>;
        if (parsed.teacher) {
          setTeacher((prev) => ({ ...prev, ...parsed.teacher }));
        }
        if (Array.isArray(parsed.subjects)) setSubjects(parsed.subjects);
        if (Array.isArray(parsed.documents)) setDocuments(parsed.documents);
        if (Array.isArray(parsed.sentences)) setSentences(parsed.sentences);
        if (parsed.resumeState) setResumeState(parsed.resumeState);
      }
    } catch {
      // Ignore malformed localStorage state and keep defaults
    } finally {
      setHydrated(true);
    }
  }, [authMode]);

  useEffect(() => {
    if (!hydrated || authMode === "supabase") return;
    try {
      const payload: PersistedDemoPayload = {
        teacher,
        subjects,
        documents,
        sentences,
        resumeState,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [authMode, hydrated, teacher, subjects, documents, sentences, resumeState]);

  const initialLearnedCount = useMemo(
    () => initialSentences.filter((s) => s.isLearned).length,
    [initialSentences]
  );

  const lessons = useMemo<LessonItem[]>(() => {
    return initialLessons.map((lesson) => {
      const lessonSentences = sentences.filter((s) => s.lessonId === lesson.id);
      if (lessonSentences.length === 0) return lesson;
      const completed = lessonSentences.filter((s) => s.isLearned).length;
      const isCurrentResume = resumeState.lessonId === lesson.id;
      return {
        ...lesson,
        completedSentences: completed,
        totalSentences: lessonSentences.length,
        recommendedLevel: isCurrentResume
          ? resumeState.level
          : lesson.recommendedLevel,
        lastSentenceId: isCurrentResume
          ? resumeState.sentenceId
          : lesson.lastSentenceId,
      };
    });
  }, [initialLessons, sentences, resumeState]);

  const stats = useMemo<DashboardStats>(() => {
    const currentLearnedCount = sentences.filter((s) => s.isLearned).length;
    const deltaSentences = currentLearnedCount - initialLearnedCount;

    const initialVocabCount = initialSentences
      .filter((s) => s.isLearned)
      .reduce((acc, s) => acc + Math.max(2, s.keyVocabulary.length + 1), 0);
    const currentVocabCount = sentences
      .filter((s) => s.isLearned)
      .reduce((acc, s) => acc + Math.max(2, s.keyVocabulary.length + 1), 0);
    const deltaWords = currentVocabCount - initialVocabCount;

    return {
      ...initialStats,
      totalLearnedSentences: Math.max(
        0,
        initialStats.totalLearnedSentences + deltaSentences
      ),
      totalLearnedWords: Math.max(
        0,
        initialStats.totalLearnedWords + deltaWords
      ),
    };
  }, [initialStats, initialLearnedCount, initialSentences, sentences]);

  const toggleSubject = useCallback((subjectId: string) => {
    setSubjects((prev) => {
      const next = prev.map((item) =>
        item.id === subjectId ? { ...item, isSelected: !item.isSelected } : item
      );
      const nextIds = next.filter((s) => s.isSelected).map((s) => s.id);
      setTeacher((t) => ({ ...t, activeSubjectIds: nextIds }));
      return next;
    });
  }, []);

  const setSelectedSubjectIds = useCallback((subjectIds: string[]) => {
    setSubjects((prev) =>
      prev.map((item) => ({
        ...item,
        isSelected: subjectIds.includes(item.id),
      }))
    );
    setTeacher((t) => ({
      ...t,
      activeSubjectIds: subjectIds,
      primarySubjectId: subjectIds[0] ?? t.primarySubjectId,
    }));
  }, []);

  const addCustomSubject = useCallback(
    ({ name, englishName }: { name: string; englishName: string }) => {
      const slug = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

      const newSubject: SubjectItem = {
        id: `sub-custom-${Date.now()}`,
        slug: slug || "mon-hoc-khac",
        name: name.trim(),
        englishName: englishName.trim() || "Custom Subject",
        category: "khac",
        description:
          "Môn học chuyên đề do giáo viên tự thêm để xây dựng kho từ vựng tiếng Anh riêng.",
        documentCount: 0,
        lessonCount: 1,
        learnedSentences: 0,
        totalSentences: 16,
        currentLevel: "CORE",
        isSelected: true,
        sampleTopics: ["Từ vựng chuyên đề", "Câu giao tiếp lớp học"],
      };
      setSubjects((prev) => [newSubject, ...prev]);
      setTeacher((t) => ({
        ...t,
        activeSubjectIds: [newSubject.id, ...t.activeSubjectIds],
      }));
      return newSubject;
    },
    []
  );

  const addDocument = useCallback((doc: DocumentItem) => {
    setDocuments((prev) => [doc, ...prev]);
    setSubjects((prev) =>
      prev.map((sub) =>
        sub.id === doc.subjectId
          ? { ...sub, documentCount: sub.documentCount + 1, isSelected: true }
          : sub
      )
    );
  }, []);

  const removeDocument = useCallback((docId: string) => {
    setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
  }, []);

  const toggleSentenceLearned = useCallback((sentenceId: string) => {
    setSentences((prev) =>
      prev.map((item) =>
        item.id === sentenceId ? { ...item, isLearned: !item.isLearned } : item
      )
    );
  }, []);

  const toggleSentenceBookmark = useCallback((sentenceId: string) => {
    setSentences((prev) =>
      prev.map((item) =>
        item.id === sentenceId
          ? { ...item, isBookmarked: !item.isBookmarked }
          : item
      )
    );
  }, []);

  const updateResumeState = useCallback((next: LearningResumeState) => {
    setResumeState((prev) => {
      if (
        prev.lessonId === next.lessonId &&
        prev.level === next.level &&
        prev.sentenceId === next.sentenceId &&
        prev.sentenceIndex === next.sentenceIndex
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const updateTeacherProfile = useCallback(
    (partial: Partial<TeacherProfile>) => {
      setTeacher((prev) => ({ ...prev, ...partial }));
    },
    []
  );

  const resetDemoData = useCallback(() => {
    setTeacher(initialTeacher);
    setSubjects(initialSubjects);
    setDocuments(initialDocuments);
    setSentences(initialSentences);
    setResumeState(DEFAULT_RESUME_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }, [initialTeacher, initialSubjects, initialDocuments, initialSentences]);

  const value = useMemo<DemoStoreContextValue>(
    () => ({
      authMode,
      teacher,
      subjects,
      documents,
      lessons,
      sentences,
      stats,
      resumeState,
      toggleSubject,
      setSelectedSubjectIds,
      addCustomSubject,
      addDocument,
      removeDocument,
      toggleSentenceLearned,
      toggleSentenceBookmark,
      updateResumeState,
      updateTeacherProfile,
      resetDemoData,
    }),
    [
      authMode,
      teacher,
      subjects,
      documents,
      lessons,
      sentences,
      stats,
      resumeState,
      toggleSubject,
      setSelectedSubjectIds,
      addCustomSubject,
      addDocument,
      removeDocument,
      toggleSentenceLearned,
      toggleSentenceBookmark,
      updateResumeState,
      updateTeacherProfile,
      resetDemoData,
    ]
  );

  return (
    <DemoStoreContext.Provider value={value}>
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
