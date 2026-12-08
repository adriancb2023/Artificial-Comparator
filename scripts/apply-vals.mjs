import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);
const LCB = "https://www.vals.ai/benchmarks/lcb";
const TB21 = "https://www.vals.ai/benchmarks/terminal-bench-2-1";
const TB40 = "https://www.vals.ai/benchmarks/terminal-bench-4";

const rows = [
  ["Claude Fable 5", "livecodebench", "LiveCodeBench", "generation", 89.78, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["Claude Opus 4.8", "livecodebench", "LiveCodeBench", "generation", 87.82, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["Gemini 3.8 Flash", "livecodebench", "LiveCodeBench", "generation", 89.48, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["Grok 4.5", "livecodebench", "LiveCodeBench", "generation", 87.35, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["GPT-5.3-Codex", "livecodebench", "LiveCodeBench", "generation", 87.31, LCB, "2026-09-01", "VALS, LiveCodeBench. En la página figura como GPT 5.3 Codex."],
  ["Kimi K3", "livecodebench", "LiveCodeBench", "generation", 87.19, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["GPT-5.6 Sol", "livecodebench", "LiveCodeBench", "generation", 82.6, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["Claude Sonnet 5", "livecodebench", "LiveCodeBench", "generation", 82.43, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["GPT-5.4 Nano", "livecodebench", "LiveCodeBench", "generation", 84.01, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["Claude Sonnet 4.6", "livecodebench", "LiveCodeBench", "generation", 82.09, LCB, "2026-09-01", "VALS, LiveCodeBench, 1 sep 2026."],
  ["Claude Haiku 4.5", "livecodebench", "LiveCodeBench", "generation", 41.17, LCB, "2026-09-01", "VALS, LiveCodeBench. La fila es Claude Haiku 4.5 (Thinking)."],
  ["GPT-6 Sol", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 83.15, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Gemini 3.8 Flash", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 81.27, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["GPT-6 Luna", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 73.03, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Grok 4.7", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 73.41, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Grok 4.5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 67.79, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Gemini 4 Argon", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 57.68, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Claude Sonnet 4.6", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 57.3, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Claude Haiku 4.5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 43.82, TB21, "2026-10-01", "VALS, Terminus 2. La fila es Claude Haiku 4.5 (Thinking)."],
  ["GPT-5.4 Nano", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 41.57, TB21, "2026-10-01", "VALS, Terminus 2, pass@1, 1 oct 2026."],
  ["Composer 2.5", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 58.43, TB21, "2026-10-01", "VALS, harness Cursor CLI, 1 oct 2026."],
  ["MiMo-V2.6-Flash Free", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 76.4, TB21, "2026-10-01", "VALS mide MiMo V2.6 Flash con Terminus 2. No es la latencia del endpoint Free."],
  ["Nemotron 3.5 Lightning Free", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", 10.86, TB21, "2026-10-01", "VALS mide Nemotron 3.5 Lightning con Terminus 2. No es la latencia del endpoint Free."],
  ["Claude Fable 5.2", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 65.15, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Claude Fable 5.1", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 58.08, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Claude Fable 5", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 41.41, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-6.2 Astra", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 63.13, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Gemini 4 Carbon", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 63.13, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Gemini 4 Neon", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 61.62, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-6.2 Sol", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 60.61, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-6.1 Sol", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 55.05, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Gemini 4 Hydrogen", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 54.04, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-6.1 Terra", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 49.49, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-6 Sol", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 44.44, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Claude Haiku 5.5", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 36.36, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-5.6 Sol", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 37.88, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Claude Opus 4.8", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 23.23, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Gemini 3.8 Flash", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 19.7, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Grok 4.6", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 17.17, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Kimi K3", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 17.17, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-6 Luna", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 13.64, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["GPT-5.6 Luna", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 11.62, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Claude Sonnet 5", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 10.61, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["Grok 4.5", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 8.59, TB40, "2026-12-07", "VALS, mini-swe-agent, media de tres pasadas, 7 dic 2026."],
  ["MiMo-V2.6-Flash Free", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 24.24, TB40, "2026-12-07", "VALS mide MiMo V2.6 Flash con mini-swe-agent. No es la latencia del endpoint Free."],
  ["Hy4 flash Free", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", 15.15, TB40, "2026-12-07", "VALS mide Hy4 Flash con mini-swe-agent. No es la latencia del endpoint Free."],
];

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let added = 0;
const skipped = [];
for (const [name, id, benchName, focus, value, source, asOf, method] of rows) {
  const model = catalog.find((item) => item.name === name);
  if (!model) {
    skipped.push(`missing model ${name}`);
    continue;
  }
  if (model.benchmarks.some((item) => item.id === id)) {
    skipped.push(`already ${name} ${id}`);
    continue;
  }
  model.benchmarks.push({
    id,
    name: benchName,
    focus,
    score: {
      value,
      unit: "percent",
      evidence: "verified",
      source,
      asOf,
      method,
    },
  });
  added += 1;
}
writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
const status = JSON.parse(readFileSync(statusPath, "utf8"));
status.sources = status.sources.filter((source) => source.id !== "vals-coding");
status.sources.push({
  id: "vals-coding",
  url: TB40,
  status: "200",
  detail: `${added} pruebas nuevas leídas en los tableros de VALS (LiveCodeBench 1 sep 2026, Terminal-Bench 2.1 1 oct 2026, Terminal-Bench 4.0 7 dic 2026). No se ha copiado el almanaque: sus cifras de Terminal-Bench 4.0 no coinciden con VALS. Una prueba que ya estaba no se sustituye.`,
});
writeFileSync(statusPath, `${JSON.stringify(status, null, 2)}\n`);
console.log({ added, skipped: skipped.length });
console.log(skipped.join("\n"));
