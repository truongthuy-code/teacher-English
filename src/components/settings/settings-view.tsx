"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  LogOut,
  RotateCcw,
  Save,
  Sparkles,
  Volume2,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useDemoStore } from "@/components/providers/demo-store-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Separator } from "@/components/ui/separator";
import { ErrorBanner, SuccessBanner } from "@/components/ui/state-banner";
import { Switch } from "@/components/ui/switch";
import {
  COUNTRY_OPTIONS,
  DAILY_STUDY_MINUTES_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  ENGLISH_LEVEL_OPTIONS,
  LEARNING_GOAL_OPTIONS,
  PREFERRED_VOICE_OPTIONS,
  UI_LANGUAGE_OPTIONS,
} from "@/config/profile-options";
import { speakEnglishText } from "@/lib/speech";
import { getSubjectIcon } from "@/lib/subject-icons";
import {
  computeInitials,
  minutesToDailySentenceTarget,
} from "@/lib/supabase/profile-mapper";
import { cn } from "@/lib/utils";
import {
  persistProfileToBackend,
  signOutUser,
} from "@/services/auth/auth-service";
import type {
  DailyStudyMinutesOption,
  EducationLevel,
  EnglishProficiencyLevel,
  LearningGoalId,
  PreferredVoice,
  UiLanguage,
} from "@/types";

