import { getAiRuntimeConfig } from "@/lib/ai/config";
import { GeminiProviderAdapter } from "@/lib/ai/providers/gemini-provider";
import { OpenAiCompatibleProviderAdapter } from "@/lib/ai/providers/openai-provider";
import type { AiProviderAdapter } from "@/lib/ai/providers/types";

export function getAiProvider(): AiProviderAdapter | null {
  const cfg = getAiRuntimeConfig();
  if (!cfg.configured) {
    return null;
  }

  if (cfg.provider === "openai") {
    return new OpenAiCompatibleProviderAdapter(
      cfg.apiKey,
      cfg.model,
      cfg.baseUrl ?? "https://api.openai.com/v1"
    );
  }

  return new GeminiProviderAdapter(cfg.apiKey, cfg.model);
}
