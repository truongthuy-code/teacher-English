import { getAiRuntimeConfig } from "@/lib/ai/config";
import {
  buildDemoAnalysis,
  generateDemoItemsForLevel,
} from "@/lib/ai/demo-generator";
import {
  buildCoreGenerationPrompt,
  buildDocumentAnalysisPrompt,
  buildExpansion1Prompt,
  buildExpansion2Prompt,
  buildExpansion3Prompt,
  type LevelGenerationPromptInput,
} from "@/lib/ai/prompts";
import { getAiProvider } from "@/lib/ai/providers";
import type { AiProviderAdapter } from "@/lib/ai/providers/types";
import {
  parseAndValidateJson,
  runQualityControl,
} from "@/lib/ai/quality-control";
import {
  DOCUMENT_ANALYSIS_JSON_SCHEMA,
  LEARNING_ITEMS_JSON_SCHEMA,
  documentAnalysisSchema,
  generatedItemsBatchSchema,
  type AiGenerationResponsePayload,
  type AiGeneratorGoal,
  type AiLearningItem,
  type DocumentAnalysisOutput,
} from "@/lib/ai/schemas";
import type { LearningLevel } from "@/types";

const MAX_JSON_RETRIES = 2;

export interface GenerateLessonPlanRequest {
  subjectName: string;
  lessonTitle: string;
  sourceReference: string;
  sourceText: string;
  englishLevel: string;
  learningGoal: AiGeneratorGoal;
  selectedLevels: LearningLevel[];
  levelCounts: Partial<Record<LearningLevel, number>>;
}

async function callWithValidatedRetry<T>(
  provider: AiProviderAdapter,
  systemPrompt: string,
  userPrompt: string,
  jsonSchema: Record<string, unknown>,
  zodSchema: Parameters<typeof parseAndValidateJson<T>>[1]
): Promise<T> {
  let attemptPrompt = userPrompt;
  let lastError = "";

  for (let attempt = 0; attempt <= MAX_JSON_RETRIES; attempt++) {
    const raw = await provider.generateStructuredJson({
      systemPrompt,
      userPrompt: attemptPrompt,
      jsonSchema,
    });

    const parsed = parseAndValidateJson(raw, zodSchema);
    if (parsed.ok) {
      return parsed.data;
    }

    lastError = parsed.error;
    attemptPrompt = `${userPrompt}\n\n[JSON REPAIR RETRY ${attempt + 1}] Previous output failed schema validation: ${lastError}. Return ONLY valid JSON strictly matching the schema.`;
  }

  throw new Error(
    `AI trả về JSON không hợp lệ sau ${MAX_JSON_RETRIES + 1} lần thử: ${lastError}`
  );
}

function buildPromptForLevel(
  level: LearningLevel,
  input: LevelGenerationPromptInput
): { system: string; user: string } {
  switch (level) {
    case "CORE":
      return buildCoreGenerationPrompt(input);
    case "EXPANSION_1":
      return buildExpansion1Prompt(input);
    case "EXPANSION_2":
      return buildExpansion2Prompt(input);
    case "EXPANSION_3":
      return buildExpansion3Prompt(input);
  }
}

