import { getAiRuntimeConfig } from "@/lib/ai/config";
import { GeminiProviderAdapter } from "@/lib/ai/providers/gemini-provider";
import { OpenAiCompatibleProviderAdapter } from "@/lib/ai/providers/openai-provider";
import {
  buildHonestPronunciationAssessment,
  runDemoSpeakingEngine,
  type SpeakingTurnResult,
} from "@/lib/ai/speaking/demo-speaking-engine";
import {
  buildSpeakingSystemPrompt,
  buildSpeakingUserPrompt,
  detectVietnameseSpeakingInput,
} from "@/lib/ai/speaking/prompts";
import {
  SPEAKING_JSON_SCHEMA,
  speakingAiModelOutputSchema,
  type SpeakingRespondRequest,
} from "@/lib/ai/speaking/schemas";

export interface SpeakingServiceResponse {
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  turn: SpeakingTurnResult;
  notice?: string;
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function generateSpeakingTurn(
  req: SpeakingRespondRequest
): Promise<SpeakingServiceResponse> {
  const cfg = getAiRuntimeConfig();

  if (!cfg.configured) {
    return {
      runtimeMode: "demo",
      provider: "demo",
      model: "demo-speaking-coach",
      turn: runDemoSpeakingEngine(req),
      notice:
        "Chưa cấu hình AI API key trên server — đang phản hồi bằng Chế độ Demo minh họa có phân tích văn bản cơ bản.",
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

  const systemPrompt = buildSpeakingSystemPrompt(req);
  const userPrompt = buildSpeakingUserPrompt(req);

  const rawText = await adapter.generateStructuredJson({
    systemPrompt,
    userPrompt,
    jsonSchema: SPEAKING_JSON_SCHEMA,
  });

  const parsedJson = JSON.parse(stripJsonFences(rawText)) as unknown;
  const validated = speakingAiModelOutputSchema.parse(parsedJson);

  const isVietnameseInput = detectVietnameseSpeakingInput(
    req.userMessage,
    req.spokenLanguage
  );
  const repeatSentence =
    validated.repeatTargetEnglish?.trim() ||
    (isVietnameseInput ? validated.feedback.suggestedAnswers.simple : "");

  return {
    runtimeMode: "ai",
    provider: adapter.name,
    model: adapter.model,
    turn: {
      aiReply: validated.aiReply,
      speakerLabel: validated.speakerLabel,
      vietnameseHelper: validated.vietnameseHelper,
      suggestedSpeed: validated.suggestedSpeed,
      isVietnameseHelpTurn:
        Boolean(validated.isVietnameseHelpTurn || isVietnameseInput) &&
        Boolean(repeatSentence),
      repeatTargetEnglish: repeatSentence || undefined,
      feedback: {
        ...validated.feedback,
        pronunciation: buildHonestPronunciationAssessment(req),
      },
    },
  };
}