export function SettingsView() {
  const router = useRouter();
  const {
    authMode,
    teacher,
    subjects,
    setSelectedSubjectIds,
    updateTeacherProfile,
    resetDemoData,
  } = useDemoStore();

  const [displayName, setDisplayName] = useState(teacher.displayName);
  const [fullName, setFullName] = useState(teacher.fullName);
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    teacher.educationLevel
  );
  const [schoolName, setSchoolName] = useState(teacher.schoolName);
  const [country, setCountry] = useState(teacher.country);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    subjects.filter((s) => s.isSelected).map((s) => s.id)
  );
  const [englishLevel, setEnglishLevel] = useState<EnglishProficiencyLevel>(
    teacher.englishStartLevel
  );
  const [learningGoals, setLearningGoals] = useState<LearningGoalId[]>(
    teacher.learningGoals
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] =
    useState<DailyStudyMinutesOption>(teacher.dailyGoalMinutes);
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(teacher.uiLanguage);
  const [preferredVoice, setPreferredVoice] = useState<PreferredVoice>(
    teacher.preferredVoice
  );
  const [speechRate, setSpeechRate] = useState(teacher.preferredSpeechRate);
  const [showPhoneticByDefault, setShowPhoneticByDefault] = useState(true);
  const [showVietnameseByDefault, setShowVietnameseByDefault] = useState(true);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(teacher.displayName);
    setFullName(teacher.fullName);
    setEducationLevel(teacher.educationLevel);
    setSchoolName(teacher.schoolName);
    setCountry(teacher.country);
    setEnglishLevel(teacher.englishStartLevel);
    setLearningGoals(teacher.learningGoals);
    setDailyGoalMinutes(teacher.dailyGoalMinutes);
    setUiLanguage(teacher.uiLanguage);
    setPreferredVoice(teacher.preferredVoice);
    setSpeechRate(teacher.preferredSpeechRate);
  }, [teacher]);

  const toggleSubject = (subjectId: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subjectId)
        ? prev.filter((id) => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  const toggleGoal = (goalId: LearningGoalId) => {
    setLearningGoals((prev) =>
      prev.includes(goalId)
        ? prev.filter((id) => id !== goalId)
        : [...prev, goalId]
    );
  };

  const handlePreviewVoice = () => {
    const voiceOption =
      PREFERRED_VOICE_OPTIONS.find((v) => v.value === preferredVoice) ??
      PREFERRED_VOICE_OPTIONS[0];
    speakEnglishText(voiceOption.sampleText, {
      lang: preferredVoice,
      rate: speechRate,
    });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSavedNotice(null);
    setSaving(true);

    const cleanDisplay = displayName.trim() || teacher.displayName;
    const cleanFull = fullName.trim() || cleanDisplay;
    const chosenNames = subjects
      .filter((s) => selectedSubjects.includes(s.id))
      .slice(0, 2)
      .map((s) => s.name)
      .join(" & ");

    const nextProfile = {
      displayName: cleanDisplay,
      fullName: cleanFull,
      educationLevel,
      schoolName: schoolName.trim(),
      country,
      roleTitle: chosenNames
        ? `Giáo viên ${chosenNames}`
        : `Giáo viên ${educationLevel}`,
      activeSubjectIds: selectedSubjects,
      primarySubjectId: selectedSubjects[0] ?? teacher.primarySubjectId,
      englishStartLevel: englishLevel,
      learningGoals,
      dailyGoalMinutes,
      dailyGoalSentences: minutesToDailySentenceTarget(dailyGoalMinutes),
      uiLanguage,
      preferredVoice,
      preferredSpeechRate: speechRate,
      onboardingCompleted: true,
      avatarInitials: computeInitials(cleanDisplay, teacher.email),
    };

    if (authMode === "supabase") {
      const result = await persistProfileToBackend(nextProfile);
      if (!result.ok) {
        setSaving(false);
        setErrorMessage(result.error ?? "Không thể lưu hồ sơ lên Supabase.");
        return;
      }
    }

    updateTeacherProfile(nextProfile);
    setSelectedSubjectIds(selectedSubjects);
    setSaving(false);
    setSavedNotice(
      authMode === "supabase"
        ? "Đã lưu hồ sơ giáo viên lên Supabase thành công."
        : "Đã lưu hồ sơ giáo viên và đồng bộ lên Dashboard (Chế độ Demo cục bộ)."
    );
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.push("/login?notice=signed-out");
    router.refresh();
  };

  const handleResetDemo = () => {
    resetDemoData();
    setSavedNotice("Đã khôi phục toàn bộ dữ liệu mẫu mặc định.");
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Hồ sơ giáo viên & Cài đặt"
        description="Cập nhật thông tin cá nhân, môn giảng dạy, trình độ, mục tiêu và giọng đọc mong muốn."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/onboarding">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Chạy lại Onboarding
              </Link>
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Lưu thay đổi
            </Button>
          </div>
        }
      />

      {errorMessage ? <ErrorBanner title={errorMessage} /> : null}
      {savedNotice ? (
        <SuccessBanner
          title={savedNotice}
          action={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSavedNotice(null)}
            >
              Đóng
            </Button>
          }
        />
      ) : null}

      {/* 1. Basic Profile */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle>Thông tin giáo viên</CardTitle>
            <CardDescription>
              Hồ sơ gắn với tài khoản của riêng bạn (được bảo vệ bằng RLS khi nối Supabase)
            </CardDescription>
          </div>
          <Badge variant={authMode === "supabase" ? "success" : "warning"}>
            {authMode === "supabase" ? "Supabase Profile" : "Chế độ Demo"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14">
                <AvatarFallback className="text-base">
                  {computeInitials(displayName, teacher.email)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {displayName}
                </p>
                <p className="text-xs text-slate-500">{teacher.email}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              className="text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </Button>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="set-display-name"
                className="text-xs font-medium text-slate-700"
              >
                Tên hiển thị
              </label>
              <Input
                id="set-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="set-full-name"
                className="text-xs font-medium text-slate-700"
              >
                Họ và tên đầy đủ
              </label>
              <Input
                id="set-full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="set-edu-level"
                className="text-xs font-medium text-slate-700"
              >
                Cấp học
              </label>
              <select
                id="set-edu-level"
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
                htmlFor="set-country"
                className="text-xs font-medium text-slate-700"
              >
                Quốc gia
              </label>
              <select
                id="set-country"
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
                htmlFor="set-school"
                className="text-xs font-medium text-slate-700"
              >
                Trường học / Đơn vị công tác (không bắt buộc)
              </label>
              <Input
                id="set-school"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Ví dụ: THPT Nguyễn Huệ"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Subjects */}
      <Card>
        <CardHeader>
          <CardTitle>Môn học giảng dạy ({selectedSubjects.length})</CardTitle>
          <CardDescription>
            Chọn nhiều môn để đồng bộ ngay lên Dashboard và khu vực học tập
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {subjects.map((sub) => {
              const active = selectedSubjects.includes(sub.id);
              const Icon = getSubjectIcon(sub.slug);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => toggleSubject(sub.id)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                    active
                      ? "border-blue-600 bg-blue-50/70 font-semibold text-blue-900"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-blue-600" />
                    <span className="truncate">{sub.name}</span>
                  </span>
                  {active ? (
                    <Check className="h-4 w-4 shrink-0 text-blue-600" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 3. Level & Goals */}
      <Card>
        <CardHeader>
          <CardTitle>Trình độ tiếng Anh & Mục tiêu học tập</CardTitle>
          <CardDescription>
            AI dựa trên trình độ và mục tiêu này để đề xuất cấp độ bài học phù hợp
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="set-english-level"
                className="text-xs font-medium text-slate-700"
              >
                Trình độ tiếng Anh hiện tại
              </label>
              <select
                id="set-english-level"
                value={englishLevel}
                onChange={(e) =>
                  setEnglishLevel(e.target.value as EnglishProficiencyLevel)
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {ENGLISH_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="set-daily-minutes"
                className="text-xs font-medium text-slate-700"
              >
                Thời gian học mỗi ngày
              </label>
              <select
                id="set-daily-minutes"
                value={dailyGoalMinutes}
                onChange={(e) =>
                  setDailyGoalMinutes(
                    Number(e.target.value) as DailyStudyMinutesOption
                  )
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {DAILY_STUDY_MINUTES_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} / ngày — {opt.subtitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700">
              Mục tiêu học tập (chọn nhiều)
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {LEARNING_GOAL_OPTIONS.map((goal) => {
                const active = learningGoals.includes(goal.id);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => toggleGoal(goal.id)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                      active
                        ? "border-blue-600 bg-blue-50/70 font-medium text-blue-950"
                        : "border-slate-200 bg-white text-slate-700 hover:border-blue-200"
                    )}
                  >
                    <span>{goal.label}</span>
                    {active ? (
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. Language & Voice Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Ngôn ngữ giao diện & Giọng đọc mong muốn</CardTitle>
          <CardDescription>
            Tùy chỉnh ngôn ngữ hiển thị và giọng phát âm tiếng Anh khi luyện nghe – nói
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="set-ui-lang"
                className="text-xs font-medium text-slate-700"
              >
                Ngôn ngữ giao diện
              </label>
              <select
                id="set-ui-lang"
                value={uiLanguage}
                onChange={(e) => setUiLanguage(e.target.value as UiLanguage)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {UI_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="set-voice"
                className="text-xs font-medium text-slate-700"
              >
                Giọng đọc mong muốn
              </label>
              <select
                id="set-voice"
                value={preferredVoice}
                onChange={(e) =>
                  setPreferredVoice(e.target.value as PreferredVoice)
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {PREFERRED_VOICE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="set-speech-rate"
                className="text-xs font-medium text-slate-700"
              >
                Tốc độ đọc mặc định
              </label>
              <select
                id="set-speech-rate"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value={0.75}>Chậm (0.75x)</option>
                <option value={0.9}>Vừa phải (0.9x)</option>
                <option value={1}>Tự nhiên (1.0x)</option>
              </select>
            </div>
          </div>

          <div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handlePreviewVoice}
            >
              <Volume2 className="h-4 w-4" />
              Nghe thử giọng đọc đã chọn
            </Button>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Hiển thị phiên âm IPA mặc định
                </p>
                <p className="text-xs text-slate-500">
                  Hỗ trợ đọc rõ trọng âm và âm cuối của từng câu tiếng Anh
                </p>
              </div>
              <Switch
                checked={showPhoneticByDefault}
                onCheckedChange={setShowPhoneticByDefault}
                aria-label="Hiển thị phiên âm mặc định"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Hiển thị nghĩa tiếng Việt song song
                </p>
                <p className="text-xs text-slate-500">
                  Có thể ẩn/hiện nhanh khi ôn tập để tự kiểm tra trí nhớ
                </p>
              </div>
              <Switch
                checked={showVietnameseByDefault}
                onCheckedChange={setShowVietnameseByDefault}
                aria-label="Hiển thị nghĩa tiếng Việt song song"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {authMode === "demo" ? (
        <Card>
          <CardHeader>
            <CardTitle>Quản lý dữ liệu Demo cục bộ</CardTitle>
            <CardDescription>
              Khôi phục toàn bộ môn học, tài liệu và tiến độ mẫu về trạng thái ban đầu
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="outline" onClick={handleResetDemo}>
              <RotateCcw className="h-4 w-4" />
              Khôi phục dữ liệu mẫu
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </form>
  );
}
