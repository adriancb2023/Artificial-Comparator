import { categoryScore } from "./coding-categories";
import { focusMean, headline, referenceProvider } from "./metrics";
import { hasOfficial, referenceSheet } from "./official";
import type { Focus, ModalityIn, Model, Surface } from "./schema";

export type FocusFilter = "all" | Focus;

export type Filters = {
  focus: FocusFilter;
  license: "any" | "proprietary" | "open-weights";
  surface: "any" | Surface;
  modality: "any" | ModalityIn;
  minContextTokens: number;
  maxTtftSeconds: number | null;
};

export type SortKey =
  | "name"
  | "coding"
  | "intelligence"
  | "cost"
  | "duration"
  | "ttft"
  | "balance"
  | "context"
  | "inputPrice"
  | "outputPrice"
  | "license"
  | "creator"
  | "sweVerified"
  | "liveCode"
  | "terminal21"
  | "swePro"
  | "deepSwe"
  | "terminal40";

export type SortDirection = "asc" | "desc";

export const INITIAL_FILTERS: Filters = {
  focus: "all",
  license: "any",
  surface: "any",
  modality: "any",
  minContextTokens: 0,
  maxTtftSeconds: null,
};

export type Toggle =
  | { ok: true; ids: string[] }
  | { ok: false; reason: "limit" };

export function toggleSelection(ids: readonly string[], id: string): Toggle {
  if (ids.includes(id)) {
    return { ok: true, ids: ids.filter((item) => item !== id) };
  }
  return { ok: true, ids: [...ids, id] };
}

export function defaultSortDirection(sort: SortKey): SortDirection {
  switch (sort) {
    case "name":
    case "cost":
    case "duration":
    case "ttft":
    case "inputPrice":
    case "outputPrice":
    case "license":
    case "creator":
      return "asc";
    case "coding":
    case "intelligence":
    case "context":
    case "balance":
    case "sweVerified":
    case "liveCode":
    case "terminal21":
    case "swePro":
    case "deepSwe":
    case "terminal40":
      return "desc";
    default: {
      const exhaustive: never = sort;
      return exhaustive;
    }
  }
}

function isTextSort(sort: SortKey): sort is "name" | "license" | "creator" {
  return sort === "name" || sort === "license" || sort === "creator";
}

function compareNullable(
  left: number | null,
  right: number | null,
  direction: "asc" | "desc",
): number {
  if (left === null && right === null) {
    return 0;
  }
  if (left === null) {
    return 1;
  }
  if (right === null) {
    return -1;
  }
  const diff = left - right;
  return direction === "asc" ? diff : -diff;
}

function sortText(model: Model, sort: "name" | "license" | "creator"): string {
  switch (sort) {
    case "name":
      return model.name;
    case "license":
      return model.license.kind === "open-weights" ? model.license.name : "Propietaria";
    case "creator":
      return model.creator;
    default: {
      const exhaustive: never = sort;
      return exhaustive;
    }
  }
}

function sortValue(model: Model, filters: Filters, sort: SortKey): number | null {
  const metrics = headline(model);
  switch (sort) {
    case "coding":
      if (filters.focus === "all") {
        return metrics.coding?.value ?? null;
      }
      return focusMean(model.benchmarks, filters.focus);
    case "intelligence":
      if (hasOfficial(model.id)) {
        return referenceSheet(model.id)?.intelligence ?? null;
      }
      return model.intelligence?.value ?? null;
    case "cost":
      return metrics.cost?.value ?? null;
    case "duration":
      return metrics.duration?.value ?? null;
    case "ttft":
      return publishedTtftSeconds(model);
    case "inputPrice":
      return publishedInputUsd(model);
    case "outputPrice":
      return publishedOutputUsd(model);
    case "context":
      return publishedContextTokens(model);
    case "balance":
      return metrics.balance;
    case "sweVerified":
    case "liveCode":
    case "terminal21":
    case "swePro":
    case "deepSwe":
    case "terminal40":
      return categoryScore(model, sort);
    case "name":
    case "license":
    case "creator":
      return null;
    default: {
      const exhaustive: never = sort;
      return exhaustive;
    }
  }
}

function publishedContextTokens(model: Model): number | null {
  if (hasOfficial(model.id)) {
    return referenceSheet(model.id)?.contextTokens ?? null;
  }
  return model.contextTokens?.value ?? null;
}

function publishedTtftSeconds(model: Model): number | null {
  if (hasOfficial(model.id)) {
    return referenceSheet(model.id)?.ttftSeconds ?? null;
  }
  const ttft = referenceProvider(model).ttftMs;
  return ttft === null ? null : ttft.value / 1000;
}

function publishedInputUsd(model: Model): number | null {
  if (hasOfficial(model.id)) {
    return referenceSheet(model.id)?.inputUsdPerMillion ?? null;
  }
  return referenceProvider(model).inputUsdPerMillion?.value ?? null;
}

function publishedOutputUsd(model: Model): number | null {
  if (hasOfficial(model.id)) {
    return referenceSheet(model.id)?.outputUsdPerMillion ?? null;
  }
  return referenceProvider(model).outputUsdPerMillion?.value ?? null;
}

function matches(model: Model, filters: Filters): boolean {
  if (filters.focus !== "all" && focusMean(model.benchmarks, filters.focus) === null) {
    return false;
  }
  if (filters.license !== "any" && model.license.kind !== filters.license) {
    return false;
  }
  if (filters.surface !== "any" && !model.surfaces.includes(filters.surface)) {
    return false;
  }
  if (filters.modality !== "any" && !model.inputModalities.includes(filters.modality)) {
    return false;
  }
  if (filters.minContextTokens > 0) {
    const context = publishedContextTokens(model);
    if (context === null || context < filters.minContextTokens) {
      return false;
    }
  }
  if (filters.maxTtftSeconds !== null) {
    const ttft = publishedTtftSeconds(model);
    if (ttft === null || ttft > filters.maxTtftSeconds) {
      return false;
    }
  }
  return true;
}

export function applyQuery(
  models: readonly Model[],
  filters: Filters,
  sort: SortKey,
  direction: SortDirection = defaultSortDirection(sort),
): Model[] {
  return models
    .filter((model) => matches(model, filters))
    .map((model, index) => ({ model, index }))
    .sort((left, right) => {
      const compared = isTextSort(sort)
        ? (() => {
            const diff = sortText(left.model, sort).localeCompare(sortText(right.model, sort), "es", {
              sensitivity: "base",
            });
            return direction === "asc" ? diff : -diff;
          })()
        : compareNullable(
            sortValue(left.model, filters, sort),
            sortValue(right.model, filters, sort),
            direction,
          );
      return compared === 0 ? left.index - right.index : compared;
    })
    .map((item) => item.model);
}
