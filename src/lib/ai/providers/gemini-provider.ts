import { GoogleGenAI } from "@google/genai";
import type {
  AiProviderAdapter,
  StructuredGenerationParams,
} from "@/lib/ai/providers/types";

const AI_PROVIDER_TIMEOUT_MS = 45_000;
const SDK_HTTP_TIMEOUT_MS = 42_000;

type SupportedThinkingLevel = "low" | "medium" | "high";

function resolveThinkingLevel(
  model: string,
  requested?: SupportedThinkingLevel
): SupportedThinkingLevel | undefined {
  // Gemini 4 & Gemini 3.x models support `thinking_level`; Gemini 4 Hydrogen defaults
  // to `high` (deep reasoning) which causes >45s latency on interactive chat/JSON tasks.
  // Defaulting to `low` keeps quality high while cutting response time to ~2-5 seconds.
  if (!/^gemini-(3|4)/i.test(model)) {
    return undefined;
  }

  const envOverride = (process.env.AI_THINKING_LEVEL ?? "").trim().toLowerCase();
  if (envOverride === "low" || envOverride === "medium" || envOverride === "high") {
    return envOverride;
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
      `Yêu cầu Gemini API (model "${model}") quá thời gian chờ (45 giây). Vui lòng thử lại hoặc đặt AI_MODEL=gemini-3.5-flash-lite để phản hồi nhanh hơn.`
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
            `Yêu cầu Gemini API (model "${this.model}") quá thời gian chờ (45 giây). Vui lòng thử lại hoặc đặt AI_MODEL=gemini-3.5-flash-lite để phản hồi nhanh hơn.`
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