export class AiLessonGeneratorService {
  async generateLesson(
    req: GenerateLessonPlanRequest
  ): Promise<AiGenerationResponsePayload> {
    const cfg = getAiRuntimeConfig();
    const provider = getAiProvider();
    const generationId = `gen-${Date.now()}`;

    const safeLevels: LearningLevel[] =
      req.selectedLevels.length > 0 ? req.selectedLevels : ["CORE"];

    // Honest Safe Demo Mode when no server-side API key is configured
    if (!provider || !cfg.configured) {
      const analysis = buildDemoAnalysis({
        subjectName: req.subjectName,
        lessonTitle: req.lessonTitle,
      });

      const allDemoItems: AiLearningItem[] = [];
      for (const level of safeLevels) {
        const count = Math.max(
          1,
          Math.min(25, Number(req.levelCounts[level] ?? 5))
        );
        const generated = generateDemoItemsForLevel({
          subjectName: req.subjectName,
          lessonTitle: req.lessonTitle,
          sourceReference: req.sourceReference,
          level,
          count,
          goal: req.learningGoal,
        });
        allDemoItems.push(...generated);
      }

      const qc = runQualityControl(
        allDemoItems,
        req.lessonTitle,
        req.sourceReference
      );

      return {
        generationId,
        mode: "demo",
        provider: "demo",
        model: "demo-illustrative",
        analysis,
        items: qc.cleanedItems,
        sentencePatterns: qc.sentencePatterns,
        qualityReport: qc.qualityReport,
        notice:
          "Chưa cấu hình GEMINI_API_KEY / AI_API_KEY trên máy chủ. Đây là dữ liệu minh họa ở Chế độ Demo (không phải kết quả từ AI thật). Hãy thêm API key vào .env.local để kích hoạt AI thật.",
      };
    }

    // Real AI Pipeline: Step 1 -> Document Analysis
    const analysisPrompt = buildDocumentAnalysisPrompt({
      subjectName: req.subjectName,
      lessonTitle: req.lessonTitle,
      sourceText:
        req.sourceText.trim() ||
        `Môn học: ${req.subjectName}. Bài học: ${req.lessonTitle}.`,
      englishLevel: req.englishLevel,
      learningGoal: req.learningGoal,
    });

    const analysis: DocumentAnalysisOutput = await callWithValidatedRetry(
      provider,
      analysisPrompt.system,
      analysisPrompt.user,
      DOCUMENT_ANALYSIS_JSON_SCHEMA,
      documentAnalysisSchema
    );

    // Step 2 -> Generate user-selected levels in PARALLEL chunks (max 10 items per AI call)
    // to prevent 45-60s timeouts when generating 20-55 richly annotated sentences.
    const MAX_ITEMS_PER_CALL = 10;
    const keyTermsFormatted = analysis.key_terms.map(
      (t) => `${t.term} (${t.vietnamese})`
    );
    const resolvedTitle = analysis.lesson_title || req.lessonTitle;

    const batchJobs: Array<{ level: LearningLevel; count: number; chunkIndex: number }> = [];
    for (const level of safeLevels) {
      const totalForLevel = Math.max(
        1,
        Math.min(25, Number(req.levelCounts[level] ?? 5))
      );
      let remaining = totalForLevel;
      let chunkIndex = 0;
      while (remaining > 0) {
        const chunkCount = Math.min(MAX_ITEMS_PER_CALL, remaining);
        batchJobs.push({ level, count: chunkCount, chunkIndex });
        remaining -= chunkCount;
        chunkIndex += 1;
      }
    }

    const batchResults = await Promise.all(
      batchJobs.map(async (job) => {
        const levelPrompt = buildPromptForLevel(job.level, {
          subjectName: req.subjectName,
          lessonTitle: resolvedTitle,
          sourceReference: req.sourceReference,
          englishLevel: req.englishLevel,
          learningGoal: req.learningGoal,
          count: job.count,
          coreConcepts: analysis.core_concepts,
          keyTerms: keyTermsFormatted,
          classroomSituations: analysis.classroom_situations,
          existingSentences:
            job.chunkIndex > 0
              ? [`[Batch ${job.chunkIndex + 1} for ${job.level}: create distinct, non-overlapping sentences focusing on different sub-concepts and classroom interactions]`]
              : [],
        });

        const batch = await callWithValidatedRetry(
          provider,
          levelPrompt.system,
          levelPrompt.user,
          LEARNING_ITEMS_JSON_SCHEMA,
          generatedItemsBatchSchema
        );

        return batch.items.map<AiLearningItem>((item) => ({
          ...item,
          level: job.level,
          source_lesson: resolvedTitle,
          source_reference: req.sourceReference,
        }));
      })
    );

    const allItems: AiLearningItem[] = batchResults.flat();

    // Step 3 -> Quality Control & Deduplication
    const qc = runQualityControl(
      allItems,
      analysis.lesson_title || req.lessonTitle,
      req.sourceReference
    );

    return {
      generationId,
      mode: "ai",
      provider: provider.name,
      model: provider.model,
      analysis,
      items: qc.cleanedItems,
      sentencePatterns: qc.sentencePatterns,
      qualityReport: qc.qualityReport,
    };
  }

  async generateMoreOrRegenerate(params: {
    subjectName: string;
    lessonTitle: string;
    sourceReference: string;
    sourceText: string;
    englishLevel: string;
    learningGoal: AiGeneratorGoal;
    level: LearningLevel;
    count: number;
    existingSentences: string[];
  }): Promise<{ mode: "ai" | "demo"; items: AiLearningItem[] }> {
    const cfg = getAiRuntimeConfig();
    const provider = getAiProvider();

    if (!provider || !cfg.configured) {
      const items = generateDemoItemsForLevel({
        subjectName: params.subjectName,
        lessonTitle: params.lessonTitle,
        sourceReference: params.sourceReference,
        level: params.level,
        count: Math.max(1, Math.min(10, params.count)),
        goal: params.learningGoal,
        startIndex: params.existingSentences.length,
        existingEnglish: params.existingSentences,
      });
      return { mode: "demo", items };
    }

    const levelPrompt = buildPromptForLevel(params.level, {
      subjectName: params.subjectName,
      lessonTitle: params.lessonTitle,
      sourceReference: params.sourceReference,
      englishLevel: params.englishLevel,
      learningGoal: params.learningGoal,
      count: Math.max(1, Math.min(10, params.count)),
      coreConcepts: [params.sourceText.slice(0, 600) || params.lessonTitle],
      keyTerms: [params.subjectName, params.lessonTitle],
      classroomSituations: ["Giảng bài và tương tác học sinh"],
      existingSentences: params.existingSentences,
    });

    const batch = await callWithValidatedRetry(
      provider,
      levelPrompt.system,
      levelPrompt.user,
      LEARNING_ITEMS_JSON_SCHEMA,
      generatedItemsBatchSchema
    );

    const qc = runQualityControl(
      batch.items.map((item) => ({ ...item, level: params.level })),
      params.lessonTitle,
      params.sourceReference
    );

    return { mode: "ai", items: qc.cleanedItems };
  }
}

export const aiLessonGeneratorService = new AiLessonGeneratorService();
