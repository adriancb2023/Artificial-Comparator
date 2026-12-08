import { describe, expect, it } from "vitest";
import { catalog } from "./catalog";
import { catalogRows } from "./query";
import {
  codingInEffort,
  effortRank,
  effortRowId,
  hasOfficial,
  namedEfforts,
  namedEffortsOf,
  officialCatalogIds,
  officialModel,
  type OfficialBenchmark,
  type OfficialEffort,
} from "./official";
import { formatNumber, formatPublished } from "../ui/format";

function bench(input: {
  name: string;
  score: number;
  unit?: string | null;
  variant?: string | null;
  pageLabel?: string | null;
}): OfficialBenchmark {
  return {
    name: input.name,
    score: input.score,
    unit: input.unit === undefined ? "percent" : input.unit,
    pageLabel: input.pageLabel === undefined ? null : input.pageLabel,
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

function byLabel(catalogId: string, pageLabel: string): OfficialEffort {
  const found = namedEffortsOf(catalogId).find((item) => item.pageLabel === pageLabel);
  if (found === undefined) {
    throw new Error(`No hay esfuerzo ${pageLabel} en ${catalogId}`);
  }
  return found;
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

describe("named efforts", () => {
  it("builds one row per non-empty pageLabel and drops a null pageLabel", () => {
    const rows = namedEfforts([
      effort({ pageLabel: "xhigh", intelligence: 9 }),
      effort({ pageLabel: "high" }),
      effort({ pageLabel: null, intelligence: 99, benchmarks: [bench({ name: "LiveCodeBench", score: 99 })] }),
      effort({ pageLabel: "  ", intelligence: 3 }),
    ]);
    expect(rows.map((item) => item.pageLabel)).toEqual(["xhigh", "high"]);
    expect(rows[1]?.intelligence).toBeNull();
    expect(codingInEffort(rows[1]!, "liveCode")).toBeNull();
    expect(codingInEffort(rows[0]!, "liveCode")).toBeNull();
  });

  it("does not copy a published figure onto another pageLabel", () => {
    const rows = namedEfforts([
      effort({
        pageLabel: "high",
        intelligence: null,
        benchmarks: [],
      }),
      effort({
        pageLabel: "xhigh",
        intelligence: 50,
        inputUsdPerMillion: 1,
        benchmarks: [bench({ name: "LiveCodeBench", score: 10, pageLabel: "xhigh" })],
      }),
    ]);
    const high = rows.find((item) => item.pageLabel === "high");
    const xhigh = rows.find((item) => item.pageLabel === "xhigh");
    expect(high?.intelligence).toBeNull();
    expect(high?.inputUsdPerMillion).toBeNull();
    expect(codingInEffort(high!, "liveCode")).toBeNull();
    expect(xhigh?.intelligence).toBe(50);
    expect(codingInEffort(xhigh!, "liveCode")?.score).toBe(10);
    expect(effortRowId("anthropic/claude-haiku-4.5", "xhigh")).not.toBe(
      effortRowId("anthropic/claude-haiku-4.5", "high"),
    );
  });

  it("merges repeated pageLabels without mixing a different label", () => {
    const rows = namedEfforts([
      effort({
        pageLabel: "Thinking",
        benchmarks: [bench({ name: "SWE-bench Verified", score: 66.6, pageLabel: "Thinking" })],
      }),
      effort({
        pageLabel: "Thinking",
        intelligence: 4,
        benchmarks: [bench({ name: "LiveCodeBench", score: 41.17, pageLabel: "Thinking" })],
      }),
      effort({
        pageLabel: "xhigh",
        benchmarks: [bench({ name: "SWE-bench Verified", score: 1, pageLabel: "xhigh" })],
      }),
    ]);
    expect(rows).toHaveLength(2);
    expect(codingInEffort(rows[0]!, "sweVerified")?.score).toBe(66.6);
    expect(codingInEffort(rows[0]!, "liveCode")?.score).toBe(41.17);
    expect(rows[0]?.intelligence).toBe(4);
    expect(codingInEffort(rows[1]!, "sweVerified")?.score).toBe(1);
    expect(codingInEffort(rows[1]!, "liveCode")).toBeNull();
  });

  it("keeps the first published number when the same pageLabel disagrees", () => {
    const rows = namedEfforts([
      effort({ pageLabel: "Thinking", inputUsdPerMillion: 1 }),
      effort({ pageLabel: "Thinking", inputUsdPerMillion: 9, intelligence: 4 }),
    ]);
    expect(rows[0]?.inputUsdPerMillion).toBe(1);
    expect(rows[0]?.intelligence).toBe(4);
  });

  it("drops benchmarks whose pageLabel is null even inside a named effort", () => {
    const rows = namedEfforts([
      effort({
        pageLabel: "Composer 2.5",
        inputUsdPerMillion: 0.5,
        benchmarks: [bench({ name: "SWE-bench Verified", score: 79.6, pageLabel: null })],
      }),
    ]);
    expect(rows[0]?.benchmarks).toEqual([]);
    expect(rows[0]?.inputUsdPerMillion).toBe(0.5);
    expect(codingInEffort(rows[0]!, "sweVerified")).toBeNull();
  });
});

describe("codingInEffort", () => {
  it("uses the first published score inside that effort and ignores Terminal-Bench 4.1", () => {
    const cell = codingInEffort(
      effort({
        pageLabel: "max",
        benchmarks: [
          bench({ name: "Terminal-Bench 4.0", score: 12, pageLabel: "max" }),
          bench({ name: "Terminal-Bench 4.0", score: 99, pageLabel: "max" }),
          bench({ name: "Terminal-Bench 4.1", score: 100, pageLabel: "max" }),
        ],
      }),
      "terminal40",
    );
    expect(cell?.score).toBe(12);
    expect(cell?.name).toBe("Terminal-Bench 4.0");
  });

  it("keeps the full variant in that effort and leaves hard out of the cell", () => {
    const both = effort({
      pageLabel: "high",
      benchmarks: [
        bench({ name: "SWE-Bench Pro V2", score: 99, variant: "HARD", pageLabel: "high" }),
        bench({ name: "SWE-bench Pro", score: 40, variant: "full", pageLabel: "high" }),
      ],
    });
    expect(codingInEffort(both, "swePro")).toMatchObject({ score: 40, variant: "full" });
    const hardOnly = effort({
      pageLabel: "xhigh",
      benchmarks: [bench({ name: "SWE-Bench Pro V2", score: 25.5, variant: "hard", pageLabel: "xhigh" })],
    });
    expect(codingInEffort(hardOnly, "swePro")).toBeNull();
    expect(hardOnly.benchmarks[0]?.score).toBe(25.5);
  });

  it("uses a null variant only inside the effort that publishes it", () => {
    const cell = codingInEffort(
      effort({
        pageLabel: "low",
        benchmarks: [bench({ name: "SWE-Bench Pro", score: 15, variant: null, pageLabel: "low" })],
      }),
      "swePro",
    );
    expect(cell).toMatchObject({ score: 15, variant: null });
    expect(
      codingInEffort(
        effort({
          pageLabel: "max",
          benchmarks: [bench({ name: "SWE-Bench Pro V2", score: 99, variant: "hard", pageLabel: "max" })],
        }),
        "swePro",
      ),
    ).toBeNull();
  });

  it("matches DeepSWE pass@1 and leaves pass@4 and a bare pass@1 out of the cell", () => {
    const cell = codingInEffort(
      effort({
        pageLabel: "max",
        benchmarks: [
          bench({ name: "pass@1", score: 0.9, unit: "rate", pageLabel: "max" }),
          bench({ name: "DeepSWE pass@4", score: 0.8, unit: "ratio", pageLabel: "max" }),
          bench({ name: "DeepSWE pass@1", score: 0.2, unit: "ratio", pageLabel: "max" }),
        ],
      }),
      "deepSwe",
    );
    expect(cell).toMatchObject({ score: 0.2, unit: "ratio", name: "DeepSWE pass@1" });
  });

  it("does not treat TerminalBench 2.1 as Terminal-Bench 2.1", () => {
    expect(
      codingInEffort(
        effort({
          pageLabel: "max",
          benchmarks: [bench({ name: "TerminalBench 2.1", score: 80, pageLabel: "max" })],
        }),
        "terminal21",
      ),
    ).toBeNull();
  });
});

describe("official files", () => {
  it("loads one file per catalog id and one row id per named effort", () => {
    expect(officialCatalogIds()).toHaveLength(catalog.length);
    const ids = new Set<string>();
    for (const model of catalog) {
      expect(hasOfficial(model.id)).toBe(true);
      for (const effort of namedEffortsOf(model.id)) {
        const id = effortRowId(model.id, effort.pageLabel);
        expect(ids.has(id)).toBe(false);
        ids.add(id);
      }
    }
    const rows = catalogRows(catalog);
    expect(rows.map((row) => row.id)).toEqual([...ids]);
  });

  it("lists each Claude Haiku effort and does not copy a score across them", () => {
    expect(namedEffortsOf("anthropic/claude-haiku-4.5").map((item) => item.pageLabel)).toEqual([
      "Claude 4.5 Haiku (Reasoning)",
      "Claude 4.5 Haiku (Non-reasoning)",
      "Thinking",
      "xhigh",
    ]);
    const reasoning = byLabel("anthropic/claude-haiku-4.5", "Claude 4.5 Haiku (Reasoning)");
    const quiet = byLabel("anthropic/claude-haiku-4.5", "Claude 4.5 Haiku (Non-reasoning)");
    const thinking = byLabel("anthropic/claude-haiku-4.5", "Thinking");
    const xhigh = byLabel("anthropic/claude-haiku-4.5", "xhigh");
    expect(reasoning.intelligence).toBe(7);
    expect(quiet.intelligence).toBeNull();
    expect(codingInEffort(reasoning, "liveCode")?.score).toBe(61.5);
    expect(codingInEffort(thinking, "liveCode")?.score).toBe(41.17);
    expect(codingInEffort(quiet, "liveCode")).toBeNull();
    expect(codingInEffort(thinking, "sweVerified")?.score).toBe(66.6);
    expect(codingInEffort(thinking, "terminal21")?.score).toBe(43.82);
    expect(codingInEffort(xhigh, "swePro")).toBeNull();
    expect(xhigh.benchmarks.some((item) => item.variant === "hard" && item.score === 25.5)).toBe(true);

    expect(namedEffortsOf("anthropic/claude-haiku-5.5").map((item) => item.pageLabel)).toEqual([
      "Claude Haiku 5.5 (Max)",
      "Claude Haiku 5.5 (Xhigh)",
      "Claude Haiku 5.5 (High)",
      "Claude Haiku 5.5 (Medium)",
      "Claude Haiku 5.5 (Low)",
    ]);
    const max = byLabel("anthropic/claude-haiku-5.5", "Claude Haiku 5.5 (Max)");
    const haikuXhigh = byLabel("anthropic/claude-haiku-5.5", "Claude Haiku 5.5 (Xhigh)");
    const high = byLabel("anthropic/claude-haiku-5.5", "Claude Haiku 5.5 (High)");
    expect(max.intelligence).toBe(37);
    expect(haikuXhigh.intelligence).toBe(35);
    expect(codingInEffort(max, "terminal40")).toMatchObject({ score: 32.8, name: "Terminal-Bench 4.0" });
    expect(codingInEffort(haikuXhigh, "terminal40")).toBeNull();
    expect(codingInEffort(high, "swePro")).toMatchObject({ score: 87.23, variant: "full" });
    expect(codingInEffort(haikuXhigh, "swePro")).toBeNull();
    expect(max.benchmarks.some((item) => item.name.toLowerCase() === "terminal-bench 4.1")).toBe(true);
    expect(namedEffortsOf("anthropic/claude-haiku-5.5").some((item) => item.pageLabel === null)).toBe(false);
  });

  it("keeps Claude Fable 5.1 Max and Xhigh as separate published efforts", () => {
    const xhigh = byLabel("anthropic/claude-fable-5.1", "Claude Fable 5.1 (Xhigh, Default Fallback)");
    const max = byLabel("anthropic/claude-fable-5.1", "Claude Fable 5.1 (Max, Default Fallback)");
    expect(xhigh.intelligence).toBe(50);
    expect(max.intelligence).toBe(49);
    expect(codingInEffort(max, "terminal21")?.score).toBe(91.4);
    expect(codingInEffort(xhigh, "terminal21")).toBeNull();
    expect(codingInEffort(byLabel("anthropic/claude-fable-5.1", "Claude Fable 5.1 (High, Default Fallback)"), "swePro")).toMatchObject({
      score: 99.1,
      variant: "full",
    });
  });

  it("reads each Claude Opus 4.8 effort on its own and leaves null intelligence unpublished", () => {
    const max = byLabel("anthropic/claude-opus-4.8", "Claude Opus 4.8 (Max)");
    const xhigh = byLabel("anthropic/claude-opus-4.8", "xhigh");
    expect(codingInEffort(max, "terminal21")).toMatchObject({
      score: 84.6,
      unit: "percent",
    });
    expect(codingInEffort(max, "terminal40")?.score).toBe(21.7);
    expect(codingInEffort(max, "deepSwe")).toMatchObject({
      score: 0.5897435897435898,
      unit: "ratio",
    });
    expect(codingInEffort(xhigh, "deepSwe")?.score).toBe(0.5436241610738255);
    expect(max.intelligence).toBeNull();
    expect(xhigh.intelligence).toBeNull();
  });

  it("does not assign GPT-5.6 Sol null pageLabels to Max or Xhigh", () => {
    const max = byLabel("openai/gpt-5.6-sol", "Max");
    const xhigh = byLabel("openai/gpt-5.6-sol", "Xhigh");
    expect(max).toMatchObject({
      intelligence: null,
      inputUsdPerMillion: 5,
      outputUsdPerMillion: 30,
      ttftSeconds: 45.8221402318435,
      contextTokens: 1000000,
    });
    expect(codingInEffort(max, "terminal40")).toBeNull();
    expect(codingInEffort(max, "terminal21")).toBeNull();
    expect(codingInEffort(max, "sweVerified")).toBeNull();
    expect(codingInEffort(xhigh, "swePro")).toMatchObject({
      score: 95.5,
      variant: "full",
    });
    expect(codingInEffort(max, "swePro")).toBeNull();
    expect(codingInEffort(xhigh, "deepSwe")).toBeNull();
    expect(max.benchmarks.some((item) => item.name.toLowerCase() === "terminal-bench 4.1")).toBe(true);
  });

  it("keeps Kimi K3 max and low apart, with the first Terminal-Bench 4.0", () => {
    const max = byLabel("moonshotai/kimi-k3", "max");
    const low = byLabel("moonshotai/kimi-k3", "low");
    expect(codingInEffort(max, "terminal40")?.score).toBe(12.6262626262626);
    expect(codingInEffort(max, "swePro")).toMatchObject({
      score: 97.7,
      variant: "Full",
    });
    expect(codingInEffort(max, "deepSwe")).toMatchObject({
      score: 0.6851441241685144,
      unit: "pass@1",
    });
    expect(max.intelligence).toBeNull();
    expect(low.intelligence).toBe(17.4191985300887);
    expect(officialModel("moonshotai/kimi-k3")?.efforts.some((item) => item.intelligence === 17.4191985300887)).toBe(
      true,
    );
  });

  it("uses each Composer price and does not copy a null pageLabel onto MiMo", () => {
    const composer = byLabel("cursor/composer-2.5", "Composer 2.5");
    const fast = byLabel("cursor/composer-2.5", "Composer 2.5 (Fast)");
    expect(composer.inputUsdPerMillion).toBe(0.5);
    expect(composer.outputUsdPerMillion).toBe(2.5);
    expect(fast.inputUsdPerMillion).toBe(3);
    expect(fast.outputUsdPerMillion).toBe(15);
    expect(codingInEffort(composer, "sweVerified")).toMatchObject({ score: 79.6, name: "SWE-bench Verified" });
    expect(codingInEffort(composer, "terminal21")).toMatchObject({ score: 58.43, name: "Terminal-Bench 2.1" });
    expect(codingInEffort(fast, "sweVerified")).toBeNull();
    expect(codingInEffort(fast, "terminal21")).toBeNull();
    expect(namedEffortsOf("opencode/mimo-v2.6-flash-free").map((item) => item.pageLabel)).toEqual(["none"]);
    expect(namedEffortsOf("opencode/mimo-v2.6-flash-free")[0]).toMatchObject({
      intelligence: null,
      inputUsdPerMillion: null,
    });
    expect(officialModel("opencode/mimo-v2.6-flash-free")?.efforts.some((item) => item.intelligence === 27)).toBe(true);
    expect(namedEffortsOf("opencode/tidepool-alpha-free")).toEqual([]);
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
