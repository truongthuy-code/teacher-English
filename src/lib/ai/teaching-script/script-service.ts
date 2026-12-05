import { getAiRuntimeConfig } from "@/lib/ai/config";
import { GeminiProviderAdapter } from "@/lib/ai/providers/gemini-provider";
import { OpenAiCompatibleProviderAdapter } from "@/lib/ai/providers/openai-provider";
import {
  evaluateTeachingCoachDemo,
  extractSlideBlocks,
  generateDemoTeachingScript,
} from "@/lib/ai/teaching-script/demo-script-generator";
import {
  buildTeachingScriptSystemPrompt,
  buildTeachingScriptUserPrompt,
} from "@/lib/ai/teaching-script/prompts";
import {
  aiScriptModelResponseSchema,
  TEACHING_SCRIPT_JSON_SCHEMA,
  type GenerateScriptRequest,
  type TeachingCoachRequest,
} from "@/lib/ai/teaching-script/schemas";
import type {
  TeachingCoachFeedback,
  TeachingScriptLine,
  TeachingSlideBlock,
} from "@/types";

export interface TeachingScriptServiceOutput {
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  lines: TeachingScriptLine[];
  slides: TeachingSlideBlock[];
  notice?: string;
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function generateTeachingScriptOnServer(
  req: GenerateScriptRequest
): Promise<TeachingScriptServiceOutput> {
  const cfg = getAiRuntimeConfig();

  if (!cfg.configured) {
    const demo = generateDemoTeachingScript(req);
    return {
      runtimeMode: "demo",
      provider: "demo",
      model: "demo-teaching-script-generator",
      lines: demo.lines,
      slides: demo.slides,
      notice:
        "Chưa cấu hình AI API key trên server — đang tạo kịch bản giảng dạy bằng Chế độ Demo minh họa bám sát bài học.",
    };
  }

  const adapter =
    cfg.provider === "openai"
      ? new OpenAiCompatibleProviderAdapter(
          cfg.apiKey,
          cfg.model,
          cfg.baseUrl ?? "https://api.openai.com/v1"
        )
      : new GeminiProviderAdapter(cfg.apiKey, cfg.model);

  const rawText = await adapter.generateStructuredJson({
    systemPrompt: buildTeachingScriptSystemPrompt(req),
    userPrompt: buildTeachingScriptUserPrompt(req),
    jsonSchema: TEACHING_SCRIPT_JSON_SCHEMA,
  });

  const parsedJson = JSON.parse(stripJsonFences(rawText)) as unknown;
  const validated = aiScriptModelResponseSchema.parse(parsedJson);

  const slides =
    validated.slides.length > 0
      ? validated.slides
      : req.enableSlideMode
        ? extractSlideBlocks(req)
        : [];

  return {
    runtimeMode: "ai",
    provider: adapter.name,
    model: adapter.model,
    lines: validated.lines,
    slides,
  };
}

export async function runTeachingCoachOnServer(
  req: TeachingCoachRequest
): Promise<{
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  feedback: TeachingCoachFeedback;
  notice?: string;
}> {
  const cfg = getAiRuntimeConfig();
  const baseMetrics = evaluateTeachingCoachDemo(req);

  if (!cfg.configured) {
    return {
      runtimeMode: "demo",
      provider: "demo",
      model: "demo-teaching-coach",
      feedback: baseMetrics,
      notice:
        "Chưa cấu hình AI API key — AI Teaching Coach đang chạy ở Chế độ Demo minh họa.",
    };
  }

  const adapter =
    cfg.provider === "openai"
      ? new OpenAiCompatibleProviderAdapter(
          cfg.apiKey,
          cfg.model,
          cfg.baseUrl ?? "https://api.openai.com/v1"
        )
      : new GeminiProviderAdapter(cfg.apiKey, cfg.model);

  const coachSchema: Record<string, unknown> = {
    type: "object",
    required: [
      "contentSummary",
      "contentNote",
      "contentScore",
      "languageSummary",
      "languageNote",
      "languageScore",
      "claritySummary",
      "clarityNote",
      "clarityScore",
      "improvements",
      "polishedSuggestion",
      "encouragementVi",
    ],
    properties: {
      contentSummary: { type: "string" },
      contentNote: { type: "string" },
      contentScore: { type: "number" },
      languageSummary: { type: "string" },
      languageNote: { type: "string" },
      languageScore: { type: "number" },
      claritySummary: { type: "string" },
      clarityNote: { type: "string" },
      clarityScore: { type: "number" },
      improvements: { type: "array", items: { type: "string" } },
      polishedSuggestion: { type: "string" },
      encouragementVi: { type: "string" },
    },
  };

  try {
    const raw = await adapter.generateStructuredJson({
      systemPrompt:
        "You are an encouraging Bilingual Teaching Coach for Vietnamese teachers. Evaluate content accuracy (never distort subject facts), classroom language naturalness, and clarity in Vietnamese. Return strict JSON.",
      userPrompt: [
        `Subject: ${req.subjectName} | Lesson: ${req.lessonTitle}`,
        `Practice mode: ${req.practiceMode} | Script Level: ${req.scriptLevel}`,
        req.referenceScriptText
          ? `Reference Script:\n${req.referenceScriptText}`
          : "",
        `Teacher's transcript (${req.inputMethod}, ${req.durationSeconds}s): "${req.transcript}"`,
      ]
        .filter(Boolean)
        .join("\n"),
      jsonSchema: coachSchema,
    });

    const parsed = JSON.parse(stripJsonFences(raw)) as {
      contentSummary?: string;
      contentNote?: string;
      contentScore?: number;
      languageSummary?: string;
      languageNote?: string;
      languageScore?: number;
      claritySummary?: string;
      clarityNote?: string;
      clarityScore?: number;
      improvements?: string[];
      polishedSuggestion?: string;
      encouragementVi?: string;
    };

    return {
      runtimeMode: "ai",
      provider: adapter.name,
      model: adapter.model,
      feedback: {
        ...baseMetrics,
        content: {
          score: parsed.contentScore ?? baseMetrics.content.score,
          summary: parsed.contentSummary ?? baseMetrics.content.summary,
          note: parsed.contentNote ?? baseMetrics.content.note,
        },
        language: {
          score: parsed.languageScore ?? baseMetrics.language.score,
          summary: parsed.languageSummary ?? baseMetrics.language.summary,
          note: parsed.languageNote ?? baseMetrics.language.note,
        },
        clarity: {
          score: parsed.clarityScore ?? baseMetrics.clarity.score,
          summary: parsed.claritySummary ?? baseMetrics.clarity.summary,
          note: parsed.clarityNote ?? baseMetrics.clarity.note,
        },
        improvements:
          Array.isArray(parsed.improvements) && parsed.improvements.length > 0
            ? parsed.improvements
            : baseMetrics.improvements,
        polishedSuggestion:
          parsed.polishedSuggestion ?? baseMetrics.polishedSuggestion,
        encouragementVi: parsed.encouragementVi ?? baseMetrics.encouragementVi,
      },
    };
  } catch {
    return {
      runtimeMode: "demo",
      provider: "demo-fallback",
      model: "demo-teaching-coach",
      feedback: baseMetrics,
    };
  }
}
