import { describe, expect, it } from "vitest";
import { parseCatalog } from "./catalog";
import { applyQuery, INITIAL_FILTERS, toggleSelection } from "./query";
import type { Focus, Model } from "./schema";

function measurement(unit: "percent" | "usd-per-million" | "ms" | "tokens" | "tokens-per-sec", value: number) {
  return {
    value,
    unit,
    evidence: "verified" as const,
    source: "https://example.com/metric",
    asOf: "2026-12-08",
  };
}

function makeModel(input: {
  id: string;
  licenseKind: "proprietary" | "open-weights";
  surfaces?: ("copilot" | "cursor")[];
  context: number | null;
  modalities?: ("text" | "code" | "image")[];
  benchmarks: { focus: Focus; value: number }[];
  price: { input: number; output: number } | null;
  ttftMs: number | null;
  tokensPerSec: number | null;
}): Model {
  const [model] = parseCatalog([
    {
      id: input.id,
      name: input.id,
      creator: "Lab",
      surfaces: input.surfaces ?? ["copilot"],
      license:
        input.licenseKind === "proprietary"
          ? { kind: "proprietary", name: "Propietaria" }
          : { kind: "open-weights", name: "MIT", spdx: "MIT" },
      contextTokens: input.context === null ? null : measurement("tokens", input.context),
      inputModalities: input.modalities ?? ["text", "code"],
      outputModalities: ["text", "code"],
      intelligence: null,
      benchmarks: input.benchmarks.map((benchmark) => ({
        id: benchmark.focus,
        name: benchmark.focus,
        focus: benchmark.focus,
        score: measurement("percent", benchmark.value),
      })),
      referenceProviderId: "api",
      providers: [
        {
          id: "api",
          name: "API",
          inputUsdPerMillion: input.price === null ? null : measurement("usd-per-million", input.price.input),
          outputUsdPerMillion: input.price === null ? null : measurement("usd-per-million", input.price.output),
          ttftMs: input.ttftMs === null ? null : measurement("ms", input.ttftMs),
          outputTokensPerSec:
            input.tokensPerSec === null ? null : measurement("tokens-per-sec", input.tokensPerSec),
          note: null,
        },
      ],
    },
  ]);
  if (model === undefined) {
    throw new Error("parseCatalog devolvió un catálogo vacío");
  }
  return model;
}

const agent = makeModel({
  id: "agent-only",
  licenseKind: "proprietary",
  context: 128000,
  benchmarks: [{ focus: "agent", value: 80 }],
  price: { input: 5, output: 25 },
  ttftMs: 500,
  tokensPerSec: 100,
});

const generator = makeModel({
  id: "generator",
  licenseKind: "open-weights",
  context: null,
  modalities: ["text", "code", "image"],
  benchmarks: [
    { focus: "agent", value: 50 },
    { focus: "generation", value: 90 },
  ],
  price: null,
  ttftMs: null,
  tokensPerSec: null,
});

