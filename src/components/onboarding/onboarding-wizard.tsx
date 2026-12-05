"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  Sparkles,
  Target,
  Upload,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ErrorBanner } from "@/components/ui/state-banner";
import {
  COUNTRY_OPTIONS,
  DAILY_STUDY_MINUTES_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  ENGLISH_LEVEL_OPTIONS,
  getEnglishLevelLabel,
  getGoalLabel,
  LEARNING_GOAL_OPTIONS,
} from "@/config/profile-options";
import { getSubjectIcon } from "@/lib/subject-icons";
import {
  computeInitials,
  minutesToDailySentenceTarget,
} from "@/lib/supabase/profile-mapper";
import { cn } from "@/lib/utils";
import {
  enterDemoMode,
  persistProfileToBackend,
  signOutUser,
} from "@/services/auth/auth-service";
import type {
  AuthMode,
  DailyStudyMinutesOption,
  EducationLevel,
  EnglishProficiencyLevel,
  LearningGoalId,
  SubjectItem,
  TeacherProfile,
} from "@/types";

const DEMO_STORE_KEY = "teacher_english_ai_stage4_v1";
const DEMO_DRAFT_KEY = "teacher_english_ai_onboarding_draft";

const STEPS = [
  { id: 1, label: "Thông tin", icon: User },
  { id: 2, label: "Môn học", icon: BookOpen },
  { id: 3, label: "Trình độ", icon: GraduationCap },
  { id: 4, label: "Mục tiêu", icon: Target },
  { id: 5, label: "Thời gian", icon: Clock },
  { id: 6, label: "Hoàn tất", icon: CheckCircle2 },
] as const;

interface OnboardingWizardProps {
  authMode: AuthMode;
  initialProfile: TeacherProfile;
  allSubjects: SubjectItem[];
}

