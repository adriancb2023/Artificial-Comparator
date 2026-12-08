import { describe, expect, it } from "vitest";
import {
  balanceScore,
  codingIndex,
  taskCostUsd,
  taskDurationSec,
} from "./metrics";
import type { Benchmark, Measurement } from "./schema";

function score(focus: Benchmark["focus"], value: number): Benchmark {
  return {
    id: focus,
    name: focus,
    focus,
    score: {
      value,
      unit: "percent",
      evidence: "verified",
      source: "https://example.com/bench",
      asOf: "2026-12-07",
    },
  };
}

function price(value: number, asOf: string): Measurement {
  return {
    value,
    unit: "usd-per-million",
    evidence: "vendor-reported",
    source: "https://example.com/price",
    asOf,
  };
}

describe("codingIndex", () => {
  it("uses the only available focus and keeps its weight", () => {
    const index = codingIndex([score("agent", 80)]);
    expect(index).toEqual({
      value: 80,
      coverage: ["agent"],
      weightSumUsed: 0.4,
    });
  });

  it("renormalizes weights when a focus is missing", () => {
    const index = codingIndex([score("agent", 80), score("generation", 60)]);
    expect(index?.coverage).toEqual(["agent", "generation"]);
    expect(index?.weightSumUsed).toBeCloseTo(0.65);
    expect(index?.value).toBeCloseTo((80 * 0.4 + 60 * 0.25) / 0.65);
  });

  it("returns null when there are no benchmarks", () => {
    expect(codingIndex([])).toBeNull();
  });
});

describe("task cost and balance", () => {
  it("prices the medium feature at 0.1375 USD for 5 and 25 USD per million", () => {
    const cost = taskCostUsd({
      inputUsdPerMillion: price(5, "2026-12-01"),
      outputUsdPerMillion: price(25, "2026-12-08"),
    });
    expect(cost.value).toBeCloseTo(0.1375);
    expect(cost.unit).toBe("usd");
    expect(cost.evidence).toBe("derived");
    expect(cost.source).toBe("derived:feature-media");
    expect(cost.asOf).toBe("2026-12-08");
  });

  it("divides coding index by cost and TTFT", () => {
    const balance = balanceScore({
      codingIndex: 80,
      costUsd: 0.0775,
      ttftSec: 0.5,
    });
    expect(balance).toBeCloseTo(688.1720430107527);
  });

  it("returns null balance when the task is free", () => {
    expect(balanceScore({ codingIndex: 80, costUsd: 0, ttftSec: 0.5 })).toBeNull();
  });

  it("estimates duration from TTFT and output speed", () => {
    const duration = taskDurationSec({
      ttft: {
        value: 500,
        unit: "ms",
        evidence: "verified",
        source: "https://example.com/ttft",
        asOf: "2026-12-08",
      },
      outputTokensPerSec: {
        value: 100,
        unit: "tokens-per-sec",
        evidence: "verified",
        source: "https://example.com/speed",
        asOf: "2026-12-08",
      },
    });
    expect(duration?.value).toBeCloseTo(25.5);
    expect(duration?.unit).toBe("sec");
    expect(duration?.evidence).toBe("derived");
  });

  it("returns null duration when output speed is zero", () => {
    expect(
      taskDurationSec({
        ttft: {
          value: 500,
          unit: "ms",
          evidence: "verified",
          source: "https://example.com/ttft",
          asOf: "2026-12-08",
        },
        outputTokensPerSec: {
          value: 0,
          unit: "tokens-per-sec",
          evidence: "verified",
          source: "https://example.com/speed",
          asOf: "2026-12-08",
        },
      }),
    ).toBeNull();
  });
});
