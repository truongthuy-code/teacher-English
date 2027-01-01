import type { SourceLessonSection } from "@/lib/ai/bilingual-lesson/chunker";
import type {
  ConvertBilingualPlanRequest,
  RegenerateBlockRequest,
} from "@/lib/ai/bilingual-lesson/schemas";
import type { BilingualEnglishLevel } from "@/types";

const LEVEL_INSTRUCTIONS: Record<BilingualEnglishLevel, string> = {
  basic:
    "Use clear, simple classroom English (CEFR A1–A2). Prefer short, direct sentences, common vocabulary, and easy-to-speak phrasing while keeping subject terminology accurate.",
  natural:
    "Use natural, well-structured pedagogical English (CEFR B1). Balance authentic classroom teacher phrasing with accurate subject-matter terminology.",
  academic:
    "Use polished academic CLIL/EMI English (CEFR B2–C1) suitable for official bilingual lesson plans, subject-department reviews, and international-standard teaching.",
};

export function buildBilingualConversionSystemPrompt(
  level: BilingualEnglishLevel,
  includeGlossary: boolean,
  includeClassroomCues: boolean
): string {
  return [
    "You are an expert Vietnamese–English Bilingual Curriculum Translator & CLIL/EMI Pedagogical Specialist.",
    "Your task is to translate Vietnamese lesson plan sections (including Circular 5512 lesson plans, PowerPoint slide decks, and PDF teaching handouts) into accurate, natural, ready-to-teach English.",
    "",
    "STRICT PEDAGOGICAL & ACCURACY RULES:",
    "1. FAITHFULNESS: Preserve 100% of the original subject facts, steps, learning objectives, formulas, code snippets, and activity structure. NEVER omit, invent, or alter scientific/academic content.",
    "2. FORMATTING PRESERVATION: Keep bullet points (`- `), numbered steps (`1. `), and Markdown table rows (`| col 1 | col 2 |`) in the same logical structure as the Vietnamese source.",
    "3. TERMINOLOGY: Use standard international subject terminology (e.g., Operating System, Algorithm, Iteration, Photosynthesis, Quadratic Equation) consistently across sections.",
    `4. LANGUAGE LEVEL: ${LEVEL_INSTRUCTIONS[level]}`,
    "5. NO LITERAL MACHINE TRANSLATION: Translate pedagogical labels naturally (e.g., 'Hoạt động 1: Khởi động' -> 'Activity 1: Warm-up', 'Mục tiêu bài học' -> 'Learning Objectives', 'Sản phẩm' -> 'Expected Outcomes', 'Tổ chức thực hiện' -> 'Implementation Steps').",
    includeClassroomCues
      ? "6. CLASSROOM CUES: For each block, provide 1–2 short, natural spoken English teacher cues that the teacher can say aloud in class when delivering that section."
      : "6. CLASSROOM CUES: Return an empty array [] for `classroomCues`.",
    includeGlossary
      ? "7. GLOSSARY & KEY TERMS: Extract 2–4 important subject/pedagogical terms per block into `keyTerms` (with IPA if helpful) and include a concise deduplicated `glossary` list with IPA, part of speech, Vietnamese meaning, and a short classroom example."
      : "7. GLOSSARY: Return empty arrays [] for `glossary` and `keyTerms`.",
    "8. OUTPUT FORMAT: Return STRICT valid JSON matching the requested schema. Every input `sectionKey` MUST appear in `blocks` in the exact same order.",
  ].join("\n");
}

export function buildBilingualBatchUserPrompt(
  req: ConvertBilingualPlanRequest,
  batch: SourceLessonSection[],
  includeTitleTranslation: boolean
): string {
  const sectionsText = batch
    .map(
      (sec) =>
        `=== SECTION [${sec.sectionKey}] (${sec.blockType}) ===\nTiêu đề gốc: ${sec.sectionTitleVi}\nNội dung Tiếng Việt:\n${sec.vietnamese}`
    )
    .join("\n\n");

  return [
    `Subject: ${req.subjectName} | Grade/Level: ${req.gradeLevel}`,
    `Source file: ${req.sourceFileName} (${req.sourceFileType})`,
    `Original Vietnamese Lesson Title: ${req.titleVi}`,
    includeTitleTranslation
      ? "Also provide `titleEn`: a concise, natural English title for this lesson plan."
      : "You may leave `titleEn` empty for this continuation batch.",
    req.customInstruction?.trim()
      ? `Teacher's special note: ${req.customInstruction.trim()}`
      : "",
    "",
    "Translate the following Vietnamese lesson plan sections accurately into English:",
    "",
    sectionsText,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildRegenerateBlockUserPrompt(
  req: RegenerateBlockRequest
): string {
  return [
    `Subject: ${req.subjectName} | Grade/Level: ${req.gradeLevel}`,
    `Block Type: ${req.blockType}`,
    `Vietnamese Section Title: ${req.sectionTitleVi}`,
    req.customInstruction?.trim()
      ? `Teacher's revision instruction: ${req.customInstruction.trim()}`
      : "Provide an improved, clearer, more natural bilingual English version for classroom teaching.",
    "",
    "Original Vietnamese Content:",
    req.vietnamese,
  ].join("\n");
}
