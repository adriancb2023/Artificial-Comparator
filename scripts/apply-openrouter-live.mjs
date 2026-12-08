import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);
const FIND_URL =
  "https://openrouter.ai/api/frontend/v1/models/find?active=true&fmt=cards&order=top-weekly";

const response = await fetch(FIND_URL, {
  headers: { accept: "application/json", "user-agent": "Artificial-Comparator/0.1" },
});
if (response.status !== 200) {
  throw new Error(`OpenRouter find respondió ${response.status}`);
}
const body = await response.json();
const data = body.data ?? body;
const bySlug = new Map();
for (const item of data.models) {
  const current = bySlug.get(item.slug);
  const hasPerf = (data.endpoint_perf?.[item.endpoint?.id]?.p50_latency ?? 0) > 0;
  const currentHas = current
    ? (data.endpoint_perf?.[current.endpoint?.id]?.p50_latency ?? 0) > 0
    : false;
  if (!current || (hasPerf && !currentHas)) bySlug.set(item.slug, item);
}

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let perfFilled = 0;
let estimatedCleared = 0;
let benchesRemoved = 0;
let intelligenceFilled = 0;

function liveMeasurement(value, unit, method) {
  return {
    value,
    unit,
    evidence: "vendor-reported",
    source: FIND_URL,
    asOf: "2026-12-08",
    method,
  };
}

for (const model of catalog) {
  const hit = bySlug.get(model.id);
  const perf = hit ? data.endpoint_perf?.[hit.endpoint?.id] : null;
  const provider = model.providers.find((item) => item.id === model.referenceProviderId);
  if (!provider) continue;

  const latency = perf?.p50_latency;
  const throughput = perf?.p50_throughput;
  if (typeof latency === "number" && latency > 0 && typeof throughput === "number" && throughput > 0) {
    provider.ttftMs = liveMeasurement(
      Math.round(latency),
      "ms",
      `p50 de latencia de la ruta por defecto (${hit.endpoint?.provider_name ?? "OpenRouter"}), tráfico real de los últimos 30 minutos.`,
    );
    provider.outputTokensPerSec = liveMeasurement(
      Math.round(throughput * 10) / 10,
      "tokens-per-sec",
      `p50 de tokens de salida por segundo de la misma ruta, tráfico real de los últimos 30 minutos.`,
    );
    perfFilled += 1;
  } else if (provider.ttftMs?.evidence === "estimated" || provider.outputTokensPerSec?.evidence === "estimated") {
    provider.ttftMs = null;
    provider.outputTokensPerSec = null;
    estimatedCleared += 1;
  }

  const before = model.benchmarks.length;
  model.benchmarks = model.benchmarks.filter((benchmark) => benchmark.score.evidence !== "estimated");
  benchesRemoved += before - model.benchmarks.length;

  if (model.intelligence == null && hit) {
    const published = data.benchmarks?.[hit.permaslug]?.aa?.intelligence_index
      ?? data.benchmarks?.[hit.slug]?.aa?.intelligence_index;
    if (typeof published === "number") {
      model.intelligence = liveMeasurement(
        published,
        "index",
        "intelligence_index de Artificial Analysis republicado por la API de OpenRouter. coding_index viene null y no se inventa.",
      );
      intelligenceFilled += 1;
    }
  }
}

writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);

const withCode = catalog.filter((model) => model.benchmarks.length > 0).length;
const status = JSON.parse(readFileSync(statusPath, "utf8"));
status.sources = status.sources.filter((source) => source.id !== "openrouter-live-perf");
status.sources.push({
  id: "openrouter-live-perf",
  url: FIND_URL,
  status: "200",
  detail: `p50 de latencia y velocidad en ${perfFilled} modelos, medido sobre el tráfico real de la ruta por defecto. ${estimatedCleared} copias estimadas de otro endpoint se han vaciado. ${benchesRemoved} pruebas marcadas estimated por el agregador se han quitado. Inteligencia nueva desde la misma API: ${intelligenceFilled}. Quedan ${withCode} modelos con alguna prueba publicada.`,
});
writeFileSync(statusPath, `${JSON.stringify(status, null, 2)}\n`);
console.log({ perfFilled, estimatedCleared, benchesRemoved, intelligenceFilled, withCode });
