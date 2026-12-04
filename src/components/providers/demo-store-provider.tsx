"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { curriculumService } from "@/services/curriculum/curriculum-service";
import type {
  AuthMode,
  CourseItem,
  DashboardStats,
  DocumentItem,
  EducationLevel,
  LearningLevel,
  LearningResumeState,
  LessonItem,
  LessonStatus,
  SentenceItem,
  SentenceLearningStatus,
  SentenceProgressRecord,
  SubjectIconKey,
  SubjectItem,
  TeacherProfile,
  TopicItem,
} from "@/types";

const STORAGE_KEY = "teacher_english_ai_stage4_v1";

interface PersistedDemoPayload {
  teacher: TeacherProfile;
  subjects: SubjectItem[];
  courses: CourseItem[];
  topics: TopicItem[];
  documents: DocumentItem[];
  lessons: LessonItem[];
  sentences: SentenceItem[];
  sentenceProgress?: Record<string, SentenceProgressRecord>;
  resumeState: LearningResumeState;
}

export interface CreateSubjectInput {
  name: string;
  englishName: string;
  iconKey?: SubjectIconKey;
  educationLevel?: EducationLevel;
  category?: SubjectItem["category"];
  description?: string;
}

export interface UpdateSubjectInput {
  name: string;
  englishName: string;
  iconKey: SubjectIconKey;
  educationLevel: EducationLevel;
  category: SubjectItem["category"];
  description: string;
}

export interface CreateCourseInput {
  subjectId: string;
  title: string;
  description: string;
  gradeLevel: string;
  isActive?: boolean;
}

export interface CreateTopicInput {
  courseId: string;
  subjectId: string;
  title: string;
  description: string;
}

export interface CreateLessonInput {
  subjectId: string;
  courseId: string;
  topicId: string;
  title: string;
  englishTitle: string;
  description: string;
  objectives: string[];
  content: string;
  keywords: string[];
  relatedDocumentIds: string[];
  status: LessonStatus;
  recommendedLevel: LearningLevel;
  estimatedMinutes: number;
}

