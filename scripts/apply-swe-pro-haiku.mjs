import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const model = catalog.find((item) => item.name === "Claude Haiku 4.5");
if (!model) throw new Error("No está Claude Haiku 4.5");
if (model.benchmarks.some((item) => item.id === "swe-bench-pro" && item.score.source.includes("scale.com"))) {
  console.log("already");
} else {
  const rest = model.benchmarks.filter((item) => item.id !== "swe-bench-pro");
  rest.push({
    id: "swe-bench-pro",
    name: "SWE-bench Pro",
    focus: "agent",
    score: {
      value: 39.45,
      unit: "percent",
      evidence: "verified",
      source: "https://labs.scale.com/leaderboard/swe_bench_pro",
      asOf: "2026-12-08",
      method:
        "Tablero público de Scale. Fila claude-4-5-haiku, 39,45 % ± 3,55, arnés SWE-Agent. Leído el 8 dic 2026.",
    },
  });
  model.benchmarks = rest;
  writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
  console.log("added");
}
