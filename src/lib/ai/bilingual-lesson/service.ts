import { getAiRuntimeConfig } from "@/lib/ai/config";
import {
  chunkLessonPlanSource,
  type SourceLessonSection,
} from "@/lib/ai/bilingual-lesson/chunker";
import {
  buildBilingualBatchUserPrompt,
  buildBilingualConversionSystemPrompt,
  buildRegenerateBlockUserPrompt,
} from "@/lib/ai/bilingual-lesson/prompts";
import {
  aiBatchResponseSchema,
  aiSingleBlockResponseSchema,
  BILINGUAL_BATCH_JSON_SCHEMA,
  BILINGUAL_SINGLE_BLOCK_JSON_SCHEMA,
  type ConvertBilingualPlanRequest,
  type RegenerateBlockRequest,
} from "@/lib/ai/bilingual-lesson/schemas";
import { GeminiProviderAdapter } from "@/lib/ai/providers/gemini-provider";
import { OpenAiCompatibleProviderAdapter } from "@/lib/ai/providers/openai-provider";
import type {
  BilingualBlockItem,
  BilingualGlossaryItem,
} from "@/types";

export interface BilingualConversionOutput {
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  titleEn: string;
  blocks: BilingualBlockItem[];
  glossary: BilingualGlossaryItem[];
  notice?: string;
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

const COMMON_VI_EN_REPLACEMENTS: [RegExp, string][] = [
  [/\bMỤC TIÊU\b/gi, "LEARNING OBJECTIVES"],
  [/\bTHIẾT BỊ DẠY HỌC VÀ HỌC LIỆU\b/gi, "TEACHING EQUIPMENT AND LEARNING MATERIALS"],
  [/\bTHIẾT BỊ DẠY HỌC\b/gi, "TEACHING EQUIPMENT"],
  [/\bTIẾN TRÌNH DẠY HỌC\b/gi, "TEACHING PROCEDURE"],
  [/\bHoạt động\s+(\d+)\b/gi, "Activity $1"],
  [/\bKhởi động\b/gi, "Warm-up"],
  [/\bHình thành kiến thức\b/gi, "Knowledge Construction"],
  [/\bLuyện tập\b/gi, "Practice"],
  [/\bVận dụng\b/gi, "Application"],
  [/\bCủng cố\b/gi, "Consolidation"],
  [/\bDặn dò\b/gi, "Homework"],
  [/\bHướng dẫn về nhà\b/gi, "Homework & Follow-up"],
  [/\bKiến thức\b/gi, "Knowledge"],
  [/\bNăng lực\b/gi, "Competencies"],
  [/\bPhẩm chất\b/gi, "Qualities"],
  [/\bTổ chức thực hiện\b/gi, "Implementation Steps"],
  [/\bSản phẩm\b/gi, "Expected Outcomes"],
  [/\bNội dung\b/gi, "Content"],
  [/\bHệ điều hành\b/gi, "Operating System"],
  [/\bMạng máy tính\b/gi, "Computer Network"],
  [/\bThuật toán\b/gi, "Algorithm"],
  [/\bVòng lặp\b/gi, "Loop"],
  [/\bAn toàn thông tin\b/gi, "Information Security"],
  [/\bGiáo viên\b/gi, "Teacher"],
  [/\bHọc sinh\b/gi, "Students"],
];

function buildDemoEnglishTitle(viTitle: string): string {
  let out = viTitle;
  for (const [pattern, replacement] of COMMON_VI_EN_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  if (out === viTitle) {
    return `Bilingual Lesson Plan: ${viTitle}`;
  }
  return out;
}

function buildDemoEnglishBlockText(
  sec: SourceLessonSection,
  subjectName: string,
  level: ConvertBilingualPlanRequest["englishLevel"]
): {
  titleEn: string;
  english: string;
  classroomCues: string[];
  keyTerms: { termEn: string; termVi: string; ipa: string }[];
} {
  const titleEn = buildDemoEnglishTitle(sec.sectionTitleVi);
  const toneNote =
    level === "basic"
      ? "Simple classroom phrasing (A1–A2)"
      : level === "academic"
        ? "Academic CLIL/EMI phrasing (B2–C1)"
        : "Natural teaching English (B1)";

  const lines = sec.vietnamese
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const translatedLines = lines.slice(0, 10).map((line) => {
    if (line.startsWith("|")) {
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((c) => {
          let translated = c.trim();
          for (const [pat, rep] of COMMON_VI_EN_REPLACEMENTS) {
            translated = translated.replace(pat, rep);
          }
          return translated;
        });
      return `| ${cells.join(" | ")} |`;
    }

    let replaced = line;
    for (const [pat, rep] of COMMON_VI_EN_REPLACEMENTS) {
      replaced = replaced.replace(pat, rep);
    }
    return replaced === line
      ? `[Demo ${toneNote}] ${line}`
      : replaced;
  });

  if (lines.length > 10) {
    translatedLines.push(
      `[Demo mode translated the first 10 lines; configure GEMINI_API_KEY or OPENAI_API_KEY for full AI translation of all ${lines.length} lines.]`
    );
  }

  const classroomCues =
    sec.blockType === "slide"
      ? [
          `Let's look at ${titleEn} on the screen together.`,
          `Can anyone summarize the main point of this slide in your own words?`,
        ]
      : [
          `Now let's move on to ${titleEn}. Please follow the instructions carefully.`,
          `Work in pairs for three minutes and then share your ideas with the class.`,
        ];

  const keyTerms = [
    {
      termEn: "Learning Objective",
      termVi: "Mục tiêu bài học",
      ipa: "/ˈlɜːrnɪŋ əbˈdʒektɪv/",
    },
    {
      termEn: subjectName.toLowerCase().includes("tin")
        ? "Operating System"
        : "Key Concept",
      termVi: subjectName.toLowerCase().includes("tin")
        ? "Hệ điều hành"
        : "Khái niệm trọng tâm",
      ipa: subjectName.toLowerCase().includes("tin")
        ? "/ˈɒpəreɪtɪŋ ˈsɪstəm/"
        : "/kiː ˈkɒnsept/",
    },
  ];

  return {
    titleEn,
    english: translatedLines.join("\n"),
    classroomCues,
    keyTerms,
  };
}

function generateDemoBilingualPlan(
  req: ConvertBilingualPlanRequest,
  sections: SourceLessonSection[]
): BilingualConversionOutput {
  const blocks: BilingualBlockItem[] = sections.map((sec, idx) => {
    const demo = buildDemoEnglishBlockText(sec, req.subjectName, req.englishLevel);
    return {
      id: `bblock-${Date.now()}-${idx + 1}`,
      sectionKey: sec.sectionKey,
      sectionTitleVi: sec.sectionTitleVi,
      sectionTitleEn: demo.titleEn,
      blockType: sec.blockType,
      vietnamese: sec.vietnamese,
      english: demo.english,
      classroomCues: req.includeClassroomCues ? demo.classroomCues : [],
      keyTerms: req.includeGlossary ? demo.keyTerms : [],
      orderIndex: idx,
    };
  });

  const glossary: BilingualGlossaryItem[] = req.includeGlossary
    ? [
        {
          id: "gloss-1",
          termEn: "Learning Objectives",
          termVi: "Mục tiêu bài học",
          ipa: "/ˈlɜːrnɪŋ əbˈdʒektɪvz/",
          wordType: "noun phrase",
          usageExample:
            "By the end of this lesson, students will be able to explain the core concept.",
        },
        {
          id: "gloss-2",
          termEn: "Warm-up Activity",
          termVi: "Hoạt động khởi động",
          ipa: "/ˈwɔːrm ʌp ækˈtɪvəti/",
          wordType: "noun phrase",
          usageExample:
            "Let's start with a quick 3-minute warm-up activity.",
        },
        {
          id: "gloss-3",
          termEn: "Expected Outcomes",
          termVi: "Sản phẩm / Kết quả cần đạt",
          ipa: "/ɪkˈspektɪd ˈaʊtkʌmz/",
          wordType: "noun phrase",
          usageExample:
            "Please check the expected outcomes on your worksheet.",
        },
        {
          id: "gloss-4",
          termEn: "Guided Practice",
          termVi: "Hoạt động luyện tập có hướng dẫn",
          ipa: "/ˈɡaɪdɪd ˈpræktɪs/",
          wordType: "noun phrase",
          usageExample:
            "Let's work through the first example together during guided practice.",
        },
      ]
    : [];

  return {
    runtimeMode: "demo",
    provider: "demo",
    model: "demo-bilingual-converter",
    titleEn: buildDemoEnglishTitle(req.titleVi),
    blocks,
    glossary,
    notice:
      "Chưa cấu hình AI API key trên server — hệ thống đang chạy Chế độ Demo minh họa cấu trúc giáo án song ngữ. Khi thêm GEMINI_API_KEY hoặc OPENAI_API_KEY trên Vercel, toàn bộ nội dung giáo án sẽ được AI dịch chuẩn chuyên môn.",
  };
}

function createProviderAdapter() {
  const cfg = getAiRuntimeConfig();
  if (!cfg.configured) return null;
  return cfg.provider === "openai"
    ? new OpenAiCompatibleProviderAdapter(
        cfg.apiKey,
        cfg.model,
        cfg.baseUrl ?? "https://api.openai.com/v1"
      )
    : new GeminiProviderAdapter(cfg.apiKey, cfg.model);
}

/**
 * Converts a Vietnamese lesson plan (DOCX, PPTX, PDF, or TXT) into a structured
 * bilingual lesson plan using parallel batched AI calls (fast & timeout-safe on Vercel).
 */
export async function convertLessonPlanToBilingualOnServer(
  req: ConvertBilingualPlanRequest
): Promise<BilingualConversionOutput> {
  const sections = chunkLessonPlanSource(
    req.sourceText,
    req.sourceFileType,
    req.titleVi
  );

  const adapter = createProviderAdapter();
  if (!adapter) {
    return generateDemoBilingualPlan(req, sections);
  }

  const systemPrompt = buildBilingualConversionSystemPrompt(
    req.englishLevel,
    req.includeGlossary,
    req.includeClassroomCues
  );

  // Group sections into small batches (max 3 sections or ~4200 chars per batch)
  // so each Gemini/OpenAI call finishes well within Vercel's timeout window.
  const batches: SourceLessonSection[][] = [];
  let currentBatch: SourceLessonSection[] = [];
  let currentChars = 0;

  for (const sec of sections) {
    if (
      currentBatch.length > 0 &&
      (currentBatch.length >= 3 || currentChars + sec.vietnamese.length > 4_200)
    ) {
      batches.push(currentBatch);
      currentBatch = [];
      currentChars = 0;
    }
    currentBatch.push(sec);
    currentChars += sec.vietnamese.length;
  }
  if (currentBatch.length > 0) batches.push(currentBatch);

  const runBatch = async (
    batch: SourceLessonSection[],
    batchIndex: number
  ) => {
    const userPrompt = buildBilingualBatchUserPrompt(
      req,
      batch,
      batchIndex === 0
    );

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const raw = await adapter.generateStructuredJson({
          systemPrompt,
          userPrompt:
            attempt === 0
              ? userPrompt
              : `${userPrompt}\n\nIMPORTANT: Return strictly valid JSON with all sectionKeys: ${batch
                  .map((b) => b.sectionKey)
                  .join(", ")}.`,
          jsonSchema: BILINGUAL_BATCH_JSON_SCHEMA,
        });
        const parsed = JSON.parse(stripJsonFences(raw)) as unknown;
        return aiBatchResponseSchema.parse(parsed);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("AI không thể chuyển đổi lô nội dung giáo án.");
  };

  // Run batches in parallel (chunks of up to 3 concurrent requests)
  const batchResults: Awaited<ReturnType<typeof runBatch>>[] = [];
  const CONCURRENCY = 3;
  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    const slice = batches.slice(i, i + CONCURRENCY);
    const settled = await Promise.all(
      slice.map((batch, offset) => runBatch(batch, i + offset))
    );
    batchResults.push(...settled);
  }

  const translatedByKey = new Map<
    string,
    (typeof batchResults)[number]["blocks"][number]
  >();
  let titleEn = "";
  const rawGlossary: BilingualGlossaryItem[] = [];
  const seenGlossary = new Set<string>();

  for (const res of batchResults) {
    if (!titleEn && res.titleEn?.trim()) {
      titleEn = res.titleEn.trim();
    }
    for (const blk of res.blocks) {
      translatedByKey.set(blk.sectionKey, blk);
    }
    for (const item of res.glossary ?? []) {
      const key = item.termEn.trim().toLowerCase();
      if (!key || seenGlossary.has(key)) continue;
      seenGlossary.add(key);
      rawGlossary.push({
        id: `gloss-${rawGlossary.length + 1}`,
        termEn: item.termEn.trim(),
        termVi: item.termVi.trim(),
        ipa: item.ipa?.trim() ?? "",
        wordType: item.wordType?.trim() || "noun",
        usageExample: item.usageExample?.trim() ?? "",
      });
    }
  }

  const blocks: BilingualBlockItem[] = sections.map((sec, idx) => {
    const matched = translatedByKey.get(sec.sectionKey);
    const fallback = matched
      ? null
      : buildDemoEnglishBlockText(sec, req.subjectName, req.englishLevel);

    return {
      id: `bblock-${Date.now()}-${idx + 1}`,
      sectionKey: sec.sectionKey,
      sectionTitleVi: sec.sectionTitleVi,
      sectionTitleEn:
        matched?.sectionTitleEn.trim() ||
        fallback?.titleEn ||
        sec.sectionTitleVi,
      blockType: sec.blockType,
      vietnamese: sec.vietnamese,
      english: matched?.english.trim() || fallback?.english || sec.vietnamese,
      classroomCues: req.includeClassroomCues
        ? matched?.classroomCues ?? []
        : [],
      keyTerms: req.includeGlossary
        ? (matched?.keyTerms ?? []).map((t) => ({
            termEn: t.termEn,
            termVi: t.termVi,
            ipa: t.ipa ?? "",
          }))
        : [],
      orderIndex: idx,
    };
  });

  return {
    runtimeMode: "ai",
    provider: adapter.name,
    model: adapter.model,
    titleEn: titleEn || buildDemoEnglishTitle(req.titleVi),
    blocks,
    glossary: req.includeGlossary ? rawGlossary.slice(0, 24) : [],
  };
}

export async function regenerateBilingualBlockOnServer(
  req: RegenerateBlockRequest
): Promise<{
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  sectionTitleEn: string;
  english: string;
  classroomCues: string[];
  keyTerms: { termEn: string; termVi: string; ipa?: string }[];
  notice?: string;
}> {
  const adapter = createProviderAdapter();
  if (!adapter) {
    const demo = buildDemoEnglishBlockText(
      {
        sectionKey: "regen",
        sectionTitleVi: req.sectionTitleVi,
        blockType: req.blockType,
        vietnamese: req.vietnamese,
      },
      req.subjectName,
      req.englishLevel
    );
    return {
      runtimeMode: "demo",
      provider: "demo",
      model: "demo-bilingual-converter",
      sectionTitleEn: demo.titleEn,
      english: req.customInstruction
        ? `${demo.english}\n\n[Demo note applied: ${req.customInstruction}]`
        : demo.english,
      classroomCues: req.includeClassroomCues ? demo.classroomCues : [],
      keyTerms: demo.keyTerms,
      notice: "Đang tạo lại mục bằng Chế độ Demo vì chưa cấu hình AI API key.",
    };
  }

  const raw = await adapter.generateStructuredJson({
    systemPrompt: buildBilingualConversionSystemPrompt(
      req.englishLevel,
      true,
      req.includeClassroomCues
    ),
    userPrompt: buildRegenerateBlockUserPrompt(req),
    jsonSchema: BILINGUAL_SINGLE_BLOCK_JSON_SCHEMA,
  });

  const parsed = aiSingleBlockResponseSchema.parse(
    JSON.parse(stripJsonFences(raw)) as unknown
  );

  return {
    runtimeMode: "ai",
    provider: adapter.name,
    model: adapter.model,
    sectionTitleEn: parsed.sectionTitleEn,
    english: parsed.english,
    classroomCues: req.includeClassroomCues ? parsed.classroomCues : [],
    keyTerms: parsed.keyTerms,
  };
}
