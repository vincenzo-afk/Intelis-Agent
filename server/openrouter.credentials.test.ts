import { describe, expect, it } from "vitest";

describe.skipIf(!process.env.OPENROUTER_API_KEY)("OpenRouter credential", () => {
  it("authenticates against OpenRouter", async () => {
    const response = await fetch("https://openrouter.ai/api/v1/key", {
      headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
    });
    expect(response.ok).toBe(true);
  }, 20_000);
});
