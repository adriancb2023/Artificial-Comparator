import { describe, expect, it } from "vitest";
import { catalog } from "./catalog";
import {
  codingPublished,
  effortRank,
  hasOfficial,
  officialCatalogIds,
  officialModel,
  referenceSheet,
  selectCoding,
  selectReference,
  type OfficialBenchmark,
  type OfficialEffort,
} from "./official";
import { formatNumber, formatPublished } from "../ui/format";

function bench(input: {
  name: string;
  score: number;
  unit?: string | null;
  variant?: string | null;
}): OfficialBenchmark {
  return {
    name: input.name,
    score: input.score,
    unit: input.unit === undefined ? "percent" : input.unit,
    pageLabel: null,
    harness: null,
    variant: input.variant === undefined ? null : input.variant,
    sourceUrl: null,
    asOf: null,
  };
}

function effort(input: {
  pageLabel: string | null;
  intelligence?: number | null;
  inputUsdPerMillion?: number | null;
  outputUsdPerMillion?: number | null;
  ttftSeconds?: number | null;
  contextTokens?: number | null;
  benchmarks?: OfficialBenchmark[];
}): OfficialEffort {
  return {
    pageLabel: input.pageLabel,
    sourceUrl: null,
    intelligence: input.intelligence ?? null,
    inputUsdPerMillion: input.inputUsdPerMillion ?? null,
    outputUsdPerMillion: input.outputUsdPerMillion ?? null,
    ttftSeconds: input.ttftSeconds ?? null,
    contextTokens: input.contextTokens ?? null,
    benchmarks: input.benchmarks ?? [],
  };
}

describe("effort rank", () => {
  it("orders max above xhigh and does not treat xhigh as high", () => {
    expect(effortRank("max")).toBeGreaterThan(effortRank("Xhigh"));
    expect(effortRank("xhigh")).toBeGreaterThan(effortRank("high"));
    expect(effortRank("Claude Opus 4.8 (Max)")).toBe(effortRank("Max"));
    expect(effortRank("Claude Sonnet 4.6 (Non-reasoning, High)")).toBe(effortRank("high"));
    expect(effortRank("Claude Sonnet 4.6 (Non-reasoning, Low)")).toBe(effortRank("low"));
    expect(effortRank(null)).toBeLessThan(effortRank("none"));
    expect(effortRank("Non-reasoning")).toBeLessThan(effortRank("low"));
  });
});

describe("selectCoding", () => {
  it("keeps the highest pageLabel and not the highest score", () => {
    const cell = selectCoding(
      [
        effort({
          pageLabel: "low",
          benchmarks: [bench({ name: "Terminal-Bench 2.1", score: 99 })],
        }),
        effort({
          pageLabel: "Max",
          benchmarks: [bench({ name: "Terminal-Bench 2.1", score: 10 })],
        }),
      ],
      "terminal21",
    );
    expect(cell?.score).toBe(10);
    expect(cell?.pageLabel).toBe("Max");
  });

  it("uses the first published score inside that effort", () => {
    const cell = selectCoding(
      [
        effort({
          pageLabel: "max",
          benchmarks: [
            bench({ name: "Terminal-Bench 4.0", score: 12 }),
            bench({ name: "Terminal-Bench 4.0", score: 99 }),
            bench({ name: "Terminal-Bench 4.1", score: 100 }),
          ],
        }),
      ],
      "terminal40",
    );
    expect(cell?.score).toBe(12);
  });

  it("uses a null pageLabel when that is the only row", () => {
    const cell = selectCoding(
      [
        effort({
          pageLabel: null,
          benchmarks: [bench({ name: "SWE-bench Verified", score: 88.6 })],
        }),
      ],
      "sweVerified",
    );
    expect(cell).toMatchObject({ score: 88.6, pageLabel: null });
  });

  it("keeps the full variant even when hard sits on a higher effort", () => {
    const cell = selectCoding(
      [
        effort({
          pageLabel: "max",
          benchmarks: [bench({ name: "SWE-Bench Pro V2", score: 99, variant: "HARD" })],
        }),
        effort({
          pageLabel: "high",
          benchmarks: [bench({ name: "SWE-bench Pro", score: 40, variant: "full" })],
        }),
      ],
      "swePro",
    );
    expect(cell).toMatchObject({ score: 40, pageLabel: "high", variant: "full" });
  });

  it("uses a null variant only when no full row exists and ignores hard", () => {
    const cell = selectCoding(
      [
        effort({
          pageLabel: "max",
          benchmarks: [bench({ name: "SWE-Bench Pro V2", score: 99, variant: "hard" })],
        }),
        effort({
          pageLabel: "low",
          benchmarks: [bench({ name: "SWE-Bench Pro", score: 15, variant: null })],
        }),
      ],
      "swePro",
    );
    expect(cell).toMatchObject({ score: 15, pageLabel: "low", variant: null });
  });

  it("matches DeepSWE pass@1 and leaves pass@4 and a bare pass@1 out of the cell", () => {
    const cell = selectCoding(
      [
        effort({
          pageLabel: "max",
          benchmarks: [
            bench({ name: "pass@1", score: 0.9, unit: "rate" }),
            bench({ name: "DeepSWE pass@4", score: 0.8, unit: "ratio" }),
            bench({ name: "DeepSWE pass@1", score: 0.2, unit: "ratio" }),
          ],
        }),
      ],
      "deepSwe",
    );
    expect(cell).toMatchObject({ score: 0.2, unit: "ratio", name: "DeepSWE pass@1" });
  });

  it("does not treat TerminalBench 2.1 as Terminal-Bench 2.1", () => {
    expect(
      selectCoding(
        [effort({ pageLabel: "max", benchmarks: [bench({ name: "TerminalBench 2.1", score: 80 })] })],
        "terminal21",
      ),
    ).toBeNull();
  });
});

