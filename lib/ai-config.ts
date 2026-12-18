export type AiProviderConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  source: "openai" | "omniroute" | "none";
};

function clean(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "";
}

export function resolveAiProviderConfig(env: NodeJS.ProcessEnv = process.env): AiProviderConfig {
  const openAiBaseUrl = clean(env.OPENAI_BASE_URL);
  const openAiApiKey = clean(env.OPENAI_API_KEY);
  const openAiModel = clean(env.OPENAI_MODEL);

  // Explicit OpenAI-compatible config wins for backward compatibility.
  if (openAiBaseUrl || openAiApiKey || openAiModel) {
    return {
      baseUrl: (openAiBaseUrl || "https://api.openai.com/v1").replace(/\/+$/, ""),
      apiKey: openAiApiKey,
      model: openAiModel,
      source: "openai",
    };
  }

  const omniBaseUrl = clean(env.OMNIROUTE_BASE_URL);
  const omniApiKey = clean(env.OMNIROUTE_API_KEY);
  const omniModel = clean(env.OMNIROUTE_MODEL);

  if (omniBaseUrl || omniApiKey || omniModel) {
    return {
      baseUrl: (omniBaseUrl || "http://localhost:20128/v1").replace(/\/+$/, ""),
      apiKey: omniApiKey,
      model: omniModel,
      source: "omniroute",
    };
  }

  return {
    baseUrl: "http://localhost:20128/v1",
    apiKey: "",
    model: "",
    source: "none",
  };
}

export function isAiProviderConfigured(config: AiProviderConfig) {
  return Boolean(config.apiKey && config.model);
}

export function aiConfigErrorMessage() {
  return "AI is not configured. Set OMNIROUTE_BASE_URL/OMNIROUTE_API_KEY/OMNIROUTE_MODEL (or OPENAI_*).";
}