export function OnboardingWizard({
  authMode,
  initialProfile,
  allSubjects,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Step 1
  const [displayName, setDisplayName] = useState(initialProfile.displayName);
  const [email, setEmail] = useState(initialProfile.email);
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    initialProfile.educationLevel
  );
  const [schoolName, setSchoolName] = useState(initialProfile.schoolName);
  const [country, setCountry] = useState(initialProfile.country || "Việt Nam");

  // Step 2
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(
    initialProfile.activeSubjectIds.length > 0
      ? initialProfile.activeSubjectIds
      : ["sub-informatics"]
  );

  // Step 3
  const [englishLevel, setEnglishLevel] = useState<EnglishProficiencyLevel>(
    initialProfile.englishStartLevel || "beginner"
  );

  // Step 4
  const [learningGoals, setLearningGoals] = useState<LearningGoalId[]>(
    initialProfile.learningGoals.length > 0
      ? initialProfile.learningGoals
      : ["basic-communication", "subject-vocabulary"]
  );

  // Step 5
  const [dailyMinutes, setDailyMinutes] = useState<DailyStudyMinutesOption>(
    initialProfile.dailyGoalMinutes || 15
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hydrate optional draft name/email entered on /register in Demo Mode
  useEffect(() => {
    if (authMode !== "demo") return;
    try {
      const raw = window.localStorage.getItem(DEMO_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { displayName?: string; email?: string };
        if (draft.displayName) setDisplayName(draft.displayName);
        if (draft.email) setEmail(draft.email);
      }
    } catch {
      // Ignore draft parse errors
    }
  }, [authMode]);

  const selectedSubjects = useMemo(
    () => allSubjects.filter((s) => selectedSubjectIds.includes(s.id)),
    [allSubjects, selectedSubjectIds]
  );

  const selectedLevelOption = useMemo(
    () =>
      ENGLISH_LEVEL_OPTIONS.find((item) => item.value === englishLevel) ??
      ENGLISH_LEVEL_OPTIONS[0],
    [englishLevel]
  );

  const toggleSubjectId = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleGoalId = (goalId: LearningGoalId) => {
    setLearningGoals((prev) =>
      prev.includes(goalId)
        ? prev.filter((item) => item !== goalId)
        : [...prev, goalId]
    );
  };

  const canGoNext = useMemo(() => {
    if (step === 1) return displayName.trim().length >= 2;
    if (step === 2) return selectedSubjectIds.length > 0;
    if (step === 4) return learningGoals.length > 0;
    return true;
  }, [step, displayName, selectedSubjectIds.length, learningGoals.length]);

  const handleNext = () => {
    setError(null);
    if (!canGoNext) {
      if (step === 1) setError("Vui lòng nhập tên hiển thị tối thiểu 2 ký tự.");
      if (step === 2) setError("Vui lòng chọn ít nhất 1 môn học.");
      if (step === 4) setError("Vui lòng chọn ít nhất 1 mục tiêu học tập.");
      return;
    }
    setStep((prev) => Math.min(6, prev + 1));
  };

  const handleComplete = async (destination: "/dashboard" | "/learning" | "/documents") => {
    setError(null);
    setSaving(true);

    try {
      const primarySubject = selectedSubjects[0];
      const cleanName = displayName.trim() || "Giáo viên";
      const subjectNames = selectedSubjects.slice(0, 2).map((s) => s.name).join(" & ");

      const updatedProfile: TeacherProfile = {
        ...initialProfile,
        displayName: cleanName,
        fullName: cleanName,
        email: email.trim() || initialProfile.email,
        roleTitle: subjectNames
          ? `Giáo viên ${subjectNames}`
          : `Giáo viên ${educationLevel}`,
        educationLevel,
        schoolName: schoolName.trim(),
        country,
        primarySubjectId: primarySubject?.id ?? "sub-informatics",
        activeSubjectIds: selectedSubjectIds,
        englishStartLevel: englishLevel,
        learningGoals,
        dailyGoalMinutes: dailyMinutes,
        dailyGoalSentences: minutesToDailySentenceTarget(dailyMinutes),
        onboardingCompleted: true,
        avatarInitials: computeInitials(cleanName, email),
      };

      if (authMode === "supabase") {
        const result = await persistProfileToBackend(updatedProfile);
        if (!result.ok) {
          setSaving(false);
          setError(result.error ?? "Không thể lưu hồ sơ lên Supabase.");
          return;
        }
      } else {
        // Safe Demo Mode: persist locally and promote demo cookie from onboarding -> authenticated
        try {
          const existingRaw = window.localStorage.getItem(DEMO_STORE_KEY);
          const existing = existingRaw
            ? (JSON.parse(existingRaw) as Record<string, unknown>)
            : {};
          const syncedSubjects = allSubjects.map((sub) => ({
            ...sub,
            isSelected: selectedSubjectIds.includes(sub.id),
          }));
          window.localStorage.setItem(
            DEMO_STORE_KEY,
            JSON.stringify({
              ...existing,
              teacher: updatedProfile,
              subjects: syncedSubjects,
            })
          );
          window.localStorage.removeItem(DEMO_DRAFT_KEY);
        } catch {
          // Ignore storage errors
        }
        await enterDemoMode("authenticated");
      }

      // Full navigation avoids stale Next.js App Router redirect cache (/dashboard -> /onboarding)
      window.location.assign(destination);
    } catch (err) {
      setSaving(false);
      setError(
        err instanceof Error
          ? `Lỗi kết nối khi lưu hồ sơ: ${err.message}`
          : "Đã xảy ra lỗi không mong muốn khi hoàn tất hồ sơ. Vui lòng thử lại."
      );
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.push("/login?notice=signed-out");
    router.refresh();
  };

  const progressPercent = Math.round((step / STEPS.length) * 100);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-slate-50 to-white">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" />
          <div className="flex items-center gap-2">
            <Badge variant={authMode === "supabase" ? "success" : "warning"}>
              {authMode === "supabase" ? "Supabase Auth" : "Chế độ Demo"}
            </Badge>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Đăng xuất
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Stepper progress */}
        <div className="mb-6 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>
              Bước {step} / {STEPS.length}: {STEPS[step - 1].label}
            </span>
            <span className="text-blue-700">{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} />

          <div className="grid grid-cols-6 gap-1.5 pt-1">
            {STEPS.map((item) => {
              const Icon = item.icon;
              const isCurrent = item.id === step;
              const isDone = item.id < step;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center text-[11px] font-medium",
                    isCurrent && "bg-blue-50 text-blue-700",
                    isDone && "text-blue-600",
                    !isCurrent && !isDone && "text-slate-400"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {error ? (
          <div className="mb-4">
            <ErrorBanner title={error} />
          </div>
        ) : null}

        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-5 sm:p-8">
            {/* STEP 1: Teacher Info */}
            {step === 1 ? (
              <div className="space-y-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Chào mừng bạn đến với Teacher English AI
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Hãy giới thiệu ngắn gọn để chúng tôi cá nhân hóa không gian học phù hợp nhất với bạn.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="onb-name"
                      className="text-xs font-medium text-slate-700"
                    >
                      Tên hiển thị <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="onb-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ví dụ: Cô Minh Anh hoặc Thầy Quốc Bảo"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="onb-edu-level"
                      className="text-xs font-medium text-slate-700"
                    >
                      Cấp học đang giảng dạy
                    </label>
                    <select
                      id="onb-edu-level"
                      value={educationLevel}
                      onChange={(e) =>
                        setEducationLevel(e.target.value as EducationLevel)
                      }
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    >
                      {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="onb-country"
                      className="text-xs font-medium text-slate-700"
                    >
                      Quốc gia
                    </label>
                    <select
                      id="onb-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="onb-school"
                      className="text-xs font-medium text-slate-700"
                    >
                      Trường học / Đơn vị công tác{" "}
                      <span className="font-normal text-slate-400">
                        (không bắt buộc)
                      </span>
                    </label>
                    <Input
                      id="onb-school"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="Ví dụ: THPT Nguyễn Huệ, THCS Chu Văn An..."
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {/* STEP 2: Subjects */}
            {step === 2 ? (
              <div className="space-y-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Bạn đang giảng dạy những môn nào?
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Có thể chọn nhiều môn. AI sẽ ưu tiên tạo từ vựng và mẫu câu sát với môn bạn chọn.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {allSubjects.map((subject) => {
                    const selected = selectedSubjectIds.includes(subject.id);
                    const Icon = getSubjectIcon(subject.slug);
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => toggleSubjectId(subject.id)}
                        className={cn(
                          "flex items-center justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all",
                          selected
                            ? "border-blue-600 bg-blue-50/70 text-blue-950 shadow-sm"
                            : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                              selected
                                ? "bg-blue-600 text-white"
                                : "bg-blue-50 text-blue-600"
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {subject.name}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {subject.englishName}
                            </p>
                          </div>
                        </div>
                        {selected ? (
                          <Check className="h-4 w-4 shrink-0 text-blue-600" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* STEP 3: English Level */}
            {step === 3 ? (
              <div className="space-y-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Trình độ tiếng Anh hiện tại của bạn?
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Đừng lo nếu bạn đã lâu chưa dùng tiếng Anh — mọi bài học đều có phiên âm, dịch nghĩa và tốc độ đọc chậm.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {ENGLISH_LEVEL_OPTIONS.map((option) => {
                    const active = englishLevel === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setEnglishLevel(option.value)}
                        className={cn(
                          "flex flex-col rounded-xl border p-4 text-left transition-all",
                          active
                            ? "border-blue-600 bg-blue-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {option.label}
                          </span>
                          {active ? (
                            <CheckCircle2 className="h-4 w-4 text-blue-600" />
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* STEP 4: Goals */}
            {step === 4 ? (
              <div className="space-y-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Mục tiêu học tiếng Anh của bạn là gì?
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Bạn có thể chọn nhiều mục tiêu để hệ thống gợi ý đúng cấp độ câu cần luyện.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {LEARNING_GOAL_OPTIONS.map((goal) => {
                    const selected = learningGoals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => toggleGoalId(goal.id)}
                        className={cn(
                          "flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all",
                          selected
                            ? "border-blue-600 bg-blue-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        )}
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {goal.label}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {goal.description}
                          </p>
                        </div>
                        <div
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-300 bg-white"
                          )}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" /> : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* STEP 5: Study Time */}
            {step === 5 ? (
              <div className="space-y-5">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Mỗi ngày bạn có thể dành bao nhiêu thời gian?
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Chỉ cần vài phút đều đặn mỗi ngày sẽ hiệu quả hơn học dồn. Bạn có thể thay đổi bất cứ lúc nào.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {DAILY_STUDY_MINUTES_OPTIONS.map((opt) => {
                    const active = dailyMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDailyMinutes(opt.value)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border p-4 text-left transition-all",
                          active
                            ? "border-blue-600 bg-blue-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        )}
                      >
                        <div>
                          <p className="text-base font-bold text-slate-900">
                            {opt.label}{" "}
                            <span className="text-xs font-normal text-slate-500">
                              / ngày
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {opt.subtitle}
                          </p>
                        </div>
                        {active ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                        ) : (
                          <Clock className="h-4 w-4 shrink-0 text-slate-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* STEP 6: Summary & Ready to Start */}
            {step === 6 ? (
              <div className="space-y-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                      Hồ sơ học tập của bạn đã sẵn sàng!
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Dưới đây là lộ trình tiếng Anh cá nhân hóa dành cho{" "}
                      <span className="font-semibold text-slate-900">
                        {displayName}
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-5 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Giáo viên</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {displayName} • {educationLevel}
                    </p>
                    <p className="text-xs text-slate-600">
                      {schoolName ? `${schoolName}, ` : ""}
                      {country}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Trình độ & Thời gian
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {getEnglishLevelLabel(englishLevel)}
                    </p>
                    <p className="text-xs text-slate-600">
                      {dailyMinutes} phút / ngày • ~
                      {minutesToDailySentenceTarget(dailyMinutes)} câu mỗi ngày
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium text-slate-500">
                      Môn học giảng dạy ({selectedSubjects.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {selectedSubjects.map((sub) => (
                        <Badge key={sub.id} variant="default">
                          {sub.name}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium text-slate-500">
                      Mục tiêu ưu tiên ({learningGoals.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {learningGoals.map((goalId) => (
                        <Badge key={goalId} variant="outline">
                          {getGoalLabel(goalId)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                    Gợi ý bắt đầu từ AI
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    Bắt đầu từ cấp độ{" "}
                    <span className="font-bold text-blue-700">
                      {selectedLevelOption.recommendedStartLevel}
                    </span>{" "}
                    với môn{" "}
                    <span className="font-semibold text-slate-900">
                      {selectedSubjects[0]?.name ?? "chuyên môn của bạn"}
                    </span>
                    . Bạn có thể vào Dashboard xem lộ trình hôm nay hoặc tải ngay một giáo án lên.
                  </p>
                </div>

                {error ? (
                  <ErrorBanner title={error} />
                ) : null}

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    type="button"
                    size="lg"
                    className="flex-1"
                    disabled={saving}
                    onClick={() => handleComplete("/dashboard")}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Hoàn tất & Vào Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    disabled={saving}
                    onClick={() => handleComplete("/documents")}
                  >
                    <Upload className="h-4 w-4" />
                    Tải giáo án đầu tiên
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Navigation Footer for steps 1..5 */}
            {step < 6 ? (
              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={step === 1}
                  onClick={() => {
                    setError(null);
                    setStep((prev) => Math.max(1, prev - 1));
                  }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Quay lại
                </Button>

                <Button type="button" onClick={handleNext}>
                  {step === 5 ? "Xem hồ sơ hoàn tất" : "Tiếp tục"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="mt-4 flex justify-start">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={() => setStep(5)}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Chỉnh sửa lại các bước trước
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