describe("selectReference", () => {
  it("does not copy intelligence from a lower effort", () => {
    const reference = selectReference([
      effort({ pageLabel: "low", intelligence: 50, inputUsdPerMillion: 1 }),
      effort({ pageLabel: "max", contextTokens: 1000, intelligence: null }),
    ]);
    expect(reference?.pageLabel).toBe("max");
    expect(reference?.intelligence).toBeNull();
    expect(reference?.contextTokens).toBe(1000);
    expect(reference?.inputUsdPerMillion).toBeNull();
  });

  it("skips an effort that publishes none of the sheet fields", () => {
    const reference = selectReference([
      effort({ pageLabel: "max" }),
      effort({ pageLabel: "high", intelligence: 3 }),
    ]);
    expect(reference?.pageLabel).toBe("high");
    expect(reference?.intelligence).toBe(3);
  });

  it("keeps the earlier row when two pageLabels tie", () => {
    const reference = selectReference([
      effort({ pageLabel: null, inputUsdPerMillion: 0 }),
      effort({ pageLabel: null, intelligence: 27, inputUsdPerMillion: 9 }),
    ]);
    expect(reference?.inputUsdPerMillion).toBe(0);
    expect(reference?.intelligence).toBeNull();
  });
});

describe("official files", () => {
  it("loads one file per catalog id", () => {
    expect(officialCatalogIds()).toHaveLength(catalog.length);
    for (const model of catalog) {
      expect(hasOfficial(model.id)).toBe(true);
    }
  });

  it("shows Claude Fable 5.1 intelligence from Max, not the higher Xhigh number", () => {
    const sheet = referenceSheet("anthropic/claude-fable-5.1");
    expect(sheet?.pageLabel).toBe("Claude Fable 5.1 (Max, Default Fallback)");
    expect(sheet?.intelligence).toBe(49);
  });

  it("reads Claude Opus 4.8 from the Max row and leaves a null intelligence unpublished", () => {
    expect(codingPublished("anthropic/claude-opus-4.8", "terminal21")).toMatchObject({
      score: 84.6,
      pageLabel: "Claude Opus 4.8 (Max)",
      unit: "percent",
    });
    expect(codingPublished("anthropic/claude-opus-4.8", "terminal40")?.score).toBe(21.7);
    expect(codingPublished("anthropic/claude-opus-4.8", "deepSwe")).toMatchObject({
      score: 0.5897435897435898,
      unit: "ratio",
    });
    expect(referenceSheet("anthropic/claude-opus-4.8")?.intelligence).toBeNull();
  });

  it("reads GPT-5.6 Sol rates from Max and does not put Terminal-Bench 4.1 in the 4.0 cell", () => {
    const sheet = referenceSheet("openai/gpt-5.6-sol");
    expect(sheet).toMatchObject({
      pageLabel: "Max",
      intelligence: null,
      inputUsdPerMillion: 5,
      outputUsdPerMillion: 30,
      ttftSeconds: 45.8221402318435,
      contextTokens: 1000000,
    });
    expect(codingPublished("openai/gpt-5.6-sol", "terminal40")).toMatchObject({
      score: 37.88,
      pageLabel: null,
    });
    expect(codingPublished("openai/gpt-5.6-sol", "swePro")).toMatchObject({
      score: 95.5,
      pageLabel: "Xhigh",
      variant: "full",
    });
    expect(codingPublished("openai/gpt-5.6-sol", "deepSwe")).toBeNull();
    expect(codingPublished("openai/gpt-5.6-sol", "terminal21")?.score).toBe(85.77);
  });

  it("keeps the first Terminal-Bench 4.0 of Kimi K3 and the Full SWE-bench Pro score", () => {
    expect(codingPublished("moonshotai/kimi-k3", "terminal40")?.score).toBe(12.6262626262626);
    expect(codingPublished("moonshotai/kimi-k3", "swePro")).toMatchObject({
      score: 97.7,
      variant: "Full",
    });
    expect(codingPublished("moonshotai/kimi-k3", "deepSwe")).toMatchObject({
      score: 0.6851441241685144,
      unit: "pass@1",
    });
    expect(referenceSheet("moonshotai/kimi-k3")?.intelligence).toBeNull();
    expect(officialModel("moonshotai/kimi-k3")?.efforts.some((item) => item.intelligence === 17.4191985300887)).toBe(
      true,
    );
  });

  it("uses the first Composer price and does not copy MiMo intelligence onto the reference row", () => {
    expect(referenceSheet("cursor/composer-2.5")).toMatchObject({
      pageLabel: "Composer 2.5",
      inputUsdPerMillion: 0.5,
      outputUsdPerMillion: 2.5,
    });
    expect(referenceSheet("opencode/mimo-v2.6-flash-free")).toMatchObject({
      intelligence: null,
      inputUsdPerMillion: 0,
    });
    expect(officialModel("opencode/mimo-v2.6-flash-free")?.efforts.some((item) => item.intelligence === 27)).toBe(
      true,
    );
    expect(referenceSheet("opencode/tidepool-alpha-free")).toBeNull();
  });
});

describe("formatPublished", () => {
  it("prints a rate as published and prints TTFT in seconds", () => {
    const rate = 0.5897435897435898;
    expect(formatPublished(rate, "score", "ratio")).toBe(formatNumber(rate));
    expect(formatPublished(rate, "score", "ratio")).not.toContain("%");
    expect(formatPublished(rate, "score", "rate")).toBe(formatNumber(rate));
    expect(formatPublished(41.57, "seconds")).toBe(`${formatNumber(41.57)} s`);
    expect(formatPublished(41.57, "seconds")).not.toContain("ms");
  });
});
