import { referenceProvider } from "./metrics";
import type { Model } from "./schema";
import { SUBAGENTS, type SubagentId, type TaskProfile } from "./tasks";

export type Assignment = Record<SubagentId, string>;

export function pricePerTask(model: Model, inputTokens: number, outputTokens: number): number | null {
  const provider = referenceProvider(model);
  if (provider.inputUsdPerMillion === null || provider.outputUsdPerMillion === null) {
    return null;
  }
  return (
    (inputTokens * provider.inputUsdPerMillion.value + outputTokens * provider.outputUsdPerMillion.value) /
    1_000_000
  );
}

export function flowCost(models: readonly Model[], assignment: Assignment, task: TaskProfile): number | null {
  let total = 0;
  for (const role of SUBAGENTS) {
    const model = models.find((item) => item.id === assignment[role.id]);
    if (model === undefined) {
      return null;
    }
    const tokens = {
      inputTokens: task.inputTokens * role.inputShare,
      outputTokens: task.outputTokens * role.outputShare,
    };
    const cost = pricePerTask(model, tokens.inputTokens, tokens.outputTokens);
    if (cost === null) {
      return null;
    }
    total += cost;
  }
  return total;
}

export function pricedModels(models: readonly Model[], platforms: readonly Model["surfaces"][number][]): Model[] {
  return models.filter((model) => {
    const onPlatform = platforms.length === 0 || model.surfaces.some((surface) => platforms.includes(surface));
    return onPlatform && pricePerTask(model, 1000, 1000) !== null;
  });
}

export function optimizeAssignment(candidates: readonly Model[]): Assignment | null {
  if (candidates.length === 0) {
    return null;
  }
  const byCost = [...candidates].sort((left, right) => {
    const leftCost = pricePerTask(left, 1000, 1000) ?? Number.POSITIVE_INFINITY;
    const rightCost = pricePerTask(right, 1000, 1000) ?? Number.POSITIVE_INFINITY;
    return leftCost - rightCost;
  });
  const cheapest = byCost[0];
  const withIntelligence = candidates.filter((model) => model.intelligence !== null);
  const planner = [...withIntelligence].sort(
    (left, right) => (right.intelligence?.value ?? 0) - (left.intelligence?.value ?? 0),
  )[0] ?? byCost[byCost.length - 1];
  if (cheapest === undefined || planner === undefined) {
    return null;
  }
  return {
    planner: planner.id,
    research: cheapest.id,
    code: cheapest.id,
    debug: cheapest.id,
  };
}

export function expensiveBaseline(candidates: readonly Model[]): Model | null {
  const ranked = [...candidates].sort((left, right) => {
    const leftCost = pricePerTask(left, 1000, 1000) ?? 0;
    const rightCost = pricePerTask(right, 1000, 1000) ?? 0;
    return rightCost - leftCost;
  });
  return ranked[0] ?? null;
}

export function percentCheaper(base: number, other: number): number | null {
  if (base === 0) {
    return null;
  }
  return ((base - other) / base) * 100;
}
