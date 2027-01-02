"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  GraduationCap,
  History,
  Info,
  Languages,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Plus,
  Presentation,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Turtle,
  Users,
  Volume2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { AiFeedbackPanel } from "@/components/speaking/ai-feedback-panel";
import {
  HandsFreeCallPanel,
  type LiveCallTurnResult,
} from "@/components/speaking/hands-free-call-panel";
import {
  LIVE_SCENARIO_PRESETS,
  LiveScenarioPanel,
  type LiveScenarioDuration,
  type LiveScenarioSourceType,
} from "@/components/speaking/live-scenario-panel";
import { PracticeSentencesManager } from "@/components/speaking/practice-sentences-manager";
import { SpeakingChatPanel } from "@/components/speaking/speaking-chat-panel";
import { VoiceRecorderPanel } from "@/components/speaking/voice-recorder-panel";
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
import { ErrorBanner } from "@/components/ui/state-banner";
import { Switch } from "@/components/ui/switch";
import type { SafeAiRuntimeInfo } from "@/lib/ai/config";
import {
  parseBilingualContentSegments,
  splitCellLines,
} from "@/lib/ai/bilingual-lesson/table-parser";
import { cn, LEARNING_LEVELS } from "@/lib/utils";
import { audioService } from "@/services/audio/audio-service";
import type {
  BilingualLessonPlanRecord,
  LearningLevel,
  SpeakingDifficulty,
  SpeakingMessageItem,
  SpeakingModeId,
  SpeakingPrompt,
  SpeakingSessionRecord,
  TeachingScenarioType,
} from "@/types";

const BILINGUAL_PLANS_STORAGE_KEY = "teacher_english_ai_bilingual_plans_v1";
const PRACTICE_PROMPTS_STORAGE_KEY =
  "teacher_english_ai_shared_practice_sentences_v1";

interface SpeakingViewProps {
  prompts: SpeakingPrompt[];
  aiRuntime: SafeAiRuntimeInfo;
  initialPromptId?: string;
  initialMode?: SpeakingModeId;
  initialLessonId?: string;
  initialBilingualPlanId?: string;
}

const SPEAKING_MODES: {
  id: SpeakingModeId;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "live-scenario",
    label: "Live Scenario",
    shortLabel: "Tình huống (3/5/10p)",
    description:
      "Giao tiếp tình huống trực tiếp có đồng hồ 3, 5 hoặc 10 phút — chọn chủ đề hoặc tải tài liệu/nội dung lên để nói chuyện trực tiếp với AI.",
    icon: Radio,
  },
  {
    id: "practice-sentences",
    label: "Practice Sentences",
    shortLabel: "Luyện câu mẫu",
    description:
      "Nghe mẫu và luyện nói từng câu chuyên môn theo bài học kèm nhận xét chi tiết.",
    icon: Mic,
  },
  {
    id: "everyday-conversation",
    label: "Everyday Conversation",
    shortLabel: "Giao tiếp hằng ngày",
    description:
      "Hội thoại nhẹ nhàng trong môi trường trường học, phòng giáo viên và công việc hằng ngày.",
    icon: Coffee,
  },
  {
    id: "classroom-english",
    label: "Classroom English",
    shortLabel: "Lớp học (AI học sinh)",
    description:
      "AI đóng vai học sinh đặt câu hỏi trong giờ dạy để bạn thực hành phản xạ tiếng Anh trên lớp.",
    icon: GraduationCap,
  },
  {
    id: "subject-conversation",
    label: "Subject Conversation",
    shortLabel: "Hội thoại chuyên môn",
    description:
      "Thảo luận kiến thức môn học với đồng nghiệp AI bằng tiếng Anh theo đúng trình độ của bạn.",
    icon: BookOpen,
  },
  {
    id: "teaching-practice",
    label: "Teaching Practice",
    shortLabel: "Tập giảng (AI Coach)",
    description:
      "Chọn môn học, bài học, thời gian và tình huống — AI giao nhiệm vụ giảng bài và nhận xét.",
    icon: Presentation,
  },
  {
    id: "free-conversation",
    label: "Free Conversation",
    shortLabel: "Hội thoại tự do",
    description:
      "Chọn chủ đề bất kỳ và trò chuyện thoải mái bằng giọng nói hoặc văn bản cùng AI.",
    icon: MessageCircle,
  },
];

const DIFFICULTY_OPTIONS: { value: SpeakingDifficulty; label: string }[] = [
  { value: "beginner", label: "Mất gốc (Câu ngắn, đọc chậm)" },
  { value: "A1", label: "A1 — Cơ bản" },
  { value: "A2", label: "A2 — Sơ trung cấp" },
  { value: "B1", label: "B1 — Trung cấp" },
  { value: "B2", label: "B2 — Khá tốt" },
  { value: "C1", label: "C1 — Chuyên sâu" },
];

const EVERYDAY_TOPICS = [
  "Morning greeting in the teachers' room (Chào hỏi buổi sáng)",
  "Talking about today's class schedule (Lịch giảng dạy hôm nay)",
  "Helping a new student feel welcome (Đón học sinh mới)",
  "Sharing teaching tips with a colleague (Trao đổi kinh nghiệm dạy học)",
];

const FREE_TOPICS = [
  "Using AI tools to prepare lesson plans",
  "How to motivate shy students in class",
  "My favorite topic to teach",
  "Balancing teaching and self-learning English",
];

const TEACHING_SCENARIOS: {
  id: TeachingScenarioType;
  label: string;
  taskTemplate: (lessonEn: string, subjectEn: string) => string;
}[] = [
  {
    id: "explain-concept",
    label: "Giải thích khái niệm chính",
    taskTemplate: (lessonEn) =>
      `Explain the main function or key concept of "${lessonEn}" in simple English for your students.`,
  },
  {
    id: "introduce-lesson",
    label: "Mở đầu giới thiệu bài học",
    taskTemplate: (lessonEn, subjectEn) =>
      `Greet your class and introduce today's ${subjectEn} lesson: "${lessonEn}" in 2-3 clear sentences.`,
  },
  {
    id: "classroom-qa",
    label: "Trả lời câu hỏi của học sinh",
    taskTemplate: (lessonEn) =>
      `A student asks why "${lessonEn}" is useful in real life. Give a friendly, clear answer in English.`,
  },
  {
    id: "guide-practice",
    label: "Hướng dẫn hoạt động thực hành",
    taskTemplate: (lessonEn) =>
      `Give step-by-step instructions in English for a short classroom practice activity on "${lessonEn}".`,
  },
  {
    id: "summarize-lesson",
    label: "Tổng kết cuối tiết học",
    taskTemplate: (lessonEn) =>
      `Summarize the 2 most important takeaways from "${lessonEn}" at the end of the class.`,
  },
];

function mapTeacherLevelToDifficulty(level: string): SpeakingDifficulty {
  if (
    level === "beginner" ||
    level === "A1" ||
    level === "A2" ||
    level === "B1" ||
    level === "B2" ||
    level === "C1"
  ) {
    return level;
  }
  return "beginner";
}

function buildOpeningMessage(params: {
  mode: SpeakingModeId;
  difficulty: SpeakingDifficulty;
  topic: string;
  lessonTitle?: string;
  lessonEnglishTitle?: string;
  teachingTask?: string;
  targetPrompt?: SpeakingPrompt;
  liveScenario?: {
    aiRole: string;
    openingEn: string;
    openingVi: string;
  };
}): SpeakingMessageItem {
  const beginner =
    params.difficulty === "beginner" || params.difficulty === "A1";
  const speed = beginner ? 0.75 : 0.92;
  const now = new Date().toISOString();

  if (params.mode === "live-scenario" && params.liveScenario) {
    return {
      id: `msg-open-${Date.now()}`,
      role: "ai",
      speakerLabel: params.liveScenario.aiRole || "AI Roleplay Partner",
      text: params.liveScenario.openingEn,
      vietnameseHelper: params.liveScenario.openingVi,
      suggestedSpeed: speed,
      createdAt: now,
    };
  }

  if (params.mode === "classroom-english") {
    const lessonName =
      params.lessonEnglishTitle || params.lessonTitle || "operating systems";
    return {
      id: `msg-open-${Date.now()}`,
      role: "ai",
      speakerLabel: "AI Student (Học sinh)",
      text: beginner
        ? `Good morning, teacher! What do we learn today?`
        : `Good morning, teacher! We saw "${lessonName}" on the board — what does it do?`,
      vietnameseHelper: beginner
        ? 'Chào thầy/cô! Hôm nay lớp mình học về chủ đề gì ạ? (Gợi ý: Bạn có thể nói "Today we are going to learn about operating systems.")'
        : `Chào thầy/cô! Chúng em thấy chủ đề "${lessonName}" trên bảng — nó có chức năng gì ạ?`,
      suggestedSpeed: speed,
      createdAt: now,
    };
  }

  if (params.mode === "teaching-practice") {
    return {
      id: `msg-open-${Date.now()}`,
      role: "ai",
      speakerLabel: "AI Teaching Coach",
      text:
        params.teachingTask ??
        "Explain the main function of an operating system in English.",
      vietnameseHelper:
        "Nhiệm vụ tập giảng của bạn: Hãy trình bày trực tiếp bằng Micro (hoặc gõ transcript) — AI sẽ nhận xét ngữ pháp, từ vựng, độ rõ ràng, độ chính xác chuyên môn và gợi ý 3 cấp độ câu.",
      suggestedSpeed: speed,
      createdAt: now,
    };
  }

  if (params.mode === "practice-sentences" && params.targetPrompt) {
    return {
      id: `msg-open-${Date.now()}`,
      role: "ai",
      speakerLabel: "AI Speaking Coach",
      text: `Let's practice this sentence together: "${params.targetPrompt.sampleAnswerEnglish}"`,
      vietnameseHelper: `Hãy bấm nghe mẫu, sau đó nhấn Micro đọc lại câu: "${params.targetPrompt.teacherCueVietnamese}"`,
      suggestedSpeed: speed,
      createdAt: now,
    };
  }

  if (params.mode === "everyday-conversation") {
    return {
      id: `msg-open-${Date.now()}`,
      role: "ai",
      speakerLabel: "AI Partner",
      text: beginner
        ? "Hello! How are you today? Are you ready for your class?"
        : `Hi there! Let's chat about "${params.topic}". How is your day at school going so far?`,
      vietnameseHelper: beginner
        ? 'Xin chào! Hôm nay bạn thế nào? Bạn đã sẵn sàng cho tiết dạy chưa? (Gợi ý: "I am fine, thank you. I am ready.")'
        : "Xin chào! Hãy trò chuyện thoải mái về chủ đề này nhé. Ngày dạy hôm nay của bạn thế nào?",
      suggestedSpeed: speed,
      createdAt: now,
    };
  }

  if (params.mode === "subject-conversation") {
    const label = params.lessonEnglishTitle || params.topic;
    return {
      id: `msg-open-${Date.now()}`,
      role: "ai",
      speakerLabel: "AI Colleague",
      text: beginner
        ? `Hello! Today we talk about ${label}. What is one key word in this lesson?`
        : `Hi colleague! I'd love to discuss "${label}". How do you usually introduce this topic to students?`,
      vietnameseHelper: beginner
        ? `Chào bạn! Hôm nay ta nói về "${label}". Một từ khóa quan trọng trong bài này là gì?`
        : `Chào đồng nghiệp! Bạn thường giới thiệu chủ đề "${label}" cho học sinh như thế nào?`,
      suggestedSpeed: speed,
      createdAt: now,
    };
  }

  return {
    id: `msg-open-${Date.now()}`,
    role: "ai",
    speakerLabel: "AI Partner",
    text: beginner
      ? `Hi! Let's talk about "${params.topic}". What do you like about it?`
      : `Welcome! Our topic is "${params.topic}". Share your first thought in one or two sentences!`,
    vietnameseHelper: beginner
      ? `Chào bạn! Mình cùng nói về "${params.topic}" nhé. Bạn thích điều gì ở chủ đề này?`
      : `Chủ đề tự do của bạn là "${params.topic}". Hãy chia sẻ suy nghĩ đầu tiên trong 1–2 câu nhé!`,
    suggestedSpeed: speed,
    createdAt: now,
  };
}

