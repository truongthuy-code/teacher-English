export type AiProviderName = "gemini" | "openai";

export interface AiRuntimeConfig {
  configured: boolean;
  provider: AiProviderName;
  model: string;
  apiKey: string;
  baseUrl?: string;
}

export interface SafeAiRuntimeInfo {
  configured: boolean;
  provider: AiProviderName | "demo";
  model: string;
}

/**
 * Reads server-only AI environment variables.
 * NEVER import this file inside Client Components.
 */
export function getAiRuntimeConfig(): AiRuntimeConfig {
  const rawProvider = (process.env.AI_PROVIDER ?? "gemini").trim().toLowerCase();
  const provider: AiProviderName =
    rawProvider === "openai" ? "openai" : "gemini";

  const apiKey =
    provider === "gemini"
      ? (
          process.env.GEMINI_API_KEY ??
          process.env.GOOGLE_API_KEY ??
          process.env.AI_API_KEY ??
          ""
        ).trim()
      : (process.env.AI_API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim();

  const defaultModel =
    provider === "gemini" ? "gemini-3.5-flash-lite" : "gpt-4o-mini";
  const model = (process.env.AI_MODEL ?? defaultModel).trim() || defaultModel;
  const baseUrl = (
    process.env.AI_BASE_URL ?? "https://api.openai.com/v1"
  ).replace(/\/$/, "");

  return {
    configured: apiKey.length >= 12,
    provider,
    model,
    apiKey,
    baseUrl,
  };
}

export function getSafeAiRuntimeInfo(): SafeAiRuntimeInfo {
  const cfg = getAiRuntimeConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      provider: "demo",
      model: "demo-illustrative",
    };
  }
  return {
    configured: true,
    provider: cfg.provider,
    model: cfg.model,
  };
}
