import { describe, expect, it } from "vitest";
import { parseCatalog } from "./catalog";
import { flowCost, optimizeAssignment, percentCheaper, pricePerTask } from "./flow";
import { TASKS } from "./tasks";

function model(id: string, input: number, output: number, intelligence: number | null) {
  const [parsed] = parseCatalog([
    {
      id,
      name: id,
      creator: "Lab",
      surfaces: ["copilot"],
      license: { kind: "proprietary", name: "Propietaria" },
      contextTokens: null,
      inputModalities: ["text"],
      outputModalities: ["text"],
      intelligence:
        intelligence === null
          ? null
          : {
              value: intelligence,
              unit: "index",
              evidence: "vendor-reported",
              source: "https://example.com/iq",
              asOf: "2026-12-08",
            },
      benchmarks: [],
      referenceProviderId: "api",
      providers: [
        {
          id: "api",
          name: "API",
          inputUsdPerMillion: {
            value: input,
            unit: "usd-per-million",
            evidence: "vendor-reported",
            source: "https://example.com/price",
            asOf: "2026-12-08",
          },
          outputUsdPerMillion: {
            value: output,
            unit: "usd-per-million",
            evidence: "vendor-reported",
            source: "https://example.com/price",
            asOf: "2026-12-08",
          },
          ttftMs: null,
          outputTokensPerSec: null,
          note: null,
        },
      ],
    },
  ]);
  if (parsed === undefined) {
    throw new Error("modelo vacío");
  }
  return parsed;
}

describe("flow", () => {
  it("prices a medium task from token counts", () => {
    const cheap = model("cheap", 1, 2, 20);
    const cost = pricePerTask(cheap, TASKS.medium.inputTokens, TASKS.medium.outputTokens);
    expect(cost).toBeCloseTo((15000 * 1 + 2500 * 2) / 1_000_000);
  });

  it("assigns the highest intelligence to planning and the cheapest model to code", () => {
    const cheap = model("cheap", 1, 1, 10);
    const smart = model("smart", 10, 10, 90);
    const assignment = optimizeAssignment([cheap, smart]);
    expect(assignment).toEqual({
      planner: "smart",
      research: "cheap",
      code: "cheap",
      debug: "cheap",
    });
    const total = flowCost([cheap, smart], assignment ?? { planner: "", research: "", code: "", debug: "" }, TASKS.small);
    const allSmart = flowCost(
      [cheap, smart],
      { planner: "smart", research: "smart", code: "smart", debug: "smart" },
      TASKS.small,
    );
    expect(total).not.toBeNull();
    expect(allSmart).not.toBeNull();
    if (total !== null && allSmart !== null) {
      expect(percentCheaper(allSmart, total)).toBeGreaterThan(0);
    }
  });
});