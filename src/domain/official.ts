const EFFORT_TOKENS = ["max", "xhigh", "high", "medium", "low"] as const;

export const CODING_COLUMNS = [
  "sweVerified",
  "liveCode",
  "terminal21",
  "swePro",
  "deepSwe",
  "terminal40",
] as const;

export type CodingColumn = (typeof CODING_COLUMNS)[number];

export type OfficialBenchmark = {
  name: string;
  score: number;
  unit: string | null;
  pageLabel: string | null;
  harness: string | null;
  variant: string | null;
  sourceUrl: string | null;
  asOf: string | null;
};

export type OfficialEffort = {
  pageLabel: string | null;
  sourceUrl: string | null;
  intelligence: number | null;
  inputUsdPerMillion: number | null;
  outputUsdPerMillion: number | null;
  ttftSeconds: number | null;
  contextTokens: number | null;
  benchmarks: OfficialBenchmark[];
};

export type OfficialModel = {
  catalogId: string;
  name: string;
  efforts: OfficialEffort[];
};

export type PublishedCoding = {
  name: string;
  score: number;
  unit: string | null;
  variant: string | null;
  pageLabel: string | null;
};

const modules = import.meta.glob("../data/official/*.json", {
  eager: true,
  import: "default",
}) as Record<string, unknown>;

function expectRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${path}: se esperaba un objeto`);
  }
  return value as Record<string, unknown>;
}

function field(record: Record<string, unknown>, key: string, path: string): unknown {
  if (!(key in record)) {
    throw new Error(`${path}.${key}: falta el campo`);
  }
  return record[key];
}

function expectString(value: unknown, path: string): string {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  throw new Error(`${path}: se esperaba un texto`);
}

function expectStringOrNull(value: unknown, path: string): string | null {
  if (value === null) {
    return null;
  }
  if (typeof value === "string") {
    return value;
  }
  throw new Error(`${path}: se esperaba un texto o null`);
}

function expectNumberOrNull(value: unknown, path: string): number | null {
  if (value === null) {
    return null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  throw new Error(`${path}: se esperaba un número o null`);
}

function expectNumber(value: unknown, path: string): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  throw new Error(`${path}: se esperaba un número`);
}

function optionalNumber(record: Record<string, unknown>, key: string, path: string): number | null {
  if (!(key in record)) {
    return null;
  }
  return expectNumberOrNull(record[key], `${path}.${key}`);
}

function optionalString(record: Record<string, unknown>, key: string, path: string): string | null {
  if (!(key in record)) {
    return null;
  }
  return expectStringOrNull(record[key], `${path}.${key}`);
}

function parseBenchmark(value: unknown, path: string): OfficialBenchmark {
  const record = expectRecord(value, path);
  return {
    name: expectString(field(record, "name", path), `${path}.name`),
    score: expectNumber(field(record, "score", path), `${path}.score`),
    unit: expectStringOrNull(field(record, "unit", path), `${path}.unit`),
    pageLabel: expectStringOrNull(field(record, "pageLabel", path), `${path}.pageLabel`),
    harness: expectStringOrNull(field(record, "harness", path), `${path}.harness`),
    variant: expectStringOrNull(field(record, "variant", path), `${path}.variant`),
    sourceUrl: expectStringOrNull(field(record, "sourceUrl", path), `${path}.sourceUrl`),
    asOf: expectStringOrNull(field(record, "asOf", path), `${path}.asOf`),
  };
}

function parseEffort(value: unknown, path: string): OfficialEffort {
  const record = expectRecord(value, path);
  const benchmarks = field(record, "benchmarks", path);
  if (!Array.isArray(benchmarks)) {
    throw new Error(`${path}.benchmarks: se esperaba una lista`);
  }
  return {
    pageLabel: optionalString(record, "pageLabel", path),
    sourceUrl: optionalString(record, "sourceUrl", path),
    intelligence: optionalNumber(record, "intelligence", path),
    inputUsdPerMillion: optionalNumber(record, "inputUsdPerMillion", path),
    outputUsdPerMillion: optionalNumber(record, "outputUsdPerMillion", path),
    ttftSeconds: optionalNumber(record, "ttftSeconds", path),
    contextTokens: optionalNumber(record, "contextTokens", path),
    benchmarks: benchmarks.map((benchmark, index) => parseBenchmark(benchmark, `${path}.benchmarks.${index}`)),
  };
}

function parseOfficial(value: unknown, path: string): OfficialModel {
  const record = expectRecord(value, path);
  const efforts = field(record, "efforts", path);
  if (!Array.isArray(efforts)) {
    throw new Error(`${path}.efforts: se esperaba una lista`);
  }
  return {
    catalogId: expectString(field(record, "catalogId", path), `${path}.catalogId`),
    name: expectString(field(record, "name", path), `${path}.name`),
    efforts: efforts.map((effort, index) => parseEffort(effort, `${path}.efforts.${index}`)),
  };
}

function loadOfficial(): ReadonlyMap<string, OfficialModel> {
  const map = new Map<string, OfficialModel>();
  for (const [path, value] of Object.entries(modules)) {
    const model = parseOfficial(value, path);
    if (map.has(model.catalogId)) {
      throw new Error(`catalogId repetido: ${model.catalogId}`);
    }
    map.set(model.catalogId, model);
  }
  return map;
}

const officialById = loadOfficial();

export function officialCatalogIds(): string[] {
  return [...officialById.keys()];
}

export function officialModel(catalogId: string): OfficialModel | undefined {
  return officialById.get(catalogId);
}

export function hasOfficial(catalogId: string): boolean {
  return officialById.has(catalogId);
}

export function isCodingColumn(sort: string): sort is CodingColumn {
  return (CODING_COLUMNS as readonly string[]).includes(sort);
}

export function effortRank(pageLabel: string | null): number {
  if (pageLabel === null || pageLabel.trim() === "") {
    return -1;
  }
  const text = pageLabel.toLowerCase();
  for (const [index, token] of EFFORT_TOKENS.entries()) {
    const pattern = new RegExp(`(?:^|[^a-z])${token}(?:[^a-z]|$)`);
    if (pattern.test(text)) {
      return EFFORT_TOKENS.length - index;
    }
  }
  return 0;
}

function normName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function variantKind(variant: string | null): "full" | "hard" | "other" {
  if (variant === null) {
    return "other";
  }
  const value = variant.trim().toLowerCase();
  if (value === "full") {
    return "full";
  }
  if (value === "hard") {
    return "hard";
  }
  return "other";
}

function isSweProName(name: string): boolean {
  return /^swe-bench pro\b/.test(normName(name));
}

function namedLabel(value: string | null): string | null {
  if (value === null || value.trim() === "") {
    return null;
  }
  return value;
}

const EFFORT_ROW_SEPARATOR = "\u001f";

export function effortRowId(catalogId: string, pageLabel: string): string {
  return `${catalogId}${EFFORT_ROW_SEPARATOR}${pageLabel}`;
}

export type NamedEffort = Omit<OfficialEffort, "pageLabel"> & { pageLabel: string };

function publishedBenchmarks(benchmarks: readonly OfficialBenchmark[]): OfficialBenchmark[] {
  return benchmarks.filter((benchmark) => namedLabel(benchmark.pageLabel) !== null);
}

function matchesColumn(bench: OfficialBenchmark, column: CodingColumn, fullExists: boolean): boolean {
  const name = normName(bench.name);
  switch (column) {
    case "sweVerified":
      return name === "swe-bench verified";
    case "liveCode":
      return name === "livecodebench";
    case "terminal21":
      return name === "terminal-bench 2.1";
    case "terminal40":
      return name === "terminal-bench 4.0";
    case "deepSwe":
      return name === "deepswe" || name === "deepswe 1.1" || name === "deepswe pass@1";
    case "swePro": {
      if (!isSweProName(bench.name)) {
        return false;
      }
      if (fullExists) {
        return variantKind(bench.variant) === "full";
      }
      return bench.variant === null;
    }
    default: {
      const exhaustive: never = column;
      return exhaustive;
    }
  }
}

function fillBlank(current: number | null, incoming: number | null): number | null {
  return current === null ? incoming : current;
}

export function namedEfforts(efforts: readonly OfficialEffort[]): NamedEffort[] {
  const order: string[] = [];
  const groups = new Map<string, NamedEffort>();
  for (const effort of efforts) {
    const label = namedLabel(effort.pageLabel);
    if (label === null) {
      continue;
    }
    const benchmarks = publishedBenchmarks(effort.benchmarks);
    const existing = groups.get(label);
    if (existing === undefined) {
      order.push(label);
      groups.set(label, {
        pageLabel: label,
        sourceUrl: effort.sourceUrl,
        intelligence: effort.intelligence,
        inputUsdPerMillion: effort.inputUsdPerMillion,
        outputUsdPerMillion: effort.outputUsdPerMillion,
        ttftSeconds: effort.ttftSeconds,
        contextTokens: effort.contextTokens,
        benchmarks,
      });
      continue;
    }
    existing.benchmarks.push(...benchmarks);
    if (existing.sourceUrl === null) {
      existing.sourceUrl = effort.sourceUrl;
    }
    existing.intelligence = fillBlank(existing.intelligence, effort.intelligence);
    existing.inputUsdPerMillion = fillBlank(existing.inputUsdPerMillion, effort.inputUsdPerMillion);
    existing.outputUsdPerMillion = fillBlank(existing.outputUsdPerMillion, effort.outputUsdPerMillion);
    existing.ttftSeconds = fillBlank(existing.ttftSeconds, effort.ttftSeconds);
    existing.contextTokens = fillBlank(existing.contextTokens, effort.contextTokens);
  }
  return order.flatMap((label) => {
    const effort = groups.get(label);
    return effort === undefined ? [] : [effort];
  });
}

export function namedEffortsOf(catalogId: string): NamedEffort[] {
  const model = officialById.get(catalogId);
  if (model === undefined) {
    return [];
  }
  return namedEfforts(model.efforts);
}

export function codingInEffort(effort: OfficialEffort, column: CodingColumn): PublishedCoding | null {
  const benchmarks = publishedBenchmarks(effort.benchmarks);
  const fullExists = benchmarks.some((bench) => isSweProName(bench.name) && variantKind(bench.variant) === "full");
  const bench = benchmarks.find((item) => matchesColumn(item, column, fullExists));
  if (bench === undefined) {
    return null;
  }
  return {
    name: bench.name,
    score: bench.score,
    unit: bench.unit,
    variant: bench.variant,
    pageLabel: bench.pageLabel,
  };
}
