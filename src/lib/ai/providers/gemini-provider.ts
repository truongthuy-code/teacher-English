import { GoogleGenAI } from "@google/genai";
import type {
  AiProviderAdapter,
  StructuredGenerationParams,
} from "@/lib/ai/providers/types";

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
    const response = await this.client.interactions.create({
      model: this.model,
      system_instruction: params.systemPrompt,
      input: params.userPrompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: params.jsonSchema,
      } as unknown as Record<string, unknown>,
    });

    const output = (response as { output_text?: string | null }).output_text;
    if (!output || !output.trim()) {
      throw new Error("Gemini API trả về nội dung rỗng.");
    }
    return output.trim();
  }
}