interface DemoStoreContextValue {
  authMode: AuthMode;
  teacher: TeacherProfile;
  subjects: SubjectItem[];
  courses: CourseItem[];
  topics: TopicItem[];
  documents: DocumentItem[];
  lessons: LessonItem[];
  sentences: SentenceItem[];
  sentenceProgress: Record<string, SentenceProgressRecord>;
  stats: DashboardStats;
  resumeState: LearningResumeState;
  // Subjects CRUD
  toggleSubject: (subjectId: string) => void;
  setSelectedSubjectIds: (subjectIds: string[]) => void;
  addCustomSubject: (input: CreateSubjectInput) => SubjectItem;
  updateSubject: (subjectId: string, input: UpdateSubjectInput) => void;
  deleteSubject: (subjectId: string) => void;
  // Courses CRUD & Ordering
  createCourse: (input: CreateCourseInput) => CourseItem;
  updateCourse: (
    courseId: string,
    partial: Partial<Pick<CourseItem, "title" | "description" | "gradeLevel" | "isActive">>
  ) => void;
  deleteCourse: (courseId: string) => void;
  reorderCourses: (subjectId: string, orderedIds: string[]) => void;
  setActiveCourse: (subjectId: string, courseId: string) => void;
  // Topics CRUD & Ordering
  createTopic: (input: CreateTopicInput) => TopicItem;
  updateTopic: (
    topicId: string,
    partial: Partial<Pick<TopicItem, "title" | "description">>
  ) => void;
  deleteTopic: (topicId: string) => void;
  reorderTopics: (courseId: string, orderedIds: string[]) => void;
  // Lessons CRUD & Ordering
  createLesson: (input: CreateLessonInput) => LessonItem;
  updateLesson: (lessonId: string, partial: Partial<CreateLessonInput>) => void;
  deleteLesson: (lessonId: string) => void;
  reorderLessons: (topicId: string, orderedIds: string[]) => void;
  updateLessonStatus: (lessonId: string, status: LessonStatus) => void;
  // Documents & Learning
  addDocument: (doc: DocumentItem) => void;
  removeDocument: (docId: string) => void;
  saveGeneratedSentences: (
    lessonId: string,
    subjectId: string,
    newSentences: SentenceItem[]
  ) => void;
  toggleSentenceLearned: (sentenceId: string) => void;
  toggleSentenceBookmark: (sentenceId: string) => void;
  getSentenceProgress: (
    sentenceId: string,
    lessonId?: string
  ) => SentenceProgressRecord;
  updateSentenceStatus: (
    sentenceId: string,
    status: SentenceLearningStatus,
    options?: {
      incrementStudy?: boolean;
      incrementCorrect?: boolean;
      addSeconds?: number;
    }
  ) => void;
  recordSentencePractice: (
    sentenceId: string,
    options: {
      isCorrect?: boolean;
      addSeconds?: number;
      nextStatus?: SentenceLearningStatus;
    }
  ) => void;
  recordSentenceStudyTime: (sentenceId: string, deltaSeconds: number) => void;
  saveSentencePersonalNote: (sentenceId: string, note: string) => void;
  updateResumeState: (next: LearningResumeState) => void;
  updateTeacherProfile: (partial: Partial<TeacherProfile>) => void;
  resetDemoData: () => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

interface DemoStoreProviderProps {
  authMode: AuthMode;
  initialTeacher: TeacherProfile;
  initialSubjects: SubjectItem[];
  initialCourses: CourseItem[];
  initialTopics: TopicItem[];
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

function todayShortVi(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${now.getFullYear()}`;
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "mon-hoc-khac"
  );
}

function buildDefaultSentenceProgress(
  sentences: SentenceItem[]
): Record<string, SentenceProgressRecord> {
  const map: Record<string, SentenceProgressRecord> = {};
  for (const s of sentences) {
    let status: SentenceLearningStatus = s.isLearned ? "known" : "new";
    if (s.id === "sent-inf-05") status = "learning";
    if (s.id === "sent-inf-07") status = "review_due";

    map[s.id] = {
      sentenceId: s.id,
      lessonId: s.lessonId,
      status,
      studyCount: s.isLearned ? 2 : status === "new" ? 0 : 1,
      correctCount: s.isLearned ? 2 : 0,
      studyTimeSeconds: s.isLearned ? 45 : status === "new" ? 0 : 20,
      lastStudiedAt:
        s.isLearned || status !== "new" ? "2026-12-03T14:00:00.000Z" : null,
      personalNote: "",
    };
  }
  return map;
}

function createEmptyProgressRecord(
  sentenceId: string,
  lessonId: string,
  isLearned = false
): SentenceProgressRecord {
  return {
    sentenceId,
    lessonId,
    status: isLearned ? "known" : "new",
    studyCount: isLearned ? 1 : 0,
    correctCount: isLearned ? 1 : 0,
    studyTimeSeconds: 0,
    lastStudiedAt: null,
    personalNote: "",
  };
}

export function DemoStoreProvider({
  authMode,
  initialTeacher,
  initialSubjects,
  initialCourses,
  initialTopics,
  initialDocuments,
  initialLessons,
  initialSentences,
  initialStats,
  children,
}: DemoStoreProviderProps) {
  const [teacher, setTeacher] = useState<TeacherProfile>(initialTeacher);
  const [rawSubjects, setRawSubjects] = useState<SubjectItem[]>(initialSubjects);
  const [courses, setCourses] = useState<CourseItem[]>(initialCourses);
  const [topics, setTopics] = useState<TopicItem[]>(initialTopics);
  const [documents, setDocuments] = useState<DocumentItem[]>(initialDocuments);
  const [rawLessons, setRawLessons] = useState<LessonItem[]>(initialLessons);
  const [sentences, setSentences] = useState<SentenceItem[]>(initialSentences);
  const [sentenceProgress, setSentenceProgress] = useState<
    Record<string, SentenceProgressRecord>
  >(() => buildDefaultSentenceProgress(initialSentences));
  const [resumeState, setResumeState] =
    useState<LearningResumeState>(DEFAULT_RESUME_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (authMode === "supabase") {
      setHydrated(true);
      return;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDemoPayload>;
        if (parsed.teacher) setTeacher((prev) => ({ ...prev, ...parsed.teacher }));
        if (Array.isArray(parsed.subjects)) setRawSubjects(parsed.subjects);
        if (Array.isArray(parsed.courses)) setCourses(parsed.courses);
        if (Array.isArray(parsed.topics)) setTopics(parsed.topics);
        if (Array.isArray(parsed.documents)) setDocuments(parsed.documents);
        if (Array.isArray(parsed.lessons)) setRawLessons(parsed.lessons);

        const initialMap = new Map(initialSentences.map((s) => [s.id, s]));
        let loadedSentences = initialSentences;
        if (Array.isArray(parsed.sentences)) {
          // Backfill new Stage 7 metadata fields (sentencePattern, usageContext, teacherNote) for previously cached demo sentences
          loadedSentences = parsed.sentences.map((s) => {
            const seed = initialMap.get(s.id);
            if (!seed) return s;
            return {
              ...seed,
              ...s,
              sentencePattern: s.sentencePattern ?? seed.sentencePattern,
              usageContext: s.usageContext ?? seed.usageContext,
              teacherNote: s.teacherNote ?? seed.teacherNote,
            };
          });
          setSentences(loadedSentences);
        }

        const defaultProgress = buildDefaultSentenceProgress(loadedSentences);
        if (parsed.sentenceProgress && typeof parsed.sentenceProgress === "object") {
          setSentenceProgress({
            ...defaultProgress,
            ...parsed.sentenceProgress,
          });
        } else {
          setSentenceProgress(defaultProgress);
        }

        if (parsed.resumeState) setResumeState(parsed.resumeState);
      }
    } catch {
      // Ignore malformed persisted data
    } finally {
      setHydrated(true);
    }
  }, [authMode, initialSentences]);

  useEffect(() => {
    if (!hydrated || authMode === "supabase") return;
    try {
      const payload: PersistedDemoPayload = {
        teacher,
        subjects: rawSubjects,
        courses,
        topics,
        documents,
        lessons: rawLessons,
        sentences,
        sentenceProgress,
        resumeState,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    authMode,
    hydrated,
    teacher,
    rawSubjects,
    courses,
    topics,
    documents,
    rawLessons,
    sentences,
    sentenceProgress,
    resumeState,
  ]);

  const lessons = useMemo<LessonItem[]>(() => {
    return rawLessons.map((lesson) => {
      const lessonSentences = sentences.filter((s) => s.lessonId === lesson.id);
      const isCurrentResume = resumeState.lessonId === lesson.id;
      if (lessonSentences.length === 0) {
        return {
          ...lesson,
          recommendedLevel: isCurrentResume
            ? resumeState.level
            : lesson.recommendedLevel,
          lastSentenceId: isCurrentResume
            ? resumeState.sentenceId
            : lesson.lastSentenceId,
        };
      }
      const completed = lessonSentences.filter((s) => s.isLearned).length;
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
  }, [rawLessons, sentences, resumeState]);

  const subjects = useMemo<SubjectItem[]>(() => {
    return rawSubjects.map((sub) => {
      const subCourses = courses.filter((c) => c.subjectId === sub.id);
      const subLessons = lessons.filter((l) => l.subjectId === sub.id);
      const subDocs = documents.filter((d) => d.subjectId === sub.id);
      return {
        ...sub,
        courseCount: subCourses.length,
        lessonCount: subLessons.length,
        documentCount: Math.max(subDocs.length, sub.documentCount),
      };
    });
  }, [rawSubjects, courses, lessons, documents]);

  const initialLearnedCount = useMemo(
    () => initialSentences.filter((s) => s.isLearned).length,
    [initialSentences]
  );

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

    const completedLessonsLive = lessons.filter(
      (l) => l.status === "completed"
    ).length;

    const initialSeededSeconds = initialSentences.filter((s) => s.isLearned).length * 45;
    const totalProgressSeconds = Object.values(sentenceProgress).reduce(
      (sum, rec) => sum + (rec.studyTimeSeconds || 0),
      0
    );
    const extraMinutes = Math.max(
      0,
      Math.floor((totalProgressSeconds - initialSeededSeconds) / 60)
    );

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
      totalStudyMinutes: initialStats.totalStudyMinutes + extraMinutes,
      weeklyMinutes: initialStats.weeklyMinutes + extraMinutes,
      completedLessonsCount: Math.max(
        initialStats.completedLessonsCount,
        completedLessonsLive
      ),
    };
  }, [
    initialStats,
    initialLearnedCount,
    initialSentences,
    sentences,
    sentenceProgress,
    lessons,
  ]);

  // === SUBJECTS CRUD ===
  const toggleSubject = useCallback(
    (subjectId: string) => {
      setRawSubjects((prev) => {
        const next = prev.map((item) =>
          item.id === subjectId
            ? { ...item, isSelected: !item.isSelected }
            : item
        );
        const target = next.find((s) => s.id === subjectId);
        if (target) {
          void curriculumService.update(authMode, "subject", subjectId, {
            ...target,
          });
        }
        setTeacher((t) => ({
          ...t,
          activeSubjectIds: next.filter((s) => s.isSelected).map((s) => s.id),
        }));
        return next;
      });
    },
    [authMode]
  );

  const setSelectedSubjectIds = useCallback((subjectIds: string[]) => {
    setRawSubjects((prev) =>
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
    (input: CreateSubjectInput): SubjectItem => {
      const cleanName = input.name.trim();
      const newSubject: SubjectItem = {
        id: `sub-${Date.now()}`,
        slug: slugifyName(cleanName),
        name: cleanName,
        englishName: input.englishName.trim() || "Custom Subject",
        iconKey: input.iconKey ?? "sparkles",
        category: input.category ?? "khac",
        educationLevel: input.educationLevel ?? teacher.educationLevel,
        description:
          input.description?.trim() ||
          "Môn học do giáo viên tạo để tổ chức khóa học, chủ đề và bài học tiếng Anh chuyên môn.",
        courseCount: 0,
        documentCount: 0,
        lessonCount: 0,
        learnedSentences: 0,
        totalSentences: 20,
        currentLevel: "CORE",
        isSelected: true,
        sampleTopics: ["Chủ đề nền tảng", "Từ vựng chuyên môn"],
        createdAt: todayShortVi(),
      };
      setRawSubjects((prev) => [newSubject, ...prev]);
      setTeacher((t) => ({
        ...t,
        activeSubjectIds: [newSubject.id, ...t.activeSubjectIds],
      }));
      void curriculumService.create(authMode, "subject", { ...newSubject });
      return newSubject;
    },
    [authMode, teacher.educationLevel]
  );

  const updateSubject = useCallback(
    (subjectId: string, input: UpdateSubjectInput) => {
      setRawSubjects((prev) =>
        prev.map((sub) =>
          sub.id === subjectId
            ? {
                ...sub,
                name: input.name.trim() || sub.name,
                englishName: input.englishName.trim() || sub.englishName,
                iconKey: input.iconKey,
                educationLevel: input.educationLevel,
                category: input.category,
                description: input.description.trim(),
              }
            : sub
        )
      );
      void curriculumService.update(authMode, "subject", subjectId, { ...input });
    },
    [authMode]
  );

  const deleteSubject = useCallback(
    (subjectId: string) => {
      setRawSubjects((prev) => prev.filter((sub) => sub.id !== subjectId));
      setCourses((prev) => prev.filter((c) => c.subjectId !== subjectId));
      setTopics((prev) => prev.filter((t) => t.subjectId !== subjectId));
      setRawLessons((prev) => prev.filter((l) => l.subjectId !== subjectId));
      setTeacher((t) => ({
        ...t,
        activeSubjectIds: t.activeSubjectIds.filter((id) => id !== subjectId),
      }));
      void curriculumService.remove(authMode, "subject", subjectId);
    },
    [authMode]
  );

  // === COURSES CRUD & ORDERING ===
  const createCourse = useCallback(
    (input: CreateCourseInput): CourseItem => {
      const siblingCount = courses.filter(
        (c) => c.subjectId === input.subjectId
      ).length;
      const shouldBeActive = Boolean(input.isActive) || siblingCount === 0;
      const newCourse: CourseItem = {
        id: `course-${Date.now()}`,
        subjectId: input.subjectId,
        title: input.title.trim(),
        description: input.description.trim(),
        gradeLevel: input.gradeLevel.trim() || "THPT",
        orderIndex: siblingCount,
        isActive: shouldBeActive,
        createdAt: todayShortVi(),
      };

      setCourses((prev) => {
        const updated = shouldBeActive
          ? prev.map((c) =>
              c.subjectId === input.subjectId ? { ...c, isActive: false } : c
            )
          : prev;
        return [...updated, newCourse];
      });
      void curriculumService.create(authMode, "course", { ...newCourse });
      return newCourse;
    },
    [authMode, courses]
  );

  const updateCourse = useCallback(
    (
      courseId: string,
      partial: Partial<Pick<CourseItem, "title" | "description" | "gradeLevel" | "isActive">>
    ) => {
      setCourses((prev) => {
        const target = prev.find((c) => c.id === courseId);
        return prev.map((c) => {
          if (c.id === courseId) {
            return { ...c, ...partial };
          }
          if (
            partial.isActive &&
            target &&
            c.subjectId === target.subjectId
          ) {
            return { ...c, isActive: false };
          }
          return c;
        });
      });
      void curriculumService.update(authMode, "course", courseId, { ...partial });
    },
    [authMode]
  );

  const deleteCourse = useCallback(
    (courseId: string) => {
      setCourses((prev) => prev.filter((c) => c.id !== courseId));
      setTopics((prev) => prev.filter((t) => t.courseId !== courseId));
      setRawLessons((prev) => prev.filter((l) => l.courseId !== courseId));
      void curriculumService.remove(authMode, "course", courseId);
    },
    [authMode]
  );

  const reorderCourses = useCallback(
    (subjectId: string, orderedIds: string[]) => {
      setCourses((prev) =>
        prev.map((c) => {
          if (c.subjectId !== subjectId) return c;
          const nextIdx = orderedIds.indexOf(c.id);
          return nextIdx >= 0 ? { ...c, orderIndex: nextIdx } : c;
        })
      );
      void curriculumService.reorder(authMode, "course", orderedIds);
    },
    [authMode]
  );

  const setActiveCourse = useCallback(
    (subjectId: string, courseId: string) => {
      setCourses((prev) =>
        prev.map((c) =>
          c.subjectId === subjectId
            ? { ...c, isActive: c.id === courseId }
            : c
        )
      );
      void curriculumService.setActiveCourse(authMode, courseId, subjectId);
    },
    [authMode]
  );

  // === TOPICS CRUD & ORDERING ===
  const createTopic = useCallback(
    (input: CreateTopicInput): TopicItem => {
      const siblingCount = topics.filter(
        (t) => t.courseId === input.courseId
      ).length;
      const newTopic: TopicItem = {
        id: `topic-${Date.now()}`,
        courseId: input.courseId,
        subjectId: input.subjectId,
        title: input.title.trim(),
        description: input.description.trim(),
        orderIndex: siblingCount,
        createdAt: todayShortVi(),
      };
      setTopics((prev) => [...prev, newTopic]);
      void curriculumService.create(authMode, "topic", { ...newTopic });
      return newTopic;
    },
    [authMode, topics]
  );

  const updateTopic = useCallback(
    (
      topicId: string,
      partial: Partial<Pick<TopicItem, "title" | "description">>
    ) => {
      setTopics((prev) =>
        prev.map((t) => (t.id === topicId ? { ...t, ...partial } : t))
      );
      void curriculumService.update(authMode, "topic", topicId, { ...partial });
    },
    [authMode]
  );

  const deleteTopic = useCallback(
    (topicId: string) => {
      setTopics((prev) => prev.filter((t) => t.id !== topicId));
      setRawLessons((prev) => prev.filter((l) => l.topicId !== topicId));
      void curriculumService.remove(authMode, "topic", topicId);
    },
    [authMode]
  );

  const reorderTopics = useCallback(
    (courseId: string, orderedIds: string[]) => {
      setTopics((prev) =>
        prev.map((t) => {
          if (t.courseId !== courseId) return t;
          const nextIdx = orderedIds.indexOf(t.id);
          return nextIdx >= 0 ? { ...t, orderIndex: nextIdx } : t;
        })
      );
      void curriculumService.reorder(authMode, "topic", orderedIds);
    },
    [authMode]
  );

  // === LESSONS CRUD & ORDERING ===
  const createLesson = useCallback(
    (input: CreateLessonInput): LessonItem => {
      const sub = rawSubjects.find((s) => s.id === input.subjectId);
      const siblingCount = rawLessons.filter(
        (l) => l.topicId === input.topicId
      ).length;
      const firstDoc = documents.find((d) =>
        input.relatedDocumentIds.includes(d.id)
      );

      const newLesson: LessonItem = {
        id: `lesson-${Date.now()}`,
        title: input.title.trim(),
        englishTitle: input.englishTitle.trim() || input.title.trim(),
        subjectId: input.subjectId,
        subjectName: sub?.name ?? "Môn học",
        courseId: input.courseId,
        topicId: input.topicId,
        documentId: firstDoc?.id ?? "",
        documentTitle: firstDoc?.title ?? "",
        relatedDocumentIds: input.relatedDocumentIds,
        description: input.description.trim(),
        objectives: input.objectives,
        content: input.content.trim(),
        keywords: input.keywords,
        status: input.status,
        orderIndex: siblingCount,
        estimatedMinutes: input.estimatedMinutes || 10,
        completedSentences: 0,
        totalSentences: 0,
        recommendedLevel: input.recommendedLevel,
        lastStudiedAt:
          input.status === "not_started" ? "Chưa học" : "Hôm nay",
        summary: input.description.trim(),
        createdAt: todayShortVi(),
      };

      setRawLessons((prev) => [...prev, newLesson]);
      void curriculumService.create(authMode, "lesson", { ...newLesson });
      return newLesson;
    },
    [authMode, rawSubjects, rawLessons, documents]
  );

  const updateLesson = useCallback(
    (lessonId: string, partial: Partial<CreateLessonInput>) => {
      setRawLessons((prev) =>
        prev.map((l) => {
          if (l.id !== lessonId) return l;
          const firstDoc = partial.relatedDocumentIds
            ? documents.find((d) => partial.relatedDocumentIds?.includes(d.id))
            : undefined;
          return {
            ...l,
            ...partial,
            documentId: firstDoc ? firstDoc.id : l.documentId,
            documentTitle: firstDoc ? firstDoc.title : l.documentTitle,
            summary: partial.description ?? l.summary,
          };
        })
      );
      void curriculumService.update(authMode, "lesson", lessonId, { ...partial });
    },
    [authMode, documents]
  );

  const deleteLesson = useCallback(
    (lessonId: string) => {
      setRawLessons((prev) => prev.filter((l) => l.id !== lessonId));
      void curriculumService.remove(authMode, "lesson", lessonId);
    },
    [authMode]
  );

  const reorderLessons = useCallback(
    (topicId: string, orderedIds: string[]) => {
      setRawLessons((prev) =>
        prev.map((l) => {
          if (l.topicId !== topicId) return l;
          const nextIdx = orderedIds.indexOf(l.id);
          return nextIdx >= 0 ? { ...l, orderIndex: nextIdx } : l;
        })
      );
      void curriculumService.reorder(authMode, "lesson", orderedIds);
    },
    [authMode]
  );

  const updateLessonStatus = useCallback(
    (lessonId: string, status: LessonStatus) => {
      setRawLessons((prev) =>
        prev.map((l) =>
          l.id === lessonId
            ? {
                ...l,
                status,
                lastStudiedAt:
                  status === "not_started" ? "Chưa học" : "Hôm nay",
              }
            : l
        )
      );
      void curriculumService.update(authMode, "lesson", lessonId, { status });
    },
    [authMode]
  );

  // === DOCUMENTS & LEARNING ===
  const addDocument = useCallback((doc: DocumentItem) => {
    setDocuments((prev) => [doc, ...prev]);
    setRawSubjects((prev) =>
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

  const saveGeneratedSentences = useCallback(
    (lessonId: string, subjectId: string, newSentences: SentenceItem[]) => {
      setSentences((prev) => {
        const otherLessons = prev.filter((s) => s.lessonId !== lessonId);
        return [...otherLessons, ...newSentences];
      });
      setRawLessons((prev) =>
        prev.map((l) =>
          l.id === lessonId
            ? {
                ...l,
                subjectId: l.subjectId || subjectId,
                totalSentences: newSentences.length,
                status: l.status === "not_started" ? "in_progress" : l.status,
                lastStudiedAt: "Vừa tạo bằng AI",
              }
            : l
        )
      );
    },
    []
  );

  const syncProgressToServer = useCallback(
    (record: SentenceProgressRecord, isFavorite?: boolean) => {
      if (authMode !== "supabase") return;
      void fetch("/api/learning/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...record,
          isFavorite,
        }),
      }).catch(() => {
        // Non-blocking background sync
      });
    },
    [authMode]
  );

  const getSentenceProgress = useCallback(
    (sentenceId: string, lessonId?: string): SentenceProgressRecord => {
      const existing = sentenceProgress[sentenceId];
      if (existing) return existing;
      const target = sentences.find((s) => s.id === sentenceId);
      return createEmptyProgressRecord(
        sentenceId,
        lessonId ?? target?.lessonId ?? "",
        target?.isLearned ?? false
      );
    },
    [sentenceProgress, sentences]
  );

  const updateSentenceStatus = useCallback(
    (
      sentenceId: string,
      status: SentenceLearningStatus,
      options?: {
        incrementStudy?: boolean;
        incrementCorrect?: boolean;
        addSeconds?: number;
      }
    ) => {
      const target = sentences.find((s) => s.id === sentenceId);
      const lessonId = target?.lessonId ?? "";
      const nowIso = new Date().toISOString();

      setSentences((prev) =>
        prev.map((item) =>
          item.id === sentenceId
            ? { ...item, isLearned: status === "known" }
            : item
        )
      );

      setSentenceProgress((prev) => {
        const current =
          prev[sentenceId] ??
          createEmptyProgressRecord(sentenceId, lessonId, target?.isLearned);
        const updated: SentenceProgressRecord = {
          ...current,
          lessonId: current.lessonId || lessonId,
          status,
          studyCount:
            current.studyCount + (options?.incrementStudy === false ? 0 : 1),
          correctCount:
            current.correctCount + (options?.incrementCorrect ? 1 : 0),
          studyTimeSeconds:
            current.studyTimeSeconds + Math.max(0, options?.addSeconds ?? 0),
          lastStudiedAt: nowIso,
        };
        syncProgressToServer(updated, target?.isBookmarked);
        return {
          ...prev,
          [sentenceId]: updated,
        };
      });

      if (lessonId) {
        setRawLessons((prev) =>
          prev.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  status: l.status === "not_started" ? "in_progress" : l.status,
                  lastStudiedAt: "Hôm nay",
                }
              : l
          )
        );
      }
    },
    [sentences, syncProgressToServer]
  );

  const recordSentencePractice = useCallback(
    (
      sentenceId: string,
      options: {
        isCorrect?: boolean;
        addSeconds?: number;
        nextStatus?: SentenceLearningStatus;
      }
    ) => {
      const target = sentences.find((s) => s.id === sentenceId);
      const lessonId = target?.lessonId ?? "";
      const nowIso = new Date().toISOString();

      if (options.nextStatus) {
        setSentences((prev) =>
          prev.map((item) =>
            item.id === sentenceId
              ? { ...item, isLearned: options.nextStatus === "known" }
              : item
          )
        );
      }

      setSentenceProgress((prev) => {
        const current =
          prev[sentenceId] ??
          createEmptyProgressRecord(sentenceId, lessonId, target?.isLearned);
        const resolvedStatus: SentenceLearningStatus =
          options.nextStatus ??
          (current.status === "new"
            ? options.isCorrect
              ? "learning"
              : "review_due"
            : current.status);
        const updated: SentenceProgressRecord = {
          ...current,
          lessonId: current.lessonId || lessonId,
          status: resolvedStatus,
          studyCount: current.studyCount + 1,
          correctCount: current.correctCount + (options.isCorrect ? 1 : 0),
          studyTimeSeconds:
            current.studyTimeSeconds + Math.max(0, options.addSeconds ?? 0),
          lastStudiedAt: nowIso,
        };
        syncProgressToServer(updated, target?.isBookmarked);
        return {
          ...prev,
          [sentenceId]: updated,
        };
      });
    },
    [sentences, syncProgressToServer]
  );

  const recordSentenceStudyTime = useCallback(
    (sentenceId: string, deltaSeconds: number) => {
      const cleanDelta = Math.floor(deltaSeconds);
      if (cleanDelta <= 0) return;
      const target = sentences.find((s) => s.id === sentenceId);
      const lessonId = target?.lessonId ?? "";

      setSentenceProgress((prev) => {
        const current =
          prev[sentenceId] ??
          createEmptyProgressRecord(sentenceId, lessonId, target?.isLearned);
        const updated: SentenceProgressRecord = {
          ...current,
          lessonId: current.lessonId || lessonId,
          studyTimeSeconds: current.studyTimeSeconds + cleanDelta,
          lastStudiedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          [sentenceId]: updated,
        };
      });
    },
    [sentences]
  );

  const saveSentencePersonalNote = useCallback(
    (sentenceId: string, note: string) => {
      const target = sentences.find((s) => s.id === sentenceId);
      const lessonId = target?.lessonId ?? "";

      setSentenceProgress((prev) => {
        const current =
          prev[sentenceId] ??
          createEmptyProgressRecord(sentenceId, lessonId, target?.isLearned);
        const updated: SentenceProgressRecord = {
          ...current,
          lessonId: current.lessonId || lessonId,
          personalNote: note,
        };
        syncProgressToServer(updated, target?.isBookmarked);
        return {
          ...prev,
          [sentenceId]: updated,
        };
      });
    },
    [sentences, syncProgressToServer]
  );

  const toggleSentenceLearned = useCallback(
    (sentenceId: string) => {
      const target = sentences.find((s) => s.id === sentenceId);
      const nextStatus: SentenceLearningStatus = target?.isLearned
        ? "learning"
        : "known";
      updateSentenceStatus(sentenceId, nextStatus, {
        incrementStudy: true,
        incrementCorrect: nextStatus === "known",
      });
    },
    [sentences, updateSentenceStatus]
  );

  const toggleSentenceBookmark = useCallback(
    (sentenceId: string) => {
      let nextFav = false;
      setSentences((prev) =>
        prev.map((item) => {
          if (item.id !== sentenceId) return item;
          nextFav = !item.isBookmarked;
          return { ...item, isBookmarked: nextFav };
        })
      );
      const existing = sentenceProgress[sentenceId];
      if (existing) {
        syncProgressToServer(existing, nextFav);
      }
    },
    [sentenceProgress, syncProgressToServer]
  );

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
    setRawSubjects(initialSubjects);
    setCourses(initialCourses);
    setTopics(initialTopics);
    setDocuments(initialDocuments);
    setRawLessons(initialLessons);
    setSentences(initialSentences);
    setSentenceProgress(buildDefaultSentenceProgress(initialSentences));
    setResumeState(DEFAULT_RESUME_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }, [
    initialTeacher,
    initialSubjects,
    initialCourses,
    initialTopics,
    initialDocuments,
    initialLessons,
    initialSentences,
  ]);

  const value = useMemo<DemoStoreContextValue>(
    () => ({
      authMode,
      teacher,
      subjects,
      courses,
      topics,
      documents,
      lessons,
      sentences,
      sentenceProgress,
      stats,
      resumeState,
      toggleSubject,
      setSelectedSubjectIds,
      addCustomSubject,
      updateSubject,
      deleteSubject,
      createCourse,
      updateCourse,
      deleteCourse,
      reorderCourses,
      setActiveCourse,
      createTopic,
      updateTopic,
      deleteTopic,
      reorderTopics,
      createLesson,
      updateLesson,
      deleteLesson,
      reorderLessons,
      updateLessonStatus,
      addDocument,
      removeDocument,
      saveGeneratedSentences,
      toggleSentenceLearned,
      toggleSentenceBookmark,
      getSentenceProgress,
      updateSentenceStatus,
      recordSentencePractice,
      recordSentenceStudyTime,
      saveSentencePersonalNote,
      updateResumeState,
      updateTeacherProfile,
      resetDemoData,
    }),
    [
      authMode,
      teacher,
      subjects,
      courses,
      topics,
      documents,
      lessons,
      sentences,
      sentenceProgress,
      stats,
      resumeState,
      toggleSubject,
      setSelectedSubjectIds,
      addCustomSubject,
      updateSubject,
      deleteSubject,
      createCourse,
      updateCourse,
      deleteCourse,
      reorderCourses,
      setActiveCourse,
      createTopic,
      updateTopic,
      deleteTopic,
      reorderTopics,
      createLesson,
      updateLesson,
      deleteLesson,
      reorderLessons,
      updateLessonStatus,
      addDocument,
      removeDocument,
      saveGeneratedSentences,
      toggleSentenceLearned,
      toggleSentenceBookmark,
      getSentenceProgress,
      updateSentenceStatus,
      recordSentencePractice,
      recordSentenceStudyTime,
      saveSentencePersonalNote,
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
