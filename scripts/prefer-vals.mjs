import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const TB21 = "https://www.vals.ai/benchmarks/terminal-bench-2-1";
const TB40 = "https://www.vals.ai/benchmarks/terminal-bench-4";
const LCB = "https://www.vals.ai/benchmarks/lcb";

function independent(source) {
  return source.includes("vals.ai") || source.includes("tbench.ai") || source.includes("swe-bench.github.io");
}

const rows = [
  ["Claude Opus 5.5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 87.64, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Claude Opus 5.5", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 65.15, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas."],
  ["Claude Sonnet 5.5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 83.15, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Claude Sonnet 5.5", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 64.14, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas."],
  ["Claude Fable 5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 80.52, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Claude Fable 5.1", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 85.02, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Claude Fable 5.1", "livecodebench", "LiveCodeBench", "generation", 90.52, LCB, "2026-09-01", "VALS, LiveCodeBench."],
  ["GPT-6 Astra", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 87.27, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["GPT-6 Astra", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 59.6, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas."],
  ["GPT-5.6 Sol", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 85.77, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["GPT-5.6 Luna", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 79.03, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Grok 4.6", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 78.28, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Grok 4.7", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 28.79, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas."],
  ["Kimi K3", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 80.9, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Claude Opus 4.8", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 71.91, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Claude Sonnet 5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 74.53, TB21, "2026-10-01", "VALS, Terminus 2, pass@1."],
  ["Gemini 4 Argon", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 57.58, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas."],
];

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let replaced = 0;
let added = 0;
for (const [name, id, benchName, focus, value, source, asOf, method] of rows) {
  const model = catalog.find((item) => item.name === name);
  if (!model) continue;
  const current = model.benchmarks.find((item) => item.id === id);
  if (current && independent(current.score.source)) continue;
  const score = {
    value,
    unit: "percent",
    evidence: "verified",
    source,
    asOf,
    method,
  };
  if (current) {
    current.name = benchName;
    current.focus = focus;
    current.score = score;
    replaced += 1;
  } else {
    model.benchmarks.push({ id, name: benchName, focus, score });
    added += 1;
  }
}
writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
console.log({ replaced, added });
