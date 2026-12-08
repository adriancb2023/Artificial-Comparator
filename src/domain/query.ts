import { categoryScore } from "./coding-categories";
import { focusMean, headline, referenceProvider } from "./metrics";
import { effortRowId, hasOfficial, namedEffortsOf, type OfficialEffort } from "./official";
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

export type CatalogRow = {
  id: string;
  model: Model;
  effortLabel: string | null;
  effort: OfficialEffort | null;
};

export type Toggle =
  | { ok: true; ids: string[] }
  | { ok: false; reason: "limit" };

export function catalogRows(models: readonly Model[]): CatalogRow[] {
  const rows: CatalogRow[] = [];
  for (const model of models) {
    const efforts = namedEffortsOf(model.id);
    if (efforts.length > 0) {
      for (const effort of efforts) {
        rows.push({
          id: effortRowId(model.id, effort.pageLabel),
          model,
          effortLabel: effort.pageLabel,
          effort,
        });
      }
      continue;
    }
    if (hasOfficial(model.id)) {
      continue;
    }
    rows.push({
      id: model.id,
      model,
      effortLabel: null,
      effort: null,
    });
  }
  return rows;
}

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

function sortText(row: CatalogRow, sort: "name" | "license" | "creator"): string {
  switch (sort) {
    case "name":
      return row.model.name;
    case "license":
      return row.model.license.kind === "open-weights" ? row.model.license.name : "Propietaria";
    case "creator":
      return row.model.creator;
    default: {
      const exhaustive: never = sort;
      return exhaustive;
    }
  }
}

function sortValue(row: CatalogRow, filters: Filters, sort: SortKey): number | null {
  const metrics = headline(row.model);
  switch (sort) {
    case "coding":
      if (filters.focus === "all") {
        return metrics.coding?.value ?? null;
      }
      return focusMean(row.model.benchmarks, filters.focus);
    case "intelligence":
      return publishedIntelligence(row);
    case "cost":
      return metrics.cost?.value ?? null;
    case "duration":
      return metrics.duration?.value ?? null;
    case "ttft":
      return publishedTtftSeconds(row);
    case "inputPrice":
      return publishedInputUsd(row);
    case "outputPrice":
      return publishedOutputUsd(row);
    case "context":
      return publishedContextTokens(row);
    case "balance":
      return metrics.balance;
    case "sweVerified":
    case "liveCode":
    case "terminal21":
    case "swePro":
    case "deepSwe":
    case "terminal40":
      return categoryScore(row.model, sort, row.effort);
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

function publishedIntelligence(row: CatalogRow): number | null {
  if (row.effort !== null) {
    return row.effort.intelligence;
  }
  return row.model.intelligence?.value ?? null;
}

function publishedContextTokens(row: CatalogRow): number | null {
  if (row.effort !== null) {
    return row.effort.contextTokens;
  }
  return row.model.contextTokens?.value ?? null;
}

function publishedTtftSeconds(row: CatalogRow): number | null {
  if (row.effort !== null) {
    return row.effort.ttftSeconds;
  }
  const ttft = referenceProvider(row.model).ttftMs;
  return ttft === null ? null : ttft.value / 1000;
}

function publishedInputUsd(row: CatalogRow): number | null {
  if (row.effort !== null) {
    return row.effort.inputUsdPerMillion;
  }
  return referenceProvider(row.model).inputUsdPerMillion?.value ?? null;
}

function publishedOutputUsd(row: CatalogRow): number | null {
  if (row.effort !== null) {
    return row.effort.outputUsdPerMillion;
  }
  return referenceProvider(row.model).outputUsdPerMillion?.value ?? null;
}

function matches(row: CatalogRow, filters: Filters): boolean {
  if (filters.focus !== "all" && focusMean(row.model.benchmarks, filters.focus) === null) {
    return false;
  }
  if (filters.license !== "any" && row.model.license.kind !== filters.license) {
    return false;
  }
  if (filters.surface !== "any" && !row.model.surfaces.includes(filters.surface)) {
    return false;
  }
  if (filters.modality !== "any" && !row.model.inputModalities.includes(filters.modality)) {
    return false;
  }
  if (filters.minContextTokens > 0) {
    const context = publishedContextTokens(row);
    if (context === null || context < filters.minContextTokens) {
      return false;
    }
  }
  if (filters.maxTtftSeconds !== null) {
    const ttft = publishedTtftSeconds(row);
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
): CatalogRow[] {
  return catalogRows(models)
    .map((row, index) => ({ row, index }))
    .filter((item) => matches(item.row, filters))
    .sort((left, right) => {
      const compared = isTextSort(sort)
        ? (() => {
            const diff = sortText(left.row, sort).localeCompare(sortText(right.row, sort), "es", {
              sensitivity: "base",
            });
            return direction === "asc" ? diff : -diff;
          })()
        : compareNullable(
            sortValue(left.row, filters, sort),
            sortValue(right.row, filters, sort),
            direction,
          );
      return compared === 0 ? left.index - right.index : compared;
    })
    .map((item) => item.row);
}
