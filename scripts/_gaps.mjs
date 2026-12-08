import { readFileSync } from "node:fs";
const catalog = JSON.parse(readFileSync(new URL("../src/data/models.json", import.meta.url), "utf8"));
const ids = [
  "swe-bench-verified",
  "humaneval",
  "livecodebench",
  "terminal-bench-2-1",
  "swe-bench-pro",
  "deepswe-1.1",
  "terminal-bench-4-0",
];
const lines = [];
for (const model of catalog) {
  const provider = model.providers.find((item) => item.id === model.referenceProviderId);
  const holes = [];
  if (!model.intelligence) holes.push("intelligence");
  if (!model.contextTokens) holes.push("context");
  if (!provider?.inputUsdPerMillion) holes.push("price");
  if (!provider?.ttftMs) holes.push("ttft");
  if (!provider?.outputTokensPerSec) holes.push("speed");
  if (!model.benchmarks.length) holes.push("any-code");
  for (const id of ids) {
    if (!model.benchmarks.some((item) => item.id === id)) holes.push(id);
  }
  if (holes.length) lines.push(`${model.name} | ${holes.join(", ")}`);
}
console.log(lines.join("\n"));
console.log("models", catalog.length, "with holes", lines.length);