describe("applyQuery", () => {
  it("drops models that lack the selected focus", () => {
    const rows = applyQuery([agent, generator], { ...INITIAL_FILTERS, focus: "generation" }, "coding");
    expect(rows.map((model) => model.id)).toEqual(["generator"]);
  });

  it("sorts a focus by that focus mean", () => {
    const peer = makeModel({
      id: "peer",
      licenseKind: "proprietary",
      context: 200000,
      benchmarks: [{ focus: "generation", value: 40 }],
      price: { input: 1, output: 1 },
      ttftMs: 100,
      tokensPerSec: 50,
    });
    const rows = applyQuery(
      [peer, generator],
      { ...INITIAL_FILTERS, focus: "generation" },
      "coding",
    );
    expect(rows.map((model) => model.id)).toEqual(["generator", "peer"]);
  });

  it("keeps a model only when it is offered on the selected product", () => {
    const cursorOnly = makeModel({
      id: "cursor-only",
      licenseKind: "proprietary",
      surfaces: ["cursor"],
      context: 1000,
      benchmarks: [{ focus: "agent", value: 10 }],
      price: { input: 1, output: 1 },
      ttftMs: null,
      tokensPerSec: null,
    });
    const rows = applyQuery([agent, cursorOnly], { ...INITIAL_FILTERS, surface: "cursor" }, "coding");
    expect(rows.map((model) => model.id)).toEqual(["cursor-only"]);
  });

  it("filters license, image input, and a context floor", () => {
    const open = applyQuery([agent, generator], { ...INITIAL_FILTERS, license: "open-weights" }, "coding");
    expect(open.map((model) => model.id)).toEqual(["generator"]);
    const vision = applyQuery([agent, generator], { ...INITIAL_FILTERS, modality: "image" }, "coding");
    expect(vision.map((model) => model.id)).toEqual(["generator"]);
    const floor = applyQuery(
      [agent, generator],
      { ...INITIAL_FILTERS, minContextTokens: 128000 },
      "coding",
    );
    expect(floor.map((model) => model.id)).toEqual(["agent-only"]);
  });

  it("drops models with unknown cost or TTFT when a max is set", () => {
    const byCost = applyQuery([agent, generator], { ...INITIAL_FILTERS, maxCostUsd: 1 }, "cost");
    expect(byCost.map((model) => model.id)).toEqual(["agent-only"]);
    const byTtft = applyQuery([agent, generator], { ...INITIAL_FILTERS, maxTtftMs: 1000 }, "ttft");
    expect(byTtft.map((model) => model.id)).toEqual(["agent-only"]);
  });

  it("reverses a numeric column when the direction flips", () => {
    const cheap = makeModel({
      id: "cheap",
      licenseKind: "proprietary",
      context: 1000,
      benchmarks: [{ focus: "agent", value: 10 }],
      price: { input: 1, output: 1 },
      ttftMs: null,
      tokensPerSec: null,
    });
    const rows = applyQuery([agent, cheap], INITIAL_FILTERS, "cost", "desc");
    expect(rows.map((model) => model.id)).toEqual(["agent-only", "cheap"]);
  });

  it("sorts null intelligence after a known value", () => {
    const [smart] = parseCatalog([
      {
        id: "smart",
        name: "smart",
        creator: "Lab",
        surfaces: ["copilot"],
        license: { kind: "proprietary", name: "Propietaria" },
        contextTokens: measurement("tokens", 1000),
        inputModalities: ["text", "code"],
        outputModalities: ["text", "code"],
        intelligence: {
          value: 70,
          unit: "index",
          evidence: "verified",
          source: "https://example.com/iq",
          asOf: "2026-12-08",
        },
        benchmarks: [
          {
            id: "agent",
            name: "agent",
            focus: "agent",
            score: measurement("percent", 10),
          },
        ],
        referenceProviderId: "api",
        providers: [
          {
            id: "api",
            name: "API",
            inputUsdPerMillion: measurement("usd-per-million", 1),
            outputUsdPerMillion: measurement("usd-per-million", 1),
            ttftMs: measurement("ms", 10),
            outputTokensPerSec: measurement("tokens-per-sec", 10),
            note: null,
          },
        ],
      },
    ]);
    if (smart === undefined) {
      throw new Error("parseCatalog devolvió un catálogo vacío");
    }
    const rows = applyQuery([agent, smart], INITIAL_FILTERS, "intelligence");
    expect(rows.map((model) => model.id)).toEqual(["smart", "agent-only"]);
  });
});

describe("toggleSelection", () => {
  it("adds until four and then refuses a fifth", () => {
    let ids: string[] = [];
    for (const id of ["a", "b", "c", "d"]) {
      const next = toggleSelection(ids, id);
      expect(next.ok).toBe(true);
      if (next.ok) {
        ids = next.ids;
      }
    }
    const added = toggleSelection(ids, "e");
    expect(added).toEqual({ ok: true, ids: ["a", "b", "c", "d", "e"] });
    const removed = toggleSelection(ids, "b");
    expect(removed).toEqual({ ok: true, ids: ["a", "c", "d"] });
  });
});
