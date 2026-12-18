import test from "node:test";
import assert from "node:assert/strict";

import { aiConfigErrorMessage, isAiProviderConfigured, resolveAiProviderConfig } from "../lib/ai-config.ts";

test("resolveAiProviderConfig prefers explicit OPENAI_* over OMNIROUTE_*", () => {
  const config = resolveAiProviderConfig({
    OPENAI_BASE_URL: "https://example.test/v1/",
    OPENAI_API_KEY: "openai-key",
    OPENAI_MODEL: "gpt-test",
    OMNIROUTE_BASE_URL: "http://localhost:20128/v1",
    OMNIROUTE_API_KEY: "omni-key",
    OMNIROUTE_MODEL: "auto",
  });
  assert.deepEqual(config, {
    baseUrl: "https://example.test/v1",
    apiKey: "openai-key",
    model: "gpt-test",
    source: "openai",
  });
  assert.equal(isAiProviderConfigured(config), true);
});

test("resolveAiProviderConfig uses OMNIROUTE_* when OPENAI_* is not set", () => {
  const config = resolveAiProviderConfig({
    OMNIROUTE_BASE_URL: "http://localhost:20128/v1/",
    OMNIROUTE_API_KEY: "omni-key",
    OMNIROUTE_MODEL: "auto/cheap",
  });
  assert.deepEqual(config, {
    baseUrl: "http://localhost:20128/v1",
    apiKey: "omni-key",
    model: "auto/cheap",
    source: "omniroute",
  });
});

test("resolveAiProviderConfig returns unconfigured default when no AI env is set", () => {
  const config = resolveAiProviderConfig({});
  assert.equal(config.source, "none");
  assert.equal(config.baseUrl, "http://localhost:20128/v1");
  assert.equal(isAiProviderConfigured(config), false);
  assert.match(aiConfigErrorMessage(), /OMNIROUTE_/);
});
