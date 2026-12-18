export type QuestionKind =
  "SINGLE" | "MULTIPLE" | "CALCULATION" | "TEXT_ANALYSIS" | "TABLE_ANALYSIS" | "DIAGRAM_ANALYSIS";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type LanguageCode = "ru" | "kk";

export type GeneratedQuestion = {
  type: QuestionKind;
  difficulty: Difficulty;
  questionType: "TEXT" | "TABLE" | "DIAGRAM";
  translations: {
    ru: { question: string; options: { id: string; text: string }[]; explanation: string };
    kk: { question: string; options: { id: string; text: string }[]; explanation: string };
  };
  correctOptionIds: string[];
  sourceAttribution: string;
  sourceLanguage: LanguageCode;
};

export type GenerationRequest = {
  subjectCode: string;
  topicId: string;
  competencies: string[];
  difficulty: Difficulty;
  count: number;
  language: LanguageCode;
  source: { title: string; version: string; excerpt: string; license: string | null };
};

export type ProviderResult = {
  questions: GeneratedQuestion[];
  inputTokens: number;
  outputTokens: number;
};

export interface AIProvider {
  readonly id: string;
  readonly model: string;
  generate(request: GenerationRequest, signal?: AbortSignal): Promise<ProviderResult>;
}
