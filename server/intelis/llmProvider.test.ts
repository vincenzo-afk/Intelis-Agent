import { describe, expect, it } from "vitest";
import { resolveLlmProvider } from "./groq";

describe("resolveLlmProvider", () => {
  it("prefers OpenRouter when its key is set", () => {
    const provider = resolveLlmProvider({ OPENROUTER_API_KEY: "or-key", GROQ_API_KEY: "groq-key" });
    expect(provider.name).toBe("OpenRouter");
    expect(provider.url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(provider.model).toBe("meta-llama/llama-3.3-70b-instruct");
    expect(provider.headers.Authorization).toBe("Bearer or-key");
  });

  it("honours OPENROUTER_MODEL and APP_URL", () => {
    const provider = resolveLlmProvider({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "openai/gpt-4o-mini", APP_URL: "https://x.test" });
    expect(provider.model).toBe("openai/gpt-4o-mini");
    expect(provider.headers["HTTP-Referer"]).toBe("https://x.test");
  });

  it("falls back to Groq", () => {
    expect(resolveLlmProvider({ GROQ_API_KEY: "g" }).name).toBe("Groq");
  });

  it("fails clearly when no key is configured", () => {
    expect(() => resolveLlmProvider({})).toThrow(/OPENROUTER_API_KEY or GROQ_API_KEY/);
  });
});
