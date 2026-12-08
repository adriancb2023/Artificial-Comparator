import { codingInEffort, hasOfficial, isCodingColumn, type OfficialEffort } from "./official";
import type { Model } from "./schema";

export const CODING_CATEGORIES = [
  {
    sort: "sweVerified",
    benchmarkId: "swe-bench-verified",
    label: "Ing. software",
    title: "Mejor en ingeniería de software. SWE-bench Verified.",
  },
  {
    sort: "liveCode",
    benchmarkId: "livecodebench",
    label: "Competitiva",
    title: "Mejor en programación competitiva. LiveCodeBench.",
  },
  {
    sort: "terminal21",
    benchmarkId: "terminal-bench-2-1",
    label: "Terminal",
    title: "Mejor en programación en terminal. Terminal-Bench 2.1.",
  },
  {
    sort: "swePro",
    benchmarkId: "swe-bench-pro",
    label: "Ing. difícil",
    title: "SWE-bench Pro, variante full. La variante hard no entra en esta celda.",
  },
  {
    sort: "deepSwe",
    benchmarkId: "deepswe-1.1",
    label: "Agente",
    title: "DeepSWE 1.1. Tablero oficial de Datacurve, mini-swe-agent, pass@1.",
  },
  {
    sort: "terminal40",
    benchmarkId: "terminal-bench-4-0",
    label: "Terminal difícil",
    title: "Tareas de terminal más difíciles. Terminal-Bench 4.0.",
  },
] as const;

export function isIndependentSource(source: string): boolean {
  return (
    source.includes("://vals.ai/") ||
    source.includes("://www.vals.ai/") ||
    source.includes("://tbench.ai/") ||
    source.includes("://www.tbench.ai/") ||
    source.includes("swe-bench.github.io") ||
    source.includes("github.com/SWE-bench/") ||
    source.includes("labs.scale.com/leaderboard/") ||
    source.includes("deepswe.datacurve.ai")
  );
}

export function independentBenchmark(model: Model, benchmarkId: string) {
  const rows = model.benchmarks.filter(
    (item) => item.id === benchmarkId && isIndependentSource(item.score.source),
  );
  return rows.find((item) => item.column) ?? rows[0];
}

export function categoryScore(model: Model, sort: string, effort: OfficialEffort | null = null): number | null {
  if (isCodingColumn(sort) && (effort !== null || hasOfficial(model.id))) {
    return effort === null ? null : (codingInEffort(effort, sort)?.score ?? null);
  }
  const category = CODING_CATEGORIES.find((item) => item.sort === sort);
  if (category === undefined) {
    return null;
  }
  return independentBenchmark(model, category.benchmarkId)?.score.value ?? null;
}
