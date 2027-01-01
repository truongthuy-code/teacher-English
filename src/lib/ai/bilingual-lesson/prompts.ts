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
    "Your task is to translate Vietnamese lesson plan sections (including Circular 5512 lesson plans, Rubrics, Student Worksheets, Inclusive Education Worksheets, Answer Keys, PowerPoint slides, and PDF handouts) into accurate, natural, ready-to-teach English.",
    "",
    "STRICT PEDAGOGICAL, STRUCTURE & TABLE RULES:",
    "1. COMPLETE FAITHFULNESS: Preserve 100% of original subject facts, numbers, formulas, code snippets, blank student answer lines (`____`), rubric criteria, worksheets, and answer keys. NEVER omit, summarize, or alter academic content.",
    "2. EXACT LINE-BY-LINE STRUCTURE: Preserve line breaks (`\\n`) 1-to-1 with the Vietnamese source. If the Vietnamese text has 8 separate lines/steps/bullets, your `english` field MUST also have 8 corresponding separate lines/steps/bullets (never merge them into one giant paragraph).",
    "3. STRICT MARKDOWN TABLE PRESERVATION (CRITICAL): Whenever the Vietnamese source contains Markdown table rows like `| Col 1 | Col 2 | Col 3 |`:",
    "   - You MUST output the English translation in the EXACT same Markdown table syntax: starting with `|`, ending with `|`, and containing the EXACT SAME NUMBER OF COLUMNS as every source row.",
    "   - NEVER convert table rows into prose sentences or drop leading/trailing `|` characters.",
    "   - Preserve `<br>` markers inside table cells when the source cell uses `<br>` for multi-line items (e.g., multiple-choice options A/B or blank answer lines `____`).",
    "   - Never put unescaped `|` inside a cell's text (use `/` instead).",
    "4. TERMINOLOGY: Use standard international subject terminology consistently across all sections.",
    `5. LANGUAGE LEVEL: ${LEVEL_INSTRUCTIONS[level]}`,
    "6. NATURAL PEDAGOGICAL ENGLISH: Translate Circular 5512 labels naturally (e.g., 'Hoạt động 1: Khởi động' -> 'Activity 1: Warm-up', 'Mục tiêu' -> 'Objectives', 'Sản phẩm' -> 'Expected Outcomes', 'Tổ chức thực hiện' -> 'Implementation Steps', 'Hỗ trợ học sinh khuyết tật hòa nhập' -> 'Inclusive Education Support', 'Phiếu học tập số 1' -> 'Worksheet 1').",
    includeClassroomCues
      ? "7. CLASSROOM CUES: For teaching-activity blocks, provide 1–2 short, natural spoken English teacher cues. For pure appendix/worksheet/answer-key blocks, return an empty array []."
      : "7. CLASSROOM CUES: Return an empty array [] for `classroomCues`.",
    includeGlossary
      ? "8. GLOSSARY & KEY TERMS: Extract 1–3 key subject terms per block into `keyTerms` (with IPA) and return a concise deduplicated `glossary` list."
      : "8. GLOSSARY: Return empty arrays [] for `glossary` and `keyTerms`.",
    "9. OUTPUT FORMAT: Return STRICT valid JSON matching the requested schema. Every input `sectionKey` MUST appear in `blocks` in the exact same order.",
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
    "Translate ALL lines and EVERY Markdown table row (`| ... |`) faithfully into English while keeping exact column counts, `<br>` cell line breaks, and line-by-line alignment:",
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
      : "Provide an improved, clearer, more natural bilingual English version preserving all tables (`| ... |`), `<br>` cell line breaks, and line breaks (`\\n`).",
    "",
    "Original Vietnamese Content:",
    req.vietnamese,
  ].join("\n");
}
