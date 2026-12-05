import { GoogleGenAI } from "@google/genai";
import type {
  AiProviderAdapter,
  StructuredGenerationParams,
} from "@/lib/ai/providers/types";

const AI_PROVIDER_TIMEOUT_MS = 50_000;
const SDK_HTTP_TIMEOUT_MS = 48_000;

type SupportedThinkingLevel = "minimal" | "low" | "medium" | "high";

function resolveThinkingLevel(
  model: string,
  requested?: SupportedThinkingLevel
): SupportedThinkingLevel | undefined {
  if (!/^gemini-(3|4)/i.test(model)) {
    return undefined;
  }

  const envOverride = (process.env.AI_THINKING_LEVEL ?? "").trim().toLowerCase();
  if (
    envOverride === "minimal" ||
    envOverride === "low" ||
    envOverride === "medium" ||
    envOverride === "high"
  ) {
    return envOverride;
  }

  // `minimal` (near-off thinking, lowest latency) is supported on 3.5-flash-lite, 3.1-flash-lite,
  // 3.6-flash, and 3-flash-preview, but NOT on Gemini 4 models or 3.8-flash (which use `low`).
  if (/^gemini-(3\.5-flash-lite|3\.1-flash-lite|3\.6-flash|3-flash-preview)/i.test(model)) {
    return requested ?? "minimal";
  }

  return requested ?? "low";
}

function formatGeminiError(err: unknown, model: string): Error {
  const raw = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === "object" && err !== null && "statusCode" in err
      ? Number((err as { statusCode?: number }).statusCode)
      : typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status)
        : undefined;

  if (status === 401 || status === 403 || /\b(401|403|API_KEY_INVALID|PERMISSION_DENIED)\b/i.test(raw)) {
    return new Error(
      `GEMINI_API_KEY không hợp lệ hoặc không có quyền truy cập model "${model}". Vui lòng kiểm tra biến môi trường trên Vercel.`
    );
  }
  if (status === 404 || /\b(404|NOT_FOUND)\b/i.test(raw)) {
    return new Error(
      `Model "${model}" không khả dụng với API key hiện tại (404). Hãy kiểm tra biến AI_MODEL (ví dụ: gemini-4-hydrogen hoặc gemini-3.5-flash-lite).`
    );
  }
  if (status === 429 || /\b(429|RESOURCE_EXHAUSTED|quota|rate limit)\b/i.test(raw)) {
    return new Error(
      "Gemini API đang vượt giới hạn tần suất / quota (429). Vui lòng đợi vài giây rồi thử lại."
    );
  }
  if (/timeout|timed out|aborted|quá thời gian chờ/i.test(raw)) {
    return new Error(
      `Yêu cầu Gemini API (model "${model}") quá thời gian chờ (50 giây). Vui lòng thử giảm số câu mỗi lần tạo (chọn preset "Gọn nhanh" hoặc "Chỉ CORE") hoặc đặt AI_MODEL=gemini-3.5-flash-lite trên Vercel.`
    );
  }

  return new Error(`Lỗi Gemini API (${model}): ${raw.slice(0, 260)}`);
}

export class GeminiProviderAdapter implements AiProviderAdapter {
  readonly name = "gemini";
  readonly model: string;
  private readonly client: GoogleGenAI;

  constructor(apiKey: string, model: string) {
    this.model = model;
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateStructuredJson(
    params: StructuredGenerationParams
  ): Promise<string> {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => {
        reject(
          new Error(
            `Yêu cầu Gemini API (model "${this.model}") quá thời gian chờ (50 giây). Vui lòng thử giảm số câu mỗi lần tạo (chọn preset "Gọn nhanh" hoặc "Chỉ CORE") hoặc đặt AI_MODEL=gemini-3.5-flash-lite trên Vercel.`
          )
        );
      }, AI_PROVIDER_TIMEOUT_MS);
    });

    const thinkingLevel = resolveThinkingLevel(this.model, params.thinkingLevel);

    const requestBody = {
      model: this.model,
      system_instruction: params.systemPrompt,
      input: params.userPrompt,
      store: false,
      ...(thinkingLevel
        ? {
            generation_config: {
              thinking_level: thinkingLevel,
            },
          }
        : {}),
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: params.jsonSchema,
      } as unknown as Record<string, unknown>,
    };

    try {
      const response = await Promise.race([
        // Disable hidden exponential retries so real 401/404/429 errors surface immediately
        // instead of stalling for 45 seconds behind a generic timeout.
        this.client.interactions.create(requestBody, {
          timeout_ms: SDK_HTTP_TIMEOUT_MS,
          retries: { strategy: "none" },
        }),
        timeoutPromise,
      ]);

      const typed = response as {
        output_text?: string | null;
        outputs?: Array<{ type?: string; text?: string }>;
      };

      const directText = typed.output_text?.trim();
      if (directText) {
        return directText;
      }

      const fallbackText = (typed.outputs ?? [])
        .filter((o) => o?.type === "text" && typeof o.text === "string")
        .map((o) => o.text ?? "")
        .join("")
        .trim();

      if (!fallbackText) {
        throw new Error("Gemini API trả về nội dung rỗng.");
      }
      return fallbackText;
    } catch (err) {
      console.error("[gemini-provider] call failed:", this.model, err);
      throw formatGeminiError(err, this.model);
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }
}
