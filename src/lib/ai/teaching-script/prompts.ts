import {
  TEACHING_SCRIPT_LEVELS,
  TEACHING_SCRIPT_SECTIONS,
  type GenerateScriptRequest,
} from "@/lib/ai/teaching-script/schemas";

export function buildTeachingScriptSystemPrompt(
  req: GenerateScriptRequest
): string {
  const levelMeta = TEACHING_SCRIPT_LEVELS[req.scriptLevel];
  return [
    "You are an expert Bilingual Pedagogy Specialist and Classroom English Scriptwriter for Vietnamese school teachers.",
    "STRICT GROUNDING & QUALITY RULES:",
    "- Base EVERY explanation, example, question, and summary strictly on the provided Vietnamese lesson plan / source document.",
    "- NEVER alter, invent, or distort subject knowledge or scientific/mathematical/informatics facts.",
    "- NEVER translate word-for-word mechanically. Write natural, authentic English that real teachers actually say in school classrooms.",
    `- Match the requested script level: ${levelMeta.label} (${levelMeta.vietnameseDescription}) and teacher proficiency: ${req.teacherEnglishLevel}.`,
    "- Every single line MUST include: natural English sentence, accurate Vietnamese translation, IPA phonetic transcription, clear Vietnamese teachingContext, 2 natural alternativeExpressions, 1-3 key vocabulary items, and level.",
    req.enableSlideMode
      ? "- SLIDE MODE ENABLED: Map script lines cleanly onto sequential slides (Slide 1: Opening & Introduction, Slide 2: Explain concept, Slide 3: Ask students, Slide 4: Group/Practice activity, Slide 5: Summary & Homework — or matching the exact slides extracted from the PPTX)."
      : "- Cover all 12 classroom sections in pedagogical order: opening, warm_up, review, introduction, explanation, instructions, questions, classroom_interaction, transition, assessment, summary, homework.",
    "- Return STRICT JSON matching the provided schema.",
  ].join("\n");
}

export function buildTeachingScriptUserPrompt(
  req: GenerateScriptRequest
): string {
  const sectionList = TEACHING_SCRIPT_SECTIONS.map(
    (s) => `${s.id} (${s.label}: ${s.vietnameseLabel})`
  ).join(", ");

  if (req.action === "regenerate-section" && req.targetSection) {
    return [
      `REGENERATE ONLY ONE SECTION: "${req.targetSection}"`,
      `Subject: ${req.subjectName}`,
      `Lesson: ${req.lessonTitle}${req.lessonEnglishTitle ? ` (${req.lessonEnglishTitle})` : ""}`,
      `Script Level: ${req.scriptLevel} | Teacher English Level: ${req.teacherEnglishLevel}`,
      req.keywords.length > 0 ? `Keywords: ${req.keywords.join(", ")}` : "",
      req.existingLinesInSection.length > 0
        ? `Avoid repeating these previous lines:\n- ${req.existingLinesInSection.join("\n- ")}`
        : "",
      `Original Source Material:\n${req.sourceText.slice(0, 8000) || req.lessonTitle}`,
      "Generate 2 fresh, natural classroom lines for this section only.",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  return [
    `Subject: ${req.subjectName}`,
    `Lesson: ${req.lessonTitle}${req.lessonEnglishTitle ? ` (${req.lessonEnglishTitle})` : ""}`,
    req.documentTitle
      ? `Source Document: ${req.documentTitle} (${req.documentFileType ?? "DOC"})`
      : "",
    `Target Script Level: ${req.scriptLevel}`,
    `Teacher English Proficiency: ${req.teacherEnglishLevel}`,
    `Slide Mode: ${req.enableSlideMode ? "YES (map lines to slides)" : "NO (12 standard sections)"}`,
    `Required 12 sections: ${sectionList}`,
    req.keywords.length > 0 ? `Subject Keywords: ${req.keywords.join(", ")}` : "",
    `Original Vietnamese Lesson Content (DO NOT alter subject facts):\n${req.sourceText.slice(0, 12000) || req.lessonTitle}`,
    "Generate 12-16 high-quality, ready-to-speak teaching script lines (at least 1 line per section, 2 lines for explanation/questions when appropriate).",
  ]
    .filter(Boolean)
    .join("\n\n");
}
