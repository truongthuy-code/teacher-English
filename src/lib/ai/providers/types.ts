export interface StructuredGenerationParams {
  systemPrompt: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
  thinkingLevel?: "low" | "medium" | "high";
}

export interface AiProviderAdapter {
  readonly name: string;
  readonly model: string;
  generateStructuredJson(params: StructuredGenerationParams): Promise<string>;
}
