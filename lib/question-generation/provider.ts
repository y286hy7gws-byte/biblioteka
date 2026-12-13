import type { AIProvider, GenerationRequest, ProviderResult } from "./types";

export const generationSystemPrompt = "Create original educational practice questions strictly from the supplied licensed source excerpt and competencies. Do not copy passages verbatim. Never claim official exam provenance. Return JSON {questions:[...]} with bilingual ru/kk question, options and explanations, correctOptionIds, type, difficulty, questionType, sourceAttribution, sourceLanguage. Return exactly requested count. If source is insufficient, return fewer rather than inventing curriculum facts.";

/** OpenAI Chat Completions compatible adapter. It is inert until a job is run. */
export class OpenAICompatibleProvider implements AIProvider {
  readonly id = "openai-compatible";
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(config = {
    baseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
    apiKey: process.env.OPENAI_API_KEY ?? "",
    model: process.env.OPENAI_MODEL ?? "",
  }) {
    if (!config.apiKey || !config.model) throw new Error("Generation provider is not configured.");
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.apiKey = config.apiKey;
    this.model = config.model;
  }

  async generate(request: GenerationRequest, signal?: AbortSignal): Promise<ProviderResult> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" },
      signal,
      body: JSON.stringify({
        model: this.model,
        temperature: 0.3,
        max_tokens: Math.min(10_000, Math.max(512, request.count * 1200)),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: generationSystemPrompt },
          { role: "user", content: JSON.stringify(request) },
        ],
      }),
    });
    if (!response.ok) throw new Error(`Provider request failed (${response.status}).`);
    const body = await response.json() as { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } };
    const content = body.choices?.[0]?.message?.content;
    if (!content) throw new Error("Provider returned an empty response.");
    const parsed = JSON.parse(content) as { questions?: ProviderResult["questions"] };
    if (!Array.isArray(parsed.questions)) throw new Error("Provider response does not contain a questions array.");
    return { questions: parsed.questions, inputTokens: body.usage?.prompt_tokens ?? 0, outputTokens: body.usage?.completion_tokens ?? 0 };
  }
}