export function SpeakingView({
  prompts,
  aiRuntime,
  initialPromptId,
  initialMode = "classroom-english",
  initialLessonId,
  initialBilingualPlanId,
}: SpeakingViewProps) {
  const {
    teacher,
    subjects,
    lessons,
    documents,
    addDocument,
    speakingSessions,
    saveSpeakingSession,
  } = useDemoStore();

  const [activeMode, setActiveMode] = useState<SpeakingModeId>(initialMode);
  const [difficulty, setDifficulty] = useState<SpeakingDifficulty>(
    mapTeacherLevelToDifficulty(teacher.englishStartLevel)
  );
  const [autoSpeakAi, setAutoSpeakAi] = useState(true);

  // Live Scenario (3 / 5 / 10-minute timed direct AI conversation) state
  const [liveDurationMinutes, setLiveDurationMinutes] =
    useState<LiveScenarioDuration>(5);
  const [liveRemainingSeconds, setLiveRemainingSeconds] = useState<number>(300);
  const [liveTimerRunning, setLiveTimerRunning] = useState<boolean>(false);
  const [liveSessionEnded, setLiveSessionEnded] = useState<boolean>(false);
  const [liveSourceType, setLiveSourceType] =
    useState<LiveScenarioSourceType>("topic");
  const [livePresetId, setLivePresetId] = useState<string>(
    LIVE_SCENARIO_PRESETS[0].id
  );
  const [liveCustomTopic, setLiveCustomTopic] = useState<string>("");
  const [liveAiRole, setLiveAiRole] = useState<string>(
    LIVE_SCENARIO_PRESETS[0].aiRole
  );
  const [liveUploadedTitle, setLiveUploadedTitle] = useState<string>("");
  const [liveUploadedText, setLiveUploadedText] = useState<string>("");
  const [liveAutoSendOnStop, setLiveAutoSendOnStop] = useState<boolean>(true);
  const [liveCallAutoStartSignal, setLiveCallAutoStartSignal] =
    useState<number>(0);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Saved Bilingual Lesson Plans for Teaching Practice
  const [savedBilingualPlans, setSavedBilingualPlans] = useState<
    BilingualLessonPlanRecord[]
  >([]);
  const [loadingBilingualPlans, setLoadingBilingualPlans] = useState(true);
  const [teachingSource, setTeachingSource] = useState<
    "lesson" | "bilingual-plan"
  >(initialBilingualPlanId ? "bilingual-plan" : "lesson");
  const [selectedBilingualPlanId, setSelectedBilingualPlanId] =
    useState<string>(initialBilingualPlanId ?? "");
  const [selectedBilingualBlockIdx, setSelectedBilingualBlockIdx] =
    useState<number>(0);
  const [showBilingualReference, setShowBilingualReference] =
    useState<boolean>(true);

  // Selected context (Subject, Lesson, Prompt, Topic, Teaching Practice config)
  const defaultLesson =
    lessons.find((l) => l.id === initialLessonId) ??
    lessons.find((l) => l.id === "lesson-inf11-os-01") ??
    lessons[0];

  const [subjectId, setSubjectId] = useState<string>(
    defaultLesson?.subjectId ?? subjects[0]?.id ?? "sub-informatics"
  );
  const [lessonId, setLessonId] = useState<string>(defaultLesson?.id ?? "");

  // Shared Practice Sentences Bank (system seeds + community teacher-contributed sentences)
  const [sharedPrompts, setSharedPrompts] = useState<SpeakingPrompt[]>(prompts);
  const [loadingSharedPrompts, setLoadingSharedPrompts] = useState<boolean>(true);
  const [practiceSubjectFilter, setPracticeSubjectFilter] =
    useState<string>("ALL");
  const [practiceLevelFilter, setPracticeLevelFilter] = useState<
    "ALL" | LearningLevel
  >("ALL");
  const [practiceSearchQuery, setPracticeSearchQuery] = useState<string>("");

  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    initialPromptId && prompts.some((p) => p.id === initialPromptId)
      ? initialPromptId
      : (prompts[0]?.id ?? "")
  );
  const [everydayTopic, setEverydayTopic] = useState<string>(
    EVERYDAY_TOPICS[0]
  );
  const [freeTopic, setFreeTopic] = useState<string>(FREE_TOPICS[0]);

  // Teaching Practice settings
  const [practiceMinutes, setPracticeMinutes] = useState<number>(2);
  const [teachingScenario, setTeachingScenario] =
    useState<TeachingScenarioType>("explain-concept");
  const [remainingPracticeSeconds, setRemainingPracticeSeconds] =
    useState<number>(120);
  const [practiceTimerRunning, setPracticeTimerRunning] = useState(false);

  // Active conversation session state
  const [sessionId, setSessionId] = useState<string>(() => `speak-${Date.now()}`);
  const [messages, setMessages] = useState<SpeakingMessageItem[]>([]);
  const [selectedFeedbackMessageId, setSelectedFeedbackMessageId] = useState<
    string | null
  >(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    remaining: number;
    limit: number;
  } | null>(null);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) ?? subjects[0],
    [subjects, subjectId]
  );

  const subjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === subjectId),
    [lessons, subjectId]
  );

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === lessonId) ?? subjectLessons[0] ?? lessons[0],
    [lessons, lessonId, subjectLessons]
  );

  const filteredPracticePrompts = useMemo(() => {
    const q = practiceSearchQuery.trim().toLowerCase();
    return sharedPrompts.filter((p) => {
      if (
        practiceSubjectFilter !== "ALL" &&
        (p.subjectName || "Chuyên môn") !== practiceSubjectFilter
      ) {
        return false;
      }
      if (practiceLevelFilter !== "ALL" && p.level !== practiceLevelFilter) {
        return false;
      }
      if (q) {
        const hay = [
          p.title,
          p.lessonTitle ?? "",
          p.subjectName,
          p.sampleAnswerEnglish,
          p.teacherCueVietnamese,
          p.contributorName ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    sharedPrompts,
    practiceSubjectFilter,
    practiceLevelFilter,
    practiceSearchQuery,
  ]);

  const activePrompt = useMemo(
    () =>
      sharedPrompts.find((p) => p.id === selectedPromptId) ??
      filteredPracticePrompts[0] ??
      sharedPrompts[0],
    [sharedPrompts, filteredPracticePrompts, selectedPromptId]
  );

  const activePromptIndex = useMemo(() => {
    if (!activePrompt) return -1;
    return filteredPracticePrompts.findIndex((p) => p.id === activePrompt.id);
  }, [filteredPracticePrompts, activePrompt]);

  // Load shared practice sentences from Supabase (community bank) + localStorage fallback
  useEffect(() => {
    let cancelled = false;
    const loadSharedPracticePrompts = async () => {
      let localCustom: SpeakingPrompt[] = [];
      try {
        const raw = window.localStorage.getItem(PRACTICE_PROMPTS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SpeakingPrompt[];
          if (Array.isArray(parsed)) localCustom = parsed;
        }
      } catch {
        // Ignore storage errors
      }

      let serverPrompts: SpeakingPrompt[] | null = null;
      let serverMode: string | undefined;
      try {
        const res = await fetch("/api/speaking/practice-sentences");
        if (res.ok) {
          const json = (await res.json()) as {
            ok?: boolean;
            mode?: string;
            prompts?: SpeakingPrompt[];
          };
          if (json.ok && Array.isArray(json.prompts)) {
            serverPrompts = json.prompts;
            serverMode = json.mode;
          }
        }
      } catch {
        // Fallback to seed + local
      }

      const mergeUnique = (lists: SpeakingPrompt[][]): SpeakingPrompt[] => {
        const seen = new Set<string>();
        const out: SpeakingPrompt[] = [];
        for (const list of lists) {
          for (const item of list) {
            const key = item.sampleAnswerEnglish
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, " ")
              .trim();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            out.push(item);
          }
        }
        return out;
      };

      const combined =
        serverMode === "supabase" && serverPrompts
          ? mergeUnique([serverPrompts, prompts])
          : mergeUnique([localCustom, serverPrompts ?? prompts, prompts]);

      if (!cancelled) {
        setSharedPrompts(combined);
        setSelectedPromptId((prev) => {
          if (prev && combined.some((p) => p.id === prev)) return prev;
          return combined[0]?.id ?? "";
        });
        setLoadingSharedPrompts(false);
      }
    };
    void loadSharedPracticePrompts();
    return () => {
      cancelled = true;
    };
  }, [prompts]);

  const handlePracticePromptsGenerated = (
    newPrompts: SpeakingPrompt[],
    meta: {
      savedToSharedBank: boolean;
      insertedCount: number;
      duplicateSkippedCount: number;
      subjectName: string;
      lessonTitle: string;
    }
  ) => {
    setSharedPrompts((prev) => {
      const seen = new Set<string>();
      const merged: SpeakingPrompt[] = [];
      for (const item of [...newPrompts, ...prev]) {
        const key = item.sampleAnswerEnglish
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }
      if (!meta.savedToSharedBank) {
        try {
          const customOnly = merged.filter((p) => !p.isSystemSeed);
          window.localStorage.setItem(
            PRACTICE_PROMPTS_STORAGE_KEY,
            JSON.stringify(customOnly)
          );
        } catch {
          // Ignore storage errors
        }
      }
      return merged;
    });

    setPracticeSubjectFilter("ALL");
    setPracticeLevelFilter("ALL");
    setPracticeSearchQuery("");
    if (newPrompts[0]) {
      setSelectedPromptId(newPrompts[0].id);
    }
  };

  const handleDeleteSharedPrompt = async (id: string) => {
    try {
      await fetch(
        `/api/speaking/practice-sentences?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
    } catch {
      // Remove locally anyway in demo mode
    }

    setSharedPrompts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        const customOnly = next.filter((p) => !p.isSystemSeed);
        window.localStorage.setItem(
          PRACTICE_PROMPTS_STORAGE_KEY,
          JSON.stringify(customOnly)
        );
      } catch {
        // Ignore storage errors
      }
      if (selectedPromptId === id) {
        setSelectedPromptId(next[0]?.id ?? "");
      }
      return next;
    });
  };

  // Load saved bilingual lesson plans (localStorage + Supabase API)
  useEffect(() => {
    let cancelled = false;
    const loadPlans = async () => {
      let localList: BilingualLessonPlanRecord[] = [];
      try {
        const raw = window.localStorage.getItem(BILINGUAL_PLANS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as BilingualLessonPlanRecord[];
          if (Array.isArray(parsed)) localList = parsed;
        }
      } catch {
        // Ignore storage read errors
      }

      let combined = localList;
      try {
        const res = await fetch("/api/bilingual-lesson-plans");
        if (res.ok) {
          const json = (await res.json()) as {
            ok?: boolean;
            mode?: string;
            plans?: BilingualLessonPlanRecord[];
          };
          if (json.ok && Array.isArray(json.plans) && json.plans.length > 0) {
            const byId = new Map<string, BilingualLessonPlanRecord>();
            for (const p of json.plans) byId.set(p.id, p);
            for (const p of localList) {
              if (!byId.has(p.id)) byId.set(p.id, p);
            }
            combined = Array.from(byId.values()).sort((a, b) =>
              b.updatedAt.localeCompare(a.updatedAt)
            );
          }
        }
      } catch {
        // Fallback cleanly to local plans
      }

      if (!cancelled) {
        setSavedBilingualPlans(combined);
        if (combined.length > 0) {
          setSelectedBilingualPlanId((prev) => {
            if (prev && combined.some((p) => p.id === prev)) return prev;
            return combined[0].id;
          });
        }
        setLoadingBilingualPlans(false);
      }
    };
    void loadPlans();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedBilingualPlan = useMemo(
    () =>
      savedBilingualPlans.find((p) => p.id === selectedBilingualPlanId) ??
      savedBilingualPlans[0] ??
      null,
    [savedBilingualPlans, selectedBilingualPlanId]
  );

  const activeBilingualBlock = useMemo(() => {
    if (!selectedBilingualPlan || selectedBilingualPlan.blocks.length === 0) {
      return null;
    }
    const safeIdx = Math.min(
      Math.max(0, selectedBilingualBlockIdx),
      selectedBilingualPlan.blocks.length - 1
    );
    return selectedBilingualPlan.blocks[safeIdx];
  }, [selectedBilingualPlan, selectedBilingualBlockIdx]);

  const isUsingBilingualPlan =
    activeMode === "teaching-practice" &&
    teachingSource === "bilingual-plan" &&
    Boolean(selectedBilingualPlan && activeBilingualBlock);

  const computedTeachingTask = useMemo(() => {
    const scenarioObj =
      TEACHING_SCENARIOS.find((s) => s.id === teachingScenario) ??
      TEACHING_SCENARIOS[0];

    if (isUsingBilingualPlan && selectedBilingualPlan && activeBilingualBlock) {
      const sectionLabel =
        activeBilingualBlock.sectionTitleEn ||
        activeBilingualBlock.sectionTitleVi;
      const planTitle =
        selectedBilingualPlan.titleEn || selectedBilingualPlan.titleVi;
      const subjectLabel =
        selectedBilingualPlan.subjectName ||
        activeSubject?.englishName ||
        "your subject";

      if (teachingScenario === "explain-concept") {
        return `Deliver and explain the section "${sectionLabel}" from your bilingual lesson plan "${planTitle}" in clear classroom English.`;
      }
      if (teachingScenario === "introduce-lesson") {
        return `Greet your class and introduce "${sectionLabel}" from your ${subjectLabel} lesson plan "${planTitle}" in 2–3 clear sentences.`;
      }
      if (teachingScenario === "guide-practice") {
        return `Give clear step-by-step instructions to students for "${sectionLabel}" in your bilingual lesson plan "${planTitle}".`;
      }
      if (teachingScenario === "classroom-qa") {
        return `A student asks for clarification about "${sectionLabel}" in "${planTitle}". Answer warmly and clearly in English using the lesson plan content.`;
      }
      return `Summarize the key takeaways from "${sectionLabel}" in your bilingual lesson plan "${planTitle}" for your class.`;
    }

    if (
      activeLesson?.id === "lesson-inf11-os-01" &&
      teachingScenario === "explain-concept"
    ) {
      return "Explain the main function of an operating system in English.";
    }
    return scenarioObj.taskTemplate(
      activeLesson?.englishTitle || activeLesson?.title || "this lesson",
      activeSubject?.englishName || activeSubject?.name || "subject"
    );
  }, [
    teachingScenario,
    activeLesson,
    activeSubject,
    isUsingBilingualPlan,
    selectedBilingualPlan,
    activeBilingualBlock,
  ]);

  const activeLivePreset = useMemo(
    () =>
      LIVE_SCENARIO_PRESETS.find((p) => p.id === livePresetId) ??
      LIVE_SCENARIO_PRESETS[0],
    [livePresetId]
  );

  const liveScenarioMeta = useMemo(() => {
    const beginner = difficulty === "beginner" || difficulty === "A1";
    const role = liveAiRole.trim() || activeLivePreset.aiRole;

    if (liveSourceType === "upload") {
      const title = liveUploadedTitle.trim() || "Tài liệu giáo viên tải lên";
      return {
        title,
        aiRole: role,
        context: `Giao tiếp trực tiếp bằng tiếng Anh xoay quanh nội dung tệp/văn bản "${title}".`,
        openingEn: beginner
          ? `Hello! I read your material "${title}". What is the main topic we should talk about first?`
          : `Hello! I've reviewed your uploaded material "${title}". Let's start our ${liveDurationMinutes}-minute live conversation — what key point from this content would you like to introduce first?`,
        openingVi: `Xin chào! AI đã đọc nội dung "${title}". Hãy bấm nút Micro và mở đầu trao đổi về điểm chính đầu tiên của tài liệu này nhé!`,
        starterEn: `Hello! Today I would like to discuss "${title}". The main idea is...`,
      };
    }

    if (livePresetId === "custom") {
      const title = liveCustomTopic.trim() || "Giao tiếp tình huống tự chọn";
      return {
        title,
        aiRole: role,
        context: `Tình huống giao tiếp trực tiếp theo chủ đề tự chọn: ${title}.`,
        openingEn: beginner
          ? `Hello! Let's talk about "${title}". How would you like to start?`
          : `Welcome to our ${liveDurationMinutes}-minute live scenario on "${title}"! I'm ready — how would you like to open our conversation?`,
        openingVi: `Chào mừng bạn đến phiên giao tiếp ${liveDurationMinutes} phút về "${title}". Hãy nhấn Micro để bắt đầu cuộc trò chuyện trực tiếp nhé!`,
        starterEn: `Hello! Nice to talk with you today about ${title}.`,
      };
    }

    return {
      title: activeLivePreset.title,
      aiRole: role,
      context: activeLivePreset.context,
      openingEn: beginner
        ? activeLivePreset.openingEnBeginner
        : activeLivePreset.openingEn,
      openingVi: activeLivePreset.openingVi,
      starterEn: activeLivePreset.starterEn,
    };
  }, [
    difficulty,
    liveAiRole,
    liveSourceType,
    liveUploadedTitle,
    liveDurationMinutes,
    livePresetId,
    liveCustomTopic,
    activeLivePreset,
  ]);

  const activeTopic = useMemo(() => {
    if (activeMode === "live-scenario") return liveScenarioMeta.title;
    if (activeMode === "everyday-conversation") return everydayTopic;
    if (activeMode === "free-conversation")
      return freeTopic.trim() || FREE_TOPICS[0];
    if (activeMode === "practice-sentences")
      return activePrompt?.title ?? "Practice Sentences";
    if (isUsingBilingualPlan && selectedBilingualPlan && activeBilingualBlock) {
      return `${selectedBilingualPlan.titleVi} — ${activeBilingualBlock.sectionTitleVi}`;
    }
    return activeLesson?.title ?? activeSubject?.name ?? "Classroom English";
  }, [
    activeMode,
    everydayTopic,
    freeTopic,
    activePrompt,
    activeLesson,
    activeSubject,
    isUsingBilingualPlan,
    selectedBilingualPlan,
    activeBilingualBlock,
    liveScenarioMeta.title,
  ]);

  // Initialize a fresh conversation cleanly whenever mode / prompt / core context changes
  const startNewSession = (
    overrideMode?: SpeakingModeId,
    options?: { startLiveTimer?: boolean; speakOpener?: boolean }
  ) => {
    const modeToUse = overrideMode ?? activeMode;
    audioService.stop();
    setApiError(null);
    setSelectedFeedbackMessageId(null);
    const nextId = `speak-${Date.now()}`;
    setSessionId(nextId);
    setRemainingPracticeSeconds(practiceMinutes * 60);
    setPracticeTimerRunning(false);
    setLiveRemainingSeconds(liveDurationMinutes * 60);
    setLiveTimerRunning(Boolean(options?.startLiveTimer));
    setLiveSessionEnded(false);

    const opener = buildOpeningMessage({
      mode: modeToUse,
      difficulty,
      topic: activeTopic,
      lessonTitle: activeLesson?.title,
      lessonEnglishTitle: activeLesson?.englishTitle,
      teachingTask: computedTeachingTask,
      targetPrompt: activePrompt,
      liveScenario:
        modeToUse === "live-scenario"
          ? {
              aiRole: liveScenarioMeta.aiRole,
              openingEn: liveScenarioMeta.openingEn,
              openingVi: liveScenarioMeta.openingVi,
            }
          : undefined,
    });
    setMessages([opener]);

    if (options?.speakOpener && autoSpeakAi) {
      audioService.play(opener.text, {
        lang: teacher.preferredVoice,
        rate: opener.suggestedSpeed ?? 0.88,
      });
    }
  };

  useEffect(() => {
    startNewSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeMode,
    selectedPromptId,
    lessonId,
    teachingScenario,
    everydayTopic,
    teachingSource,
    selectedBilingualPlanId,
    selectedBilingualBlockIdx,
    livePresetId,
    liveSourceType,
  ]);

  // Countdown timer for Teaching Practice
  useEffect(() => {
    if (activeMode !== "teaching-practice" || !practiceTimerRunning) return;
    const timer = window.setInterval(() => {
      setRemainingPracticeSeconds((prev) => {
        if (prev <= 1) {
          setPracticeTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeMode, practiceTimerRunning]);

  // Countdown timer for Live Scenario (3 / 5 / 10 minutes)
  useEffect(() => {
    if (activeMode !== "live-scenario" || !liveTimerRunning) return;
    const timer = window.setInterval(() => {
      setLiveRemainingSeconds((prev) => {
        if (prev <= 1) {
          setLiveTimerRunning(false);
          setLiveSessionEnded(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeMode, liveTimerRunning]);

  // Auto-scroll conversation thread to the newest turn
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages.length]);

  const handleSubmitTurn = async (
    payload: {
      text: string;
      inputMethod: "voice" | "text";
      durationSeconds: number;
      spokenLanguage?: "en" | "vi" | "auto";
    },
    options?: { skipAutoSpeak?: boolean }
  ): Promise<LiveCallTurnResult | null> => {
    setApiError(null);
    setIsSubmitting(true);

    if (activeMode === "live-scenario" && !liveTimerRunning && !liveSessionEnded && liveRemainingSeconds > 0) {
      setLiveTimerRunning(true);
    }

    const userMsgId = `msg-user-${Date.now()}`;
    const userMessageObj: SpeakingMessageItem = {
      id: userMsgId,
      role: "user",
      speakerLabel: teacher.displayName || "Giáo viên",
      text: payload.text,
      inputMethod: payload.inputMethod,
      durationSeconds: payload.durationSeconds,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMessageObj];
    setMessages(nextHistory);

    try {
      const bilingualKeywords =
        isUsingBilingualPlan && selectedBilingualPlan && activeBilingualBlock
          ? Array.from(
              new Set([
                ...activeBilingualBlock.keyTerms.map((t) => t.termEn),
                ...selectedBilingualPlan.glossary
                  .slice(0, 8)
                  .map((g) => g.termEn),
              ])
            ).slice(0, 15)
          : (activeLesson?.keywords ?? []);

      const res = await fetch("/api/speaking/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: activeMode,
          difficulty,
          topic: activeTopic,
          subjectName: isUsingBilingualPlan
            ? selectedBilingualPlan?.subjectName || activeSubject?.name
            : activeSubject?.name,
          lessonTitle: isUsingBilingualPlan
            ? selectedBilingualPlan?.titleVi
            : activeLesson?.title,
          lessonKeywords: bilingualKeywords,
          teachingTask:
            activeMode === "teaching-practice" ? computedTeachingTask : undefined,
          bilingualPlanTitle:
            isUsingBilingualPlan && selectedBilingualPlan
              ? `${selectedBilingualPlan.titleVi}${
                  selectedBilingualPlan.titleEn
                    ? ` (${selectedBilingualPlan.titleEn})`
                    : ""
                }`
              : undefined,
          bilingualSectionTitle:
            isUsingBilingualPlan && activeBilingualBlock
              ? `${activeBilingualBlock.sectionTitleVi} | ${activeBilingualBlock.sectionTitleEn}`
              : undefined,
          bilingualReferenceVi:
            isUsingBilingualPlan && activeBilingualBlock
              ? activeBilingualBlock.vietnamese.slice(0, 3000)
              : undefined,
          bilingualReferenceEn:
            isUsingBilingualPlan && activeBilingualBlock
              ? activeBilingualBlock.english.slice(0, 3000)
              : undefined,
          bilingualClassroomCues:
            isUsingBilingualPlan && activeBilingualBlock
              ? activeBilingualBlock.classroomCues.slice(0, 6)
              : undefined,
          scenarioRole:
            activeMode === "live-scenario" ? liveScenarioMeta.aiRole : undefined,
          scenarioContext:
            activeMode === "live-scenario" ? liveScenarioMeta.context : undefined,
          uploadedContentTitle:
            activeMode === "live-scenario" && liveSourceType === "upload"
              ? liveUploadedTitle || "Tài liệu giáo viên tải lên"
              : undefined,
          uploadedContentText:
            activeMode === "live-scenario" &&
            liveSourceType === "upload" &&
            liveUploadedText.trim()
              ? liveUploadedText.trim()
              : undefined,
          sessionDurationMinutes:
            activeMode === "live-scenario" ? liveDurationMinutes : undefined,
          remainingSeconds:
            activeMode === "live-scenario" ? liveRemainingSeconds : undefined,
          spokenLanguage: payload.spokenLanguage ?? "auto",
          targetSentence:
            activeMode === "practice-sentences"
              ? activePrompt?.sampleAnswerEnglish
              : undefined,
          userMessage: payload.text,
          inputMethod: payload.inputMethod,
          durationSeconds: payload.durationSeconds,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        runtimeMode?: "ai" | "demo";
        rateLimit?: { remaining: number; limit: number };
        turn?: {
          aiReply: string;
          speakerLabel: string;
          vietnameseHelper: string;
          suggestedSpeed: number;
          isVietnameseHelpTurn?: boolean;
          repeatTargetEnglish?: string;
          feedback: NonNullable<SpeakingMessageItem["feedback"]>;
        };
      };

      if (!res.ok || !data.ok || !data.turn) {
        throw new Error(
          data.error ?? "Không nhận được phản hồi từ AI Speaking."
        );
      }

      if (data.rateLimit) {
        setRateLimitInfo(data.rateLimit);
      }

      const enrichedUserMsg: SpeakingMessageItem = {
        ...userMessageObj,
        feedback: data.turn.feedback,
      };

      const aiMsg: SpeakingMessageItem = {
        id: `msg-ai-${Date.now() + 1}`,
        role: "ai",
        speakerLabel: data.turn.speakerLabel,
        text: data.turn.aiReply,
        vietnameseHelper: data.turn.vietnameseHelper,
        suggestedSpeed: data.turn.suggestedSpeed,
        createdAt: new Date().toISOString(),
      };

      const updatedMessages = [...messages, enrichedUserMsg, aiMsg];
      setMessages(updatedMessages);
      setSelectedFeedbackMessageId(userMsgId);

      // Persist session into conversation history
      const sessionRecord: SpeakingSessionRecord = {
        id: sessionId,
        mode: activeMode,
        title: `${SPEAKING_MODES.find((m) => m.id === activeMode)?.shortLabel ?? "Luyện nói"}: ${activeTopic}`,
        topic: activeTopic,
        difficulty,
        subjectId: activeSubject?.id,
        subjectName: activeSubject?.name,
        lessonId: activeLesson?.id,
        lessonTitle: activeLesson?.title,
        teachingTask:
          activeMode === "teaching-practice" ? computedTeachingTask : undefined,
        runtimeMode: data.runtimeMode ?? (aiRuntime.configured ? "ai" : "demo"),
        createdAt: messages[0]?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: updatedMessages,
      };
      saveSpeakingSession(sessionRecord);

      if (autoSpeakAi && !options?.skipAutoSpeak) {
        audioService.play(
          data.turn.repeatTargetEnglish || data.turn.aiReply,
          {
            lang: teacher.preferredVoice,
            rate: data.turn.suggestedSpeed,
          }
        );
      }

      return {
        replyText: data.turn.aiReply,
        suggestedSpeed: data.turn.suggestedSpeed,
        isVietnameseHelpTurn: data.turn.isVietnameseHelpTurn,
        repeatTargetEnglish: data.turn.repeatTargetEnglish,
      };
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi khi gửi câu trả lời cho AI."
      );
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoadHistorySession = (session: SpeakingSessionRecord) => {
    audioService.stop();
    setActiveMode(session.mode);
    setDifficulty(session.difficulty);
    setSessionId(session.id);
    setMessages(session.messages);
    const lastUserWithFeedback = [...session.messages]
      .reverse()
      .find((m) => m.role === "user" && m.feedback);
    setSelectedFeedbackMessageId(lastUserWithFeedback?.id ?? null);
    setApiError(null);
  };

  const selectedFeedback = useMemo(() => {
    if (selectedFeedbackMessageId) {
      const found = messages.find((m) => m.id === selectedFeedbackMessageId);
      if (found?.feedback) return found.feedback;
    }
    const latest = [...messages]
      .reverse()
      .find((m) => m.role === "user" && m.feedback);
    return latest?.feedback ?? null;
  }, [messages, selectedFeedbackMessageId]);

  const quickStarterPhrase = useMemo(() => {
    if (activeMode === "live-scenario") {
      return liveScenarioMeta.starterEn;
    }
    if (activeMode === "practice-sentences") {
      return activePrompt?.sampleAnswerEnglish;
    }
    if (activeMode === "classroom-english") {
      return "Today we are going to learn about operating systems.";
    }
    if (activeMode === "teaching-practice") {
      if (isUsingBilingualPlan && activeBilingualBlock) {
        if (activeBilingualBlock.classroomCues[0]) {
          return activeBilingualBlock.classroomCues[0];
        }
        const firstLine = activeBilingualBlock.english
          .replace(/\|/g, " ")
          .replace(/<br\s*\/?>/gi, " ")
          .split("\n")
          .map((l) => l.trim())
          .find((l) => l.length >= 12);
        if (firstLine) {
          return firstLine.length > 140
            ? `${firstLine.slice(0, 137).trim()}...`
            : firstLine;
        }
      }
      return "An operating system connects the user with computer hardware and helps run applications.";
    }
    if (activeMode === "everyday-conversation") {
      return "Good morning! I am fine, thank you. Today I teach Informatics.";
    }
    return undefined;
  }, [
    activeMode,
    activePrompt,
    isUsingBilingualPlan,
    activeBilingualBlock,
    liveScenarioMeta.starterEn,
  ]);

  const liveSessionStats = useMemo(() => {
    const userMsgs = messages.filter((m) => m.role === "user");
    const withFeedback = userMsgs.filter((m) => Boolean(m.feedback));
    const avgScore =
      withFeedback.length > 0
        ? Math.round(
            withFeedback.reduce((sum, m) => {
              const fb = m.feedback!;
              return (
                sum +
                (fb.grammar.score +
                  fb.vocabulary.score +
                  fb.naturalness.score +
                  fb.clarity.score +
                  fb.subjectAccuracy.score) /
                  5
              );
            }, 0) / withFeedback.length
          )
        : null;
    const elapsedSeconds = Math.max(
      0,
      liveDurationMinutes * 60 - liveRemainingSeconds
    );
    return {
      turns: userMsgs.length,
      avgScore,
      elapsedSeconds,
    };
  }, [messages, liveDurationMinutes, liveRemainingSeconds]);

  const activeModeMeta =
    SPEAKING_MODES.find((m) => m.id === activeMode) ?? SPEAKING_MODES[0];

  const isBeginnerMode = difficulty === "beginner" || difficulty === "A1";

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Speaking & AI Teaching Practice"
        description="Luyện nói 7 chế độ gồm giao tiếp tình huống trực tiếp 3/5/10 phút, AI học sinh, AI Coach và tập giảng theo chính giáo án của bạn — nhẹ nhàng, khuyến khích, không áp lực."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={aiRuntime.configured ? "success" : "warning"}>
              {aiRuntime.configured ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  AI thật: {aiRuntime.provider} ({aiRuntime.model})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Info className="h-3.5 w-3.5" />
                  Chế độ Demo minh họa (Chưa có AI API key)
                </span>
              )}
            </Badge>
            {rateLimitInfo ? (
              <Badge variant="outline">
                Còn {rateLimitInfo.remaining}/{rateLimitInfo.limit} lượt
              </Badge>
            ) : null}
          </div>
        }
      />

      {!aiRuntime.configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950">
          <p className="font-semibold">
            Đang chạy Chế độ Demo Speaking & Browser Speech API
          </p>
          <p className="mt-1 text-amber-900/90">
            Ghi âm microphone, phát lại giọng nói và Speech-to-Text chạy trực tiếp trên trình duyệt; phản hồi AI đang dùng bộ phân tích mẫu phía server (chưa có{" "}
            <code className="rounded bg-amber-100 px-1">GEMINI_API_KEY</code> hoặc{" "}
            <code className="rounded bg-amber-100 px-1">AI_API_KEY</code> trong{" "}
            <code className="rounded bg-amber-100 px-1">.env.local</code>).
          </p>
        </div>
      ) : null}

      {/* 1. Speaking Dashboard — 7 Mode Selector Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {SPEAKING_MODES.map((m) => {
          const Icon = m.icon;
          const active = m.id === activeMode;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveMode(m.id)}
              className={cn(
                "flex flex-col items-start rounded-xl border p-3 text-left transition-all",
                active
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/40"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4",
                  active ? "text-white" : "text-blue-600"
                )}
              />
              <span className="mt-2 text-xs font-bold leading-tight">
                {m.label}
              </span>
              <span
                className={cn(
                  "mt-0.5 line-clamp-1 text-[10px]",
                  active ? "text-blue-100" : "text-slate-500"
                )}
              >
                {m.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Studio Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (4 cols): Mode Settings + Prompts/Tasks + Conversation History */}
        <div className="space-y-4 lg:col-span-4">
          {/* Context & Difficulty Config Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">{activeModeMeta.label}</CardTitle>
              <CardDescription className="text-xs">
                {activeModeMeta.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {/* Difficulty / Beginner Adaptation Selector */}
              <div className="space-y-1">
                <label
                  htmlFor="speaking-difficulty"
                  className="text-xs font-medium text-slate-700"
                >
                  Độ khó & tốc độ AI
                </label>
                <select
                  id="speaking-difficulty"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as SpeakingDifficulty)
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900"
                >
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {isBeginnerMode ? (
                  <p className="text-[11px] text-blue-700">
                    Chế độ người mất gốc: AI dùng câu ngắn, đọc chậm 0.75x, hỏi 1 câu mỗi lần và giải thích tiếng Việt.
                  </p>
                ) : null}
              </div>

              {/* Live Scenario Timed Direct Conversation Controls (3 / 5 / 10 min + Topic / Upload) */}
              {activeMode === "live-scenario" ? (
                <LiveScenarioPanel
                  durationMinutes={liveDurationMinutes}
                  onChangeDuration={(mins) => {
                    setLiveDurationMinutes(mins);
                    setLiveRemainingSeconds(mins * 60);
                    setLiveTimerRunning(false);
                    setLiveSessionEnded(false);
                  }}
                  sourceType={liveSourceType}
                  onChangeSourceType={(src) => setLiveSourceType(src)}
                  selectedPresetId={livePresetId}
                  onSelectPreset={(id) => {
                    setLivePresetId(id);
                    const found = LIVE_SCENARIO_PRESETS.find((p) => p.id === id);
                    if (found) setLiveAiRole(found.aiRole);
                  }}
                  customTopic={liveCustomTopic}
                  onChangeCustomTopic={setLiveCustomTopic}
                  aiRole={liveAiRole}
                  onChangeAiRole={setLiveAiRole}
                  uploadedTitle={liveUploadedTitle}
                  uploadedText={liveUploadedText}
                  onApplyUploadedContent={(title, text) => {
                    setLiveUploadedTitle(title);
                    setLiveUploadedText(text);
                  }}
                  autoSendOnStop={liveAutoSendOnStop}
                  onToggleAutoSend={setLiveAutoSendOnStop}
                  documents={documents}
                  subjects={subjects}
                  onDocumentUploaded={addDocument}
                  onApplyAndStart={() => {
                    startNewSession("live-scenario", {
                      startLiveTimer: true,
                      speakOpener: !liveAutoSendOnStop,
                    });
                    if (liveAutoSendOnStop) {
                      setLiveCallAutoStartSignal((n) => n + 1);
                    }
                  }}
                />
              ) : null}

              {/* Teaching Practice Source Selector: Saved Bilingual Lesson Plans vs Sample Lessons */}
              {activeMode === "teaching-practice" ? (
                <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/40 p-2.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-blue-800">
                    Nguồn nội dung tập giảng
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-white p-1 shadow-xs">
                    <button
                      type="button"
                      onClick={() => setTeachingSource("bilingual-plan")}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors",
                        teachingSource === "bilingual-plan"
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      <Languages className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        Giáo án song ngữ ({savedBilingualPlans.length})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeachingSource("lesson")}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors",
                        teachingSource === "lesson"
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      <BookOpen className="h-3 w-3 shrink-0" />
                      <span className="truncate">Bài học theo môn</span>
                    </button>
                  </div>

                  {teachingSource === "bilingual-plan" ? (
                    loadingBilingualPlans ? (
                      <p className="py-1 text-xs text-slate-500">
                        Đang tải danh sách giáo án song ngữ đã lưu...
                      </p>
                    ) : savedBilingualPlans.length === 0 ? (
                      <div className="space-y-2 rounded-lg border border-dashed border-blue-200 bg-white p-2.5 text-xs text-slate-600">
                        <p>
                          Bạn chưa có giáo án song ngữ nào được lưu. Hãy tải giáo án lên và chuyển song ngữ trước để luyện giảng theo đúng bài dạy của bạn.
                        </p>
                        <Button asChild size="sm" variant="outline" className="h-8 w-full text-xs">
                          <Link href="/bilingual-lesson-plans">
                            <Languages className="h-3.5 w-3.5 text-blue-600" />
                            Mở trang Giáo án song ngữ
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <label
                            htmlFor="speaking-bilingual-plan"
                            className="text-xs font-medium text-slate-700"
                          >
                            Chọn giáo án song ngữ đã lưu
                          </label>
                          <select
                            id="speaking-bilingual-plan"
                            value={selectedBilingualPlan?.id ?? ""}
                            onChange={(e) => {
                              setSelectedBilingualPlanId(e.target.value);
                              setSelectedBilingualBlockIdx(0);
                            }}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                          >
                            {savedBilingualPlans.map((plan) => (
                              <option key={plan.id} value={plan.id}>
                                [{plan.sourceFileType}] {plan.titleVi} ({plan.blocks.length} mục)
                              </option>
                            ))}
                          </select>
                        </div>

                        {selectedBilingualPlan &&
                        selectedBilingualPlan.blocks.length > 0 ? (
                          <div className="space-y-1">
                            <label
                              htmlFor="speaking-bilingual-section"
                              className="text-xs font-medium text-slate-700"
                            >
                              Chọn mục / hoạt động để tập giảng (
                              {Math.min(
                                selectedBilingualBlockIdx + 1,
                                selectedBilingualPlan.blocks.length
                              )}
                              /{selectedBilingualPlan.blocks.length})
                            </label>
                            <select
                              id="speaking-bilingual-section"
                              value={String(
                                Math.min(
                                  selectedBilingualBlockIdx,
                                  selectedBilingualPlan.blocks.length - 1
                                )
                              )}
                              onChange={(e) =>
                                setSelectedBilingualBlockIdx(
                                  Number(e.target.value)
                                )
                              }
                              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                            >
                              {selectedBilingualPlan.blocks.map((blk, idx) => (
                                <option key={blk.id} value={String(idx)}>
                                  {idx + 1}. {blk.sectionTitleVi}
                                </option>
                              ))}
                            </select>

                            <div className="flex items-center gap-1.5 pt-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 flex-1 bg-white text-[11px]"
                                disabled={selectedBilingualBlockIdx <= 0}
                                onClick={() =>
                                  setSelectedBilingualBlockIdx((prev) =>
                                    Math.max(0, prev - 1)
                                  )
                                }
                              >
                                <ChevronLeft className="h-3.5 w-3.5" />
                                Mục trước
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 flex-1 bg-white text-[11px]"
                                disabled={
                                  selectedBilingualBlockIdx >=
                                  selectedBilingualPlan.blocks.length - 1
                                }
                                onClick={() =>
                                  setSelectedBilingualBlockIdx((prev) =>
                                    Math.min(
                                      selectedBilingualPlan.blocks.length - 1,
                                      prev + 1
                                    )
                                  )
                                }
                              >
                                Mục tiếp
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )
                  ) : null}
                </div>
              ) : null}

              {/* Subject / Lesson / Mode-specific controls */}
              {(activeMode === "classroom-english" ||
                activeMode === "subject-conversation" ||
                (activeMode === "teaching-practice" &&
                  teachingSource === "lesson")) ? (
                <>
                  <div className="space-y-1">
                    <label
                      htmlFor="speaking-subject"
                      className="text-xs font-medium text-slate-700"
                    >
                      Môn học
                    </label>
                    <select
                      id="speaking-subject"
                      value={subjectId}
                      onChange={(e) => {
                        const nextSub = e.target.value;
                        setSubjectId(nextSub);
                        const firstLes = lessons.find(
                          (l) => l.subjectId === nextSub
                        );
                        setLessonId(firstLes?.id ?? "");
                      }}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                    >
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="speaking-lesson"
                      className="text-xs font-medium text-slate-700"
                    >
                      Bài học
                    </label>
                    <select
                      id="speaking-lesson"
                      value={lessonId}
                      onChange={(e) => setLessonId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                    >
                      {(subjectLessons.length > 0 ? subjectLessons : lessons).map(
                        (les) => (
                          <option key={les.id} value={les.id}>
                            {les.title}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </>
              ) : null}

              {/* Teaching Practice extra settings: Duration & Scenario */}
              {activeMode === "teaching-practice" ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="teaching-duration"
                        className="text-xs font-medium text-slate-700"
                      >
                        Thời gian luyện
                      </label>
                      <select
                        id="teaching-duration"
                        value={String(practiceMinutes)}
                        onChange={(e) => {
                          const mins = Number(e.target.value);
                          setPracticeMinutes(mins);
                          setRemainingPracticeSeconds(mins * 60);
                          setPracticeTimerRunning(false);
                        }}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                      >
                        {[1, 2, 3, 5].map((m) => (
                          <option key={m} value={String(m)}>
                            {m} phút
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-700">
                        Đồng hồ tập giảng
                      </span>
                      <Button
                        type="button"
                        variant={practiceTimerRunning ? "secondary" : "outline"}
                        size="sm"
                        onClick={() =>
                          setPracticeTimerRunning((prev) => !prev)
                        }
                        className="h-9 w-full text-xs"
                      >
                        <Clock className="h-3.5 w-3.5 text-blue-600" />
                        {String(
                          Math.floor(remainingPracticeSeconds / 60)
                        ).padStart(2, "0")}
                        :
                        {String(remainingPracticeSeconds % 60).padStart(2, "0")}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="teaching-scenario"
                      className="text-xs font-medium text-slate-700"
                    >
                      Tình huống giảng dạy
                    </label>
                    <select
                      id="teaching-scenario"
                      value={teachingScenario}
                      onChange={(e) =>
                        setTeachingScenario(
                          e.target.value as TeachingScenarioType
                        )
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                    >
                      {TEACHING_SCENARIOS.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : null}

              {/* Everyday Topic Picker */}
              {activeMode === "everyday-conversation" ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-700">
                    Chủ đề giao tiếp hằng ngày
                  </p>
                  <div className="space-y-1.5">
                    {EVERYDAY_TOPICS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setEverydayTopic(t)}
                        className={cn(
                          "w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                          everydayTopic === t
                            ? "border-blue-600 bg-blue-50 font-semibold text-blue-900"
                            : "border-slate-200 bg-white text-slate-600 hover:border-blue-200"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Free Conversation Custom Topic */}
              {activeMode === "free-conversation" ? (
                <div className="space-y-2">
                  <label
                    htmlFor="free-topic-input"
                    className="text-xs font-medium text-slate-700"
                  >
                    Chủ đề tự chọn
                  </label>
                  <div className="flex gap-1.5">
                    <Input
                      id="free-topic-input"
                      value={freeTopic}
                      onChange={(e) => setFreeTopic(e.target.value)}
                      placeholder="Nhập chủ đề muốn nói..."
                      className="h-9 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => startNewSession("free-conversation")}
                      className="h-9 shrink-0"
                    >
                      Áp dụng
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {FREE_TOPICS.map((ft) => (
                      <button
                        key={ft}
                        type="button"
                        onClick={() => setFreeTopic(ft)}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-600 hover:border-blue-300 hover:text-blue-700"
                      >
                        {ft}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Practice Sentences Shared Library & AI Document Generator */}
              {activeMode === "practice-sentences" ? (
                <PracticeSentencesManager
                  prompts={sharedPrompts}
                  filteredPrompts={filteredPracticePrompts}
                  activePromptId={activePrompt?.id ?? ""}
                  loadingShared={loadingSharedPrompts}
                  subjectFilter={practiceSubjectFilter}
                  levelFilter={practiceLevelFilter}
                  searchQuery={practiceSearchQuery}
                  onChangeSubjectFilter={setPracticeSubjectFilter}
                  onChangeLevelFilter={setPracticeLevelFilter}
                  onChangeSearchQuery={setPracticeSearchQuery}
                  onSelectPrompt={(id) => setSelectedPromptId(id)}
                  onPromptsGenerated={handlePracticePromptsGenerated}
                  onDeletePrompt={handleDeleteSharedPrompt}
                  subjects={subjects}
                  documents={documents}
                  bilingualPlans={savedBilingualPlans}
                  onDocumentUploaded={addDocument}
                />
              ) : null}

              {/* Auto-speak AI Toggle + Reset Session */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <label
                  htmlFor="auto-speak-switch"
                  className="text-xs font-medium text-slate-700"
                >
                  Tự động đọc phản hồi AI
                </label>
                <Switch
                  id="auto-speak-switch"
                  checked={autoSpeakAi}
                  onCheckedChange={setAutoSpeakAi}
                />
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => startNewSession()}
                className="w-full"
              >
                <Plus className="h-3.5 w-3.5" />
                Bắt đầu hội thoại mới
              </Button>
            </CardContent>
          </Card>

          {/* Conversation History Card (Persisted) */}
          <Card>
            <CardHeader className="pb-2.5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <History className="h-4 w-4 text-blue-600" />
                Lịch sử hội thoại ({speakingSessions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {speakingSessions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Các phiên luyện nói của bạn sẽ tự động lưu tại đây để xem lại bất kỳ lúc nào.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {speakingSessions.slice(0, 6).map((sess) => (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => handleLoadHistorySession(sess)}
                      className={cn(
                        "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                        sess.id === sessionId
                          ? "border-blue-500 bg-blue-50/70"
                          : "border-slate-200 bg-white hover:border-blue-200"
                      )}
                    >
                      <p className="line-clamp-1 text-xs font-semibold text-slate-900">
                        {sess.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {sess.messages.length} lượt •{" "}
                        {new Date(sess.updatedAt).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN (8 cols): Active Task/Sample Card + Chat Thread + Voice Recorder + AI Feedback */}
        <div className="space-y-4 lg:col-span-8">
          {/* Live Scenario Timed Conversation Control Bar & Summary */}
          {activeMode === "live-scenario" ? (
            <Card className="border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/40">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={liveTimerRunning ? "success" : "core"}
                        className="gap-1"
                      >
                        <Radio className="h-3 w-3" />
                        {liveTimerRunning
                          ? "Đang giao tiếp trực tiếp"
                          : liveSessionEnded
                            ? "Đã hoàn thành phiên"
                            : "Sẵn sàng giao tiếp trực tiếp"}
                      </Badge>
                      <Badge variant="outline" className="bg-white">
                        {liveSourceType === "upload"
                          ? "Nguồn: Tài liệu tải lên"
                          : "Nguồn: Chủ đề tình huống"}
                      </Badge>
                      <Badge variant="outline" className="bg-white text-blue-700">
                        Vai AI: {liveScenarioMeta.aiRole.split("(")[0].trim()}
                      </Badge>
                    </div>
                    <h3 className="truncate text-base font-bold text-slate-900">
                      {liveScenarioMeta.title}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {liveScenarioMeta.context}
                    </p>
                  </div>

                  {/* Large Countdown Timer */}
                  <div className="flex shrink-0 flex-col items-center rounded-xl border border-blue-200 bg-white px-4 py-2.5 shadow-xs">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Thời gian còn lại
                    </span>
                    <span
                      className={cn(
                        "font-mono text-2xl font-extrabold tabular-nums",
                        liveRemainingSeconds <= 30 && liveTimerRunning
                          ? "text-red-600"
                          : "text-blue-700"
                      )}
                    >
                      {String(Math.floor(liveRemainingSeconds / 60)).padStart(
                        2,
                        "0"
                      )}
                      :{String(liveRemainingSeconds % 60).padStart(2, "0")}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Mục tiêu {liveDurationMinutes} phút
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <Progress
                  value={Math.min(
                    100,
                    Math.round(
                      ((liveDurationMinutes * 60 - liveRemainingSeconds) /
                        Math.max(1, liveDurationMinutes * 60)) *
                        100
                    )
                  )}
                />

                {/* Live Timer Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {!liveTimerRunning && !liveSessionEnded ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (messages.length <= 1) {
                          startNewSession("live-scenario", {
                            startLiveTimer: true,
                            speakOpener: !liveAutoSendOnStop,
                          });
                          if (liveAutoSendOnStop) {
                            setLiveCallAutoStartSignal((n) => n + 1);
                          }
                        } else {
                          setLiveTimerRunning(true);
                          if (liveAutoSendOnStop) {
                            setLiveCallAutoStartSignal((n) => n + 1);
                          }
                        }
                      }}
                    >
                      <Play className="h-3.5 w-3.5" />
                      {messages.length <= 1
                        ? "Bắt đầu & nghe AI mở lời"
                        : "Tiếp tục đếm giờ"}
                    </Button>
                  ) : null}

                  {liveTimerRunning ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white"
                      onClick={() => setLiveTimerRunning(false)}
                    >
                      <Pause className="h-3.5 w-3.5" />
                      Tạm dừng đồng hồ
                    </Button>
                  ) : null}

                  {!liveSessionEnded && liveSessionStats.turns > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setLiveTimerRunning(false);
                        setLiveSessionEnded(true);
                      }}
                    >
                      <Square className="h-3.5 w-3.5" />
                      Kết thúc & Tổng kết phiên
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      startNewSession("live-scenario", {
                        startLiveTimer: false,
                        speakOpener: false,
                      })
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Làm mới phiên ({liveDurationMinutes} phút)
                  </Button>
                </div>

                {/* Live Session Completion Summary */}
                {liveSessionEnded ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Hoàn thành phiên giao tiếp trực tiếp!
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 bg-white text-xs"
                        onClick={() => {
                          startNewSession("live-scenario", {
                            startLiveTimer: true,
                            speakOpener: !liveAutoSendOnStop,
                          });
                          if (liveAutoSendOnStop) {
                            setLiveCallAutoStartSignal((n) => n + 1);
                          }
                        }}
                      >
                        Luyện phiên mới ({liveDurationMinutes} phút)
                      </Button>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-white/90 p-2 text-center">
                        <p className="text-[10px] text-slate-500">Thời gian nói</p>
                        <p className="text-sm font-bold text-slate-900">
                          {Math.floor(liveSessionStats.elapsedSeconds / 60)}p{" "}
                          {liveSessionStats.elapsedSeconds % 60}s
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/90 p-2 text-center">
                        <p className="text-[10px] text-slate-500">Số lượt giao tiếp</p>
                        <p className="text-sm font-bold text-slate-900">
                          {liveSessionStats.turns} lượt
                        </p>
                      </div>
                      <div className="rounded-lg bg-white/90 p-2 text-center">
                        <p className="text-[10px] text-slate-500">Điểm trung bình</p>
                        <p className="text-sm font-bold text-blue-700">
                          {liveSessionStats.avgScore !== null
                            ? `${liveSessionStats.avgScore}/100`
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {/* Mode-specific Highlight Card (Practice Sentences model OR Teaching Practice Mission) */}
          {activeMode === "practice-sentences" && activePrompt ? (
            <Card className="border-blue-200/80 bg-blue-50/40">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={LEARNING_LEVELS[activePrompt.level].badgeVariant}
                    >
                      {LEARNING_LEVELS[activePrompt.level].label}
                    </Badge>
                    {activePrompt.lessonTitle ? (
                      <Badge variant="outline" className="bg-white text-slate-700">
                        <BookOpen className="mr-1 h-3 w-3 text-blue-600" />
                        {activePrompt.lessonTitle}
                      </Badge>
                    ) : null}
                    {!activePrompt.isSystemSeed ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-200 bg-emerald-50 text-emerald-800"
                      >
                        <Users className="mr-1 h-3 w-3" />
                        Kho chung • {activePrompt.contributorName || "Giáo viên"}
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-xs text-slate-500">
                    {activePrompt.subjectName} • ~{activePrompt.estimatedSeconds}s
                  </span>
                </div>
                <p className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
                  {activePrompt.sampleAnswerEnglish}
                </p>
                {activePrompt.phoneticGuide ? (
                  <p className="text-xs font-medium text-blue-700">
                    {activePrompt.phoneticGuide}
                  </p>
                ) : null}
                <p className="text-xs text-slate-700">
                  Nghĩa: “{activePrompt.teacherCueVietnamese}”
                </p>
                {activePrompt.scenario ? (
                  <p className="rounded-lg border border-blue-100 bg-white/80 px-3 py-1.5 text-[11px] text-slate-600">
                    <strong className="text-slate-700">Tình huống lớp học:</strong>{" "}
                    {activePrompt.scenario}
                  </p>
                ) : null}
                {activePrompt.keyTips.length > 0 ? (
                  <div className="rounded-lg border border-indigo-100 bg-white/80 px-3 py-2 text-[11px] text-slate-600">
                    <p className="font-semibold text-indigo-800">
                      Mẹo phát âm & ngữ điệu:
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {activePrompt.keyTips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        audioService.playNormal(
                          activePrompt.sampleAnswerEnglish,
                          {
                            lang: teacher.preferredVoice,
                          }
                        )
                      }
                    >
                      <Volume2 className="h-4 w-4" />
                      Nghe câu mẫu (1.0x)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white"
                      onClick={() =>
                        audioService.playSlow(activePrompt.sampleAnswerEnglish, {
                          lang: teacher.preferredVoice,
                        })
                      }
                    >
                      <Turtle className="h-4 w-4 text-blue-600" />
                      Nghe chậm (0.7x)
                    </Button>
                  </div>

                  {filteredPracticePrompts.length > 1 ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 bg-white px-2.5 text-xs"
                        disabled={activePromptIndex <= 0}
                        onClick={() => {
                          if (activePromptIndex > 0) {
                            setSelectedPromptId(
                              filteredPracticePrompts[activePromptIndex - 1].id
                            );
                          }
                        }}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Câu trước
                      </Button>
                      <span className="text-[11px] font-medium text-slate-500">
                        {activePromptIndex >= 0 ? activePromptIndex + 1 : 1}/
                        {filteredPracticePrompts.length}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 bg-white px-2.5 text-xs"
                        disabled={
                          activePromptIndex < 0 ||
                          activePromptIndex >= filteredPracticePrompts.length - 1
                        }
                        onClick={() => {
                          if (
                            activePromptIndex >= 0 &&
                            activePromptIndex <
                              filteredPracticePrompts.length - 1
                          ) {
                            setSelectedPromptId(
                              filteredPracticePrompts[activePromptIndex + 1].id
                            );
                          }
                        }}
                      >
                        Câu tiếp
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {activeMode === "teaching-practice" ? (
            <Card className="border-blue-200/80 bg-gradient-to-br from-blue-50/70 via-white to-white">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="core">
                      <Sparkles className="mr-1 h-3 w-3" />
                      Nhiệm vụ tập giảng (AI Task)
                    </Badge>
                    {isUsingBilingualPlan && selectedBilingualPlan ? (
                      <Badge variant="outline" className="bg-white text-blue-700">
                        <Languages className="mr-1 h-3 w-3" />
                        Giáo án song ngữ • Mục{" "}
                        {Math.min(
                          selectedBilingualBlockIdx + 1,
                          selectedBilingualPlan.blocks.length
                        )}
                        /{selectedBilingualPlan.blocks.length}
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {isUsingBilingualPlan
                      ? selectedBilingualPlan?.subjectName || activeSubject?.name
                      : activeSubject?.name}{" "}
                    • {practiceMinutes} phút
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 sm:text-lg">
                  “{computedTeachingTask}”
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="bg-white"
                    onClick={() =>
                      audioService.playNormal(computedTeachingTask, {
                        lang: teacher.preferredVoice,
                      })
                    }
                  >
                    <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                    Nghe nhiệm vụ
                  </Button>
                  {isUsingBilingualPlan && activeBilingualBlock ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white"
                      onClick={() =>
                        setShowBilingualReference((prev) => !prev)
                      }
                    >
                      {showBilingualReference ? (
                        <EyeOff className="h-3.5 w-3.5 text-slate-600" />
                      ) : (
                        <Eye className="h-3.5 w-3.5 text-blue-600" />
                      )}
                      {showBilingualReference
                        ? "Ẩn nội dung giáo án (Tập nói tự nhớ)"
                        : "Hiện nội dung song ngữ để tham khảo"}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => startNewSession("teaching-practice")}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Làm mới phiên tập giảng
                  </Button>
                </div>

                {/* Collapsible Bilingual Section Reference Panel */}
                {isUsingBilingualPlan &&
                activeBilingualBlock &&
                showBilingualReference ? (
                  <div className="mt-2 space-y-3 rounded-xl border border-blue-200/80 bg-white p-3.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {activeBilingualBlock.sectionTitleVi}
                        </p>
                        <p className="text-xs font-medium text-blue-700">
                          {activeBilingualBlock.sectionTitleEn}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() =>
                            audioService.playNormal(
                              activeBilingualBlock.english
                                .replace(/\|/g, " ")
                                .replace(/<br\s*\/?>/gi, ". "),
                              { lang: teacher.preferredVoice }
                            )
                          }
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Nghe mẫu mục này
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() =>
                            audioService.playSlow(
                              activeBilingualBlock.english
                                .replace(/\|/g, " ")
                                .replace(/<br\s*\/?>/gi, ". "),
                              { lang: teacher.preferredVoice }
                            )
                          }
                        >
                          <Turtle className="h-3.5 w-3.5 text-blue-600" />
                          Chậm (0.7x)
                        </Button>
                      </div>
                    </div>

                    <div className="grid max-h-60 gap-3 overflow-y-auto pr-1 text-xs md:grid-cols-2">
                      <div className="space-y-1.5 rounded-lg bg-slate-50 p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Nội dung Tiếng Việt (Giáo án gốc)
                        </p>
                        {parseBilingualContentSegments(
                          activeBilingualBlock.vietnamese
                        ).map((seg, sIdx) =>
                          seg.type === "table" ? (
                            <div
                              key={sIdx}
                              className="overflow-x-auto rounded border border-slate-200 bg-white"
                            >
                              <table className="w-full border-collapse text-[11px]">
                                <tbody>
                                  {seg.rows.map((row, rIdx) => (
                                    <tr
                                      key={rIdx}
                                      className={
                                        rIdx === 0
                                          ? "bg-slate-100 font-semibold"
                                          : ""
                                      }
                                    >
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className="border border-slate-200 px-1.5 py-1 align-top"
                                        >
                                          {splitCellLines(cell).join(" • ")}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p
                              key={sIdx}
                              className="whitespace-pre-wrap leading-relaxed text-slate-700"
                            >
                              {seg.text}
                            </p>
                          )
                        )}
                      </div>

                      <div className="space-y-1.5 rounded-lg bg-blue-50/50 p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">
                          Nội dung Tiếng Anh (Bản song ngữ để tập giảng)
                        </p>
                        {parseBilingualContentSegments(
                          activeBilingualBlock.english
                        ).map((seg, sIdx) =>
                          seg.type === "table" ? (
                            <div
                              key={sIdx}
                              className="overflow-x-auto rounded border border-blue-200 bg-white"
                            >
                              <table className="w-full border-collapse text-[11px]">
                                <tbody>
                                  {seg.rows.map((row, rIdx) => (
                                    <tr
                                      key={rIdx}
                                      className={
                                        rIdx === 0
                                          ? "bg-blue-100/70 font-semibold text-blue-950"
                                          : ""
                                      }
                                    >
                                      {row.map((cell, cIdx) => (
                                        <td
                                          key={cIdx}
                                          className="border border-blue-200 px-1.5 py-1 align-top"
                                        >
                                          {splitCellLines(cell).join(" • ")}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p
                              key={sIdx}
                              className="whitespace-pre-wrap leading-relaxed text-slate-900"
                            >
                              {seg.text}
                            </p>
                          )
                        )}
                      </div>
                    </div>

                    {activeBilingualBlock.classroomCues.length > 0 ? (
                      <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-2.5">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
                          Câu gợi ý nói trên lớp cho mục này (bấm để nghe mẫu)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {activeBilingualBlock.classroomCues.map(
                            (cue, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                onClick={() =>
                                  audioService.playNormal(cue, {
                                    lang: teacher.preferredVoice,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-left text-[11px] italic text-indigo-900 hover:bg-indigo-50"
                              >
                                <Volume2 className="h-3 w-3 shrink-0 text-indigo-600" />
                                &ldquo;{cue}&rdquo;
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ) : null}

                    {activeBilingualBlock.keyTerms.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Thuật ngữ cần nhấn mạnh:
                        </span>
                        {activeBilingualBlock.keyTerms.map((term, tIdx) => (
                          <button
                            key={tIdx}
                            type="button"
                            onClick={() =>
                              audioService.playNormal(term.termEn, {
                                lang: teacher.preferredVoice,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700 hover:border-blue-300"
                          >
                            <strong className="text-blue-700">
                              {term.termEn}
                            </strong>
                            {term.ipa ? (
                              <span className="text-slate-400">{term.ipa}</span>
                            ) : null}
                            <span>= {term.termVi}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {/* Conversation Thread */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm sm:text-base">
                  Hội thoại luyện nói ({messages.length} lượt)
                </CardTitle>
                <Badge variant="outline">
                  Chủ đề: {activeTopic.slice(0, 42)}
                  {activeTopic.length > 42 ? "..." : ""}
                </Badge>
              </div>
            </CardHeader>
            <CardContent
              ref={chatScrollRef}
              className="max-h-[420px] overflow-y-auto bg-slate-50/40 p-4"
            >
              <SpeakingChatPanel
                messages={messages}
                preferredLang={teacher.preferredVoice}
                autoShowViHelper={isBeginnerMode}
                selectedFeedbackMessageId={selectedFeedbackMessageId}
                onSelectFeedbackMessage={(id) =>
                  setSelectedFeedbackMessageId(id)
                }
              />
            </CardContent>
          </Card>

          {apiError ? (
            <ErrorBanner title="Không thể gửi phản hồi" description={apiError} />
          ) : null}

          {/* Voice Interface: Hands-Free Live Call in Live Scenario mode OR Push-to-Talk Voice Recorder */}
          {activeMode === "live-scenario" && liveAutoSendOnStop ? (
            <HandsFreeCallPanel
              lang={teacher.preferredVoice}
              isBeginnerMode={isBeginnerMode}
              sessionEnded={liveSessionEnded}
              openingMessage={
                messages[0]?.role === "ai"
                  ? {
                      text: messages[0].text,
                      suggestedSpeed:
                        messages[0].suggestedSpeed ?? (isBeginnerMode ? 0.75 : 0.92),
                    }
                  : null
              }
              aiRoleLabel={liveScenarioMeta.aiRole}
              autoStartSignal={liveCallAutoStartSignal}
              quickStarterPhrase={quickStarterPhrase}
              onCallActiveChange={(active) => {
                if (active && !liveSessionEnded && liveRemainingSeconds > 0) {
                  setLiveTimerRunning(true);
                } else if (!active) {
                  setLiveTimerRunning(false);
                }
              }}
              onEndSession={() => {
                setLiveTimerRunning(false);
                if (liveSessionStats.turns > 0) {
                  setLiveSessionEnded(true);
                }
              }}
              onSubmitTurn={(payload) =>
                handleSubmitTurn(payload, { skipAutoSpeak: true })
              }
            />
          ) : (
            <VoiceRecorderPanel
              lang={teacher.preferredVoice}
              isSubmitting={isSubmitting}
              autoSendOnStop={false}
              onRecordingStart={() => {
                if (
                  activeMode === "live-scenario" &&
                  !liveTimerRunning &&
                  !liveSessionEnded &&
                  liveRemainingSeconds > 0
                ) {
                  setLiveTimerRunning(true);
                }
              }}
              quickStarterPhrase={quickStarterPhrase}
              onSubmitTurn={(payload) => void handleSubmitTurn(payload)}
            />
          )}

          {/* Detailed AI Feedback + 3-Level Suggestions + Honest Pronunciation Metrics */}
          {selectedFeedback ? (
            <AiFeedbackPanel
              feedback={selectedFeedback}
              preferredLang={teacher.preferredVoice}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
