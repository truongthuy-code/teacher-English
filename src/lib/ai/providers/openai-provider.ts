import type {
  AiProviderAdapter,
  StructuredGenerationParams,
} from "@/lib/ai/providers/types";

export class OpenAiCompatibleProviderAdapter implements AiProviderAdapter {
  readonly name = "openai";
  readonly model: string;
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(apiKey: string, model: string, baseUrl: string) {
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = baseUrl;
  }

  async generateStructuredJson(
    params: StructuredGenerationParams
  ): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${params.systemPrompt}\n\nReturn strictly valid JSON matching this JSON schema:\n${JSON.stringify(params.jsonSchema)}`,
          },
          { role: "user", content: params.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      throw new Error(
        `AI provider HTTP ${res.status}: ${errorText.slice(0, 200)}`
      );
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      throw new Error("AI provider trả về nội dung rỗng.");
    }
    return content.trim();
  }
}
