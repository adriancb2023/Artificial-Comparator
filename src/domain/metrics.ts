import type { Benchmark, Focus, Measurement, Model, Provider } from "./schema";

export const STANDARD_TASK = {
  id: "feature-media",
  inputTokens: 15000,
  outputTokens: 2500,
} as const;

export const FOCUS_WEIGHTS = {
  agent: 0.4,
  editing: 0.25,
  generation: 0.25,
  debugging: 0.1,
} as const satisfies Record<Focus, number>;

const FOCUS_ORDER = [
  "agent",
  "editing",
  "generation",
  "debugging",
] as const satisfies readonly Focus[];

export type CodingIndex = {
  value: number;
  coverage: Focus[];
  weightSumUsed: number;
};

export function codingIndex(benchmarks: readonly Benchmark[]): CodingIndex | null {
  const sums = new Map<Focus, { total: number; count: number }>();
  for (const benchmark of benchmarks) {
    const current = sums.get(benchmark.focus) ?? { total: 0, count: 0 };
    current.total += benchmark.score.value;
    current.count += 1;
    sums.set(benchmark.focus, current);
  }
  if (sums.size === 0) {
    return null;
  }

  let weighted = 0;
  let weightSum = 0;
  const coverage: Focus[] = [];
  for (const focus of FOCUS_ORDER) {
    const bucket = sums.get(focus);
    if (bucket === undefined) {
      continue;
    }
    const mean = bucket.total / bucket.count;
    const weight = FOCUS_WEIGHTS[focus];
    weighted += mean * weight;
    weightSum += weight;
    coverage.push(focus);
  }
  return {
    value: weighted / weightSum,
    coverage,
    weightSumUsed: weightSum,
  };
}

export function focusMean(
  benchmarks: readonly Benchmark[],
  focus: Focus,
): number | null {
  const scores = benchmarks.filter((benchmark) => benchmark.focus === focus);
  if (scores.length === 0) {
    return null;
  }
  const total = scores.reduce((sum, benchmark) => sum + benchmark.score.value, 0);
  return total / scores.length;
}

function laterDate(left: string, right: string): string {
  return left > right ? left : right;
}

export function taskCostUsd(input: {
  inputUsdPerMillion: Measurement;
  outputUsdPerMillion: Measurement;
  inputTokens?: number;
  outputTokens?: number;
}): Measurement {
  const inputTokens = input.inputTokens ?? STANDARD_TASK.inputTokens;
  const outputTokens = input.outputTokens ?? STANDARD_TASK.outputTokens;
  const cost =
    (inputTokens * input.inputUsdPerMillion.value + outputTokens * input.outputUsdPerMillion.value) /
    1_000_000;
  return {
    value: cost,
    unit: "usd",
    evidence: "derived",
    source: `derived:${STANDARD_TASK.id}`,
    asOf: laterDate(input.inputUsdPerMillion.asOf, input.outputUsdPerMillion.asOf),
    method: `${inputTokens} tokens de entrada y ${outputTokens} de salida. No incluye tokens de razonamiento.`,
  };
}

export function taskDurationSec(input: {
  ttft: Measurement;
  outputTokensPerSec: Measurement;
  outputTokens?: number;
}): Measurement | null {
  if (input.outputTokensPerSec.value === 0) {
    return null;
  }
  const outputTokens = input.outputTokens ?? STANDARD_TASK.outputTokens;
  return {
    value: input.ttft.value / 1000 + outputTokens / input.outputTokensPerSec.value,
    unit: "sec",
    evidence: "derived",
    source: `derived:${STANDARD_TASK.id}`,
    asOf: laterDate(input.ttft.asOf, input.outputTokensPerSec.asOf),
    method: `TTFT más ${outputTokens} tokens de salida partido por la velocidad de salida.`,
  };
}

export function balanceScore(input: {
  codingIndex: number;
  costUsd: number;
  ttftSec: number;
}): number | null {
  if (input.costUsd === 0) {
    return null;
  }
  return input.codingIndex / (input.costUsd * (1 + input.ttftSec));
}

export function referenceProvider(model: Model): Provider {
  const provider = model.providers.find((item) => item.id === model.referenceProviderId);
  if (provider === undefined) {
    throw new Error(`El modelo ${model.id} no tiene el proveedor ${model.referenceProviderId}`);
  }
  return provider;
}

export type Headline = {
  provider: Provider;
  cost: Measurement | null;
  duration: Measurement | null;
  balance: number | null;
  coding: CodingIndex | null;
};

export function headline(
  model: Model,
  task: { inputTokens: number; outputTokens: number } = STANDARD_TASK,
): Headline {
  const provider = referenceProvider(model);
  const coding = codingIndex(model.benchmarks);
  const cost =
    provider.inputUsdPerMillion !== null && provider.outputUsdPerMillion !== null
      ? taskCostUsd({
          inputUsdPerMillion: provider.inputUsdPerMillion,
          outputUsdPerMillion: provider.outputUsdPerMillion,
          inputTokens: task.inputTokens,
          outputTokens: task.outputTokens,
        })
      : null;
  const duration =
    provider.ttftMs !== null && provider.outputTokensPerSec !== null
      ? taskDurationSec({
          ttft: provider.ttftMs,
          outputTokensPerSec: provider.outputTokensPerSec,
          outputTokens: task.outputTokens,
        })
      : null;
  const balance =
    coding !== null && cost !== null && provider.ttftMs !== null
      ? balanceScore({
          codingIndex: coding.value,
          costUsd: cost.value,
          ttftSec: provider.ttftMs.value / 1000,
        })
      : null;
  return { provider, cost, duration, balance, coding };
}
