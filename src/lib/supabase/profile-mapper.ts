import type {
  DailyStudyMinutesOption,
  SupabaseProfileRow,
  TeacherProfile,
} from "@/types";

export function computeInitials(name: string, fallbackEmail?: string): string {
  const cleaned = name.trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[parts.length - 2][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  return (fallbackEmail?.slice(0, 2) ?? "GV").toUpperCase();
}

export function minutesToDailySentenceTarget(
  minutes: DailyStudyMinutesOption
): number {
  switch (minutes) {
    case 5:
      return 4;
    case 10:
      return 6;
    case 15:
      return 8;
    case 20:
      return 12;
    case 30:
      return 16;
    default:
      return 8;
  }
}

export function mapSupabaseRowToTeacherProfile(
  row: SupabaseProfileRow
): TeacherProfile {
  const displayName = row.display_name || row.full_name || "Giáo viên";
  const fullName = row.full_name || row.display_name || "Giáo viên";
  const activeSubjectIds = Array.isArray(row.subjects) ? row.subjects : [];
  const dailyGoalMinutes = row.daily_study_minutes || 15;

  return {
    id: row.id,
    fullName,
    displayName,
    email: row.email,
    role: row.role ?? "teacher",
    accountStatus: row.account_status ?? "active",
    isProtectedRoot: Boolean(row.is_protected_root),
    roleTitle: `Giáo viên ${row.education_level || "THPT"}`,
    educationLevel: row.education_level || "THPT",
    schoolName: row.school_name || "",
    country: row.country || "Việt Nam",
    primarySubjectId: activeSubjectIds[0] ?? "sub-informatics",
    activeSubjectIds,
    englishStartLevel: row.english_level || "beginner",
    learningGoals: Array.isArray(row.learning_goals) ? row.learning_goals : [],
    dailyGoalMinutes,
    dailyGoalSentences: minutesToDailySentenceTarget(dailyGoalMinutes),
    uiLanguage: row.ui_language || "vi",
    preferredVoice: row.preferred_voice || "en-US",
    preferredSpeechRate: Number(row.preferred_speech_rate) || 0.9,
    onboardingCompleted: Boolean(row.onboarding_completed),
    avatarInitials: computeInitials(displayName, row.email),
    createdAt: row.created_at,
  };
}
