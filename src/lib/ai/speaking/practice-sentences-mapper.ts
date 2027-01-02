import { DEMO_SPEAKING_PROMPTS } from "@/data/speaking";
import { normalizePracticeSentenceHash } from "@/lib/ai/speaking/practice-sentences-generator";
import type { LearningLevel, SpeakingPrompt } from "@/types";

function toLearningLevel(value: unknown): LearningLevel {
  if (
    value === "CORE" ||
    value === "EXPANSION_1" ||
    value === "EXPANSION_2" ||
    value === "EXPANSION_3"
  ) {
    return value;
  }
  return "CORE";
}

export function mapPracticeSentenceRow(
  row: Record<string, unknown>,
  currentUserId: string | null
): SpeakingPrompt {
  const createdBy = row.created_by ? String(row.created_by) : null;
  const isSystemSeed = Boolean(row.is_system_seed);
  const rawTips = Array.isArray(row.key_tips)
    ? row.key_tips.map((t) => String(t)).filter(Boolean)
    : [];

  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? ""),
    subjectId: String(row.subject_id ?? "general"),
    subjectName: String(row.subject_name ?? "Chuyên môn"),
    lessonTitle: row.lesson_title ? String(row.lesson_title) : undefined,
    sourceFileName: row.source_file_name
      ? String(row.source_file_name)
      : undefined,
    level: toLearningLevel(row.level),
    scenario: String(row.scenario ?? ""),
    teacherCueVietnamese: String(row.teacher_cue_vietnamese ?? ""),
    sampleAnswerEnglish: String(row.sample_answer_english ?? ""),
    phoneticGuide: String(row.phonetic_guide ?? ""),
    keyTips: rawTips,
    estimatedSeconds: Math.max(4, Number(row.estimated_seconds ?? 12) || 12),
    contributorName: row.contributor_name
      ? String(row.contributor_name)
      : isSystemSeed
        ? "Hệ thống"
        : "Giáo viên",
    createdBy,
    isSystemSeed,
    isOwnedByCurrentUser: Boolean(
      currentUserId && createdBy === currentUserId && !isSystemSeed
    ),
    runtimeMode:
      row.runtime_mode === "ai" ||
      row.runtime_mode === "demo" ||
      row.runtime_mode === "seed"
        ? row.runtime_mode
        : "ai",
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

export function mergeWithStarterSeeds(
  dbPrompts: SpeakingPrompt[]
): SpeakingPrompt[] {
  const seenHashes = new Set<string>();
  const merged: SpeakingPrompt[] = [];

  for (const item of dbPrompts) {
    const hash = normalizePracticeSentenceHash(item.sampleAnswerEnglish);
    if (hash) seenHashes.add(hash);
    merged.push(item);
  }

  for (const seed of DEMO_SPEAKING_PROMPTS) {
    const hash = normalizePracticeSentenceHash(seed.sampleAnswerEnglish);
    if (!seenHashes.has(hash)) {
      seenHashes.add(hash);
      merged.push({
        ...seed,
        contributorName: "Hệ thống",
        isSystemSeed: true,
        isOwnedByCurrentUser: false,
        runtimeMode: "seed",
      });
    }
  }

  return merged;
}
