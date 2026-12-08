import { describe, expect, it } from "vitest";
import { catalog, parseCatalog } from "./catalog";
import { independentBenchmark } from "./coding-categories";

describe("catalog", () => {
  it("loads coding-tool models priced from OpenRouter when the API lists them", () => {
    expect(catalog.length).toBeGreaterThan(8);
    for (const model of catalog) {
      expect(model.surfaces.length).toBeGreaterThan(0);
    }
    const sol = catalog.find((model) => model.id === "openai/gpt-6.2-sol");
    expect(sol?.surfaces).toContain("codex");
    expect(sol?.surfaces).toContain("copilot");
    expect(sol?.providers[0]?.inputUsdPerMillion?.value).toBe(2);
    expect(sol?.providers[0]?.inputUsdPerMillion?.source).toBe(
      "https://openrouter.ai/api/v1/models",
    );
    expect(sol?.intelligence?.value).toBe(57);
    const haiku = catalog.find((model) => model.id === "anthropic/claude-haiku-4.5");
    const swe = haiku?.benchmarks.find((item) => item.id === "swe-bench-verified");
    expect(swe?.score.value).toBe(66.6);
    expect(swe?.score.evidence).toBe("verified");
    const withCode = catalog.filter((model) => model.benchmarks.length > 0);
    expect(withCode.length).toBeGreaterThan(30);
    const grok = catalog.find((model) => model.id === "x-ai/grok-4.7");
    expect(grok?.surfaces).toContain("cursor");
    const grok46 = catalog.find((model) => model.name === "Grok 4.6");
    const deepSwe = independentBenchmark(grok46!, "deepswe-1.1");
    expect(deepSwe?.effort).toBe("xhigh");
    expect(deepSwe?.score.value).toBe(66.74);
    expect(grok46?.benchmarks.filter((item) => item.id === "deepswe-1.1" && item.effort).length).toBeGreaterThan(1);
    const free = catalog.filter((model) => model.surfaces.includes("opencode-free"));
    expect(free).toHaveLength(9);
    expect(free.every((model) => model.providers[0]?.inputUsdPerMillion?.value === 0)).toBe(true);
  });

  it("rejects a catalog whose reference provider is missing", () => {
    expect(() =>
      parseCatalog([
        {
          id: "broken",
          name: "Broken",
          creator: "Lab",
          surfaces: ["copilot"],
          license: { kind: "proprietary", name: "Propietaria" },
          contextTokens: null,
          inputModalities: ["text"],
          outputModalities: ["text"],
          intelligence: null,
          benchmarks: [],
          referenceProviderId: "missing",
          providers: [
            {
              id: "api",
              name: "API",
              inputUsdPerMillion: null,
              outputUsdPerMillion: null,
              ttftMs: null,
              outputTokensPerSec: null,
              note: null,
            },
          ],
        },
      ]),
    ).toThrow(/Catálogo inválido/);
  });
});
