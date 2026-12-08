import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);

const PAGES = {
  ttft: "https://phaseo.app/benchmarks/aa-ttft",
  speed: "https://phaseo.app/benchmarks/aa-output-speed",
  intelligence: "https://phaseo.app/benchmarks/aa-intelligence-index-v5",
  coding: "https://phaseo.app/benchmarks/aa-coding-index-v4",
};

const ALIAS = {
  "opencode/mimo-v2.6-flash-free": "xiaomi/mimo-v2.6-flash",
  "opencode/hy4-flash-free": "tencent/hy4-flash",
  "opencode/nemotron-3.5-lightning-free": "nvidia/nemotron-3.5-lightning",
  "x-ai/grok-4.5": "spacex-ai/grok-4.5",
  "x-ai/grok-4.6": "spacex-ai/grok-4.6",
  "x-ai/grok-4.7": "spacex-ai/grok-4.7",
};

const CREATOR_COPY = new Set([
  "opencode/mimo-v2.6-flash-free",
  "opencode/hy4-flash-free",
  "opencode/nemotron-3.5-lightning-free",
]);

const PAGE_BENCHMARK = {
  ttft: "aa-ttft",
  speed: "aa-output-speed",
  intelligence: "aa-intelligence-index-v5",
  coding: "aa-coding-index-v4",
};

const EFFORT_PREFERENCE = ["medium", "high", "low", "max", "xhigh", "minimal", "non-reasoning"];

const rowRe =
  /benchmark_id:"([^"]+)",variant:(null|"[^"]*"),result_key:"[^"]*",model_id:"([^"]+)",score:"([0-9.]+)",is_self_reported:(!0|!1),other_info:"((?:[^"\\]|\\.)*)",source_link:"([^"]*)",created_at:(?:null|"[^"]*"),updated_at:(null|"[^"]*"),rank:-?\d+,score_numeric:([0-9.]+|null),source_id:(?:null|"[^"]*"),source_model_label:(null|"(?:[^"\\]|\\.)*"),effort:(null|"[^"]*")/g;

function unquote(token) {
  if (token == null || token === "null") return null;
  return token.slice(1, -1);
}

function parseRows(html) {
  const rows = [];
  for (const match of html.matchAll(rowRe)) {
    const updated = unquote(match[8]);
    rows.push({
      benchmarkId: match[1],
      modelId: match[3],
      score: Number(match[9] === "null" ? match[4] : match[9]),
      selfReported: match[5] === "!0",
      note: match[6].replaceAll('\\"', '"'),
      source: match[7],
      asOf: updated ? updated.slice(0, 10) : "2026-12-07",
      label: (unquote(match[10]) ?? match[6]).replaceAll('\\"', '"'),
      effort: (unquote(match[11]) ?? unquote(match[2]) ?? "").toLowerCase() || null,
    });
  }
  return rows;
}

function pick(rows) {
  const published = rows.filter((row) => !row.selfReported && Number.isFinite(row.score));
  const pool = published.length > 0 ? published : rows.filter((row) => Number.isFinite(row.score));
  for (const effort of EFFORT_PREFERENCE) {
    const hit = pool.find((row) => row.effort === effort);
    if (hit) return hit;
  }
  return pool.find((row) => row.effort == null) ?? pool[0] ?? null;
}

function measurement(value, unit, evidence, source, asOf, method) {
  return { value, unit, evidence, source, asOf, method };
}

const MAI_CARD = "https://microsoft.ai/pdf/MAI-Code-2-And-MAI-Code-2-Flash-Model-Card.pdf?v=2";
const MAI_SCORES = {
  "microsoft/mai-code-2": { deep: 73.2, terminal: 84.6 },
  "microsoft/mai-code-2-flash": { deep: 59.9, terminal: 78.3 },
};

function applyPublishedCards(models) {
  let contextFilled = 0;
  let priceFilled = 0;
  const maiMethod =
    "Ficha de Microsoft, esfuerzo max, GitHub Copilot CLI 1.0.102 en MSBench, media de tres pasadas. No es el tablero oficial.";
  for (const [id, scores] of Object.entries(MAI_SCORES)) {
    const model = models.find((item) => item.id === id);
    if (!model || model.benchmarks.length > 0) continue;
    model.benchmarks.push(
      {
        id: "deepswe-1.1",
        name: "DeepSWE 1.1",
        focus: "agent",
        score: measurement(scores.deep, "percent", "vendor-reported", MAI_CARD, "2026-11-17", maiMethod),
      },
      {
        id: "terminal-bench-2-1",
        name: "Terminal-Bench 2.1",
        focus: "debugging",
        score: measurement(scores.terminal, "percent", "vendor-reported", MAI_CARD, "2026-11-17", maiMethod),
      },
    );
    if (model.contextTokens == null) {
      model.contextTokens = measurement(
        1050000,
        "tokens",
        "vendor-reported",
        MAI_CARD,
        "2026-11-17",
        "Context length de la ficha: 1.050.000 tokens, con 922.000 de entrada y 128.000 de salida.",
      );
      contextFilled += 1;
    }
  }

  const tidepool = models.find((item) => item.id === "opencode/tidepool-alpha-free");
  if (tidepool && tidepool.contextTokens == null) {
    tidepool.contextTokens = measurement(
      1048576,
      "tokens",
      "vendor-reported",
      "https://github.com/anomalyco/models.dev/blob/6e1fdc3970250bedb034bcacfa6d92451063a504/providers/opencode/models/tidepool-alpha-free.toml",
      "2026-11-18",
      "limit.context informado por el operador. El listado en vivo de OpenCode no trae este id.",
    );
    contextFilled += 1;
  }

  const composer = models.find((item) => item.id === "cursor/composer-2.5");
  if (composer && composer.contextTokens == null) {
    composer.contextTokens = measurement(
      200000,
      "tokens",
      "vendor-reported",
      "https://forum.cursor.com/t/composer2-5-max-mode/162423",
      "2026-06-05",
      "El equipo de Cursor publica una ventana fija de 200.000 tokens. Max Mode no la amplía.",
    );
    contextFilled += 1;
  }
  const composerProvider = composer?.providers.find((item) => item.id === composer.referenceProviderId);
  if (
    composerProvider &&
    composerProvider.inputUsdPerMillion == null &&
    composerProvider.outputUsdPerMillion == null
  ) {
    const price = (value) =>
      measurement(
        value,
        "usd-per-million",
        "vendor-reported",
        "https://cursor.com/docs/models-and-pricing.md",
        "2026-12-08",
        "Tarifa de uso adicional en Grok Build. La cuota incluida del plan no se cobra aparte.",
      );
    composerProvider.inputUsdPerMillion = price(0.5);
    composerProvider.outputUsdPerMillion = price(2.5);
    composerProvider.name = "Grok Build";
    composerProvider.note =
      "Tarifa publicada para Composer 2.5 cuando se paga uso adicional. OpenRouter no lista este modelo.";
    priceFilled += 1;
  }
  return { contextFilled, priceFilled };
}

async function loadPage(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "Artificial-Comparator/0.1 (public leaderboard mirror)" },
  });
  const text = await response.text();
  return { status: response.status, text };
}

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const pages = {};
for (const [key, url] of Object.entries(PAGES)) {
  pages[key] = await loadPage(url);
  if (pages[key].status !== 200) {
    throw new Error(`${url} respondió ${pages[key].status}`);
  }
}

const byPage = Object.fromEntries(
  Object.entries(pages).map(([key, page]) => [
    key,
    parseRows(page.text).filter((row) => row.benchmarkId === PAGE_BENCHMARK[key]),
  ]),
);
if (byPage.ttft.length < 50 || byPage.speed.length < 50 || byPage.intelligence.length < 50 || byPage.coding.length < 50) {
  throw new Error(
    `El espejo no parseó filas suficientes: TTFT ${byPage.ttft.length}, velocidad ${byPage.speed.length}, inteligencia ${byPage.intelligence.length}, código ${byPage.coding.length}. El catálogo no se ha tocado.`,
  );
}

const report = [];
let ttftFilled = 0;
let speedFilled = 0;
let intelligenceFilled = 0;
let codingFilled = 0;

for (const model of catalog) {
  const phaseoId = ALIAS[model.id] ?? model.id;
  const aliased = CREATOR_COPY.has(model.id);
  const evidence = aliased ? "estimated" : "verified";
  const endpointNote = aliased
    ? " La cifra es del modelo homólogo en la API del creador, no del endpoint Free de OpenCode."
    : " Medido en la API del creador.";

  const ttft = pick(byPage.ttft.filter((row) => row.modelId === phaseoId));
  const speedPool = byPage.speed.filter((row) => row.modelId === phaseoId);
  const speed = ttft
    ? (speedPool.find((row) => row.effort === ttft.effort && !row.selfReported) ?? pick(speedPool))
    : pick(speedPool);
  const intelligence = pick(byPage.intelligence.filter((row) => row.modelId === phaseoId));
  const coding = pick(byPage.coding.filter((row) => row.modelId === phaseoId));

  const provider = model.providers.find((item) => item.id === model.referenceProviderId);
  if (!provider) continue;

  if (ttft && provider.ttftMs == null) {
    provider.ttftMs = measurement(
      Math.round(ttft.score * 1000),
      "ms",
      evidence,
      PAGES.ttft,
      ttft.asOf,
      `Tiempo hasta el primer token, esfuerzo ${ttft.effort ?? "único"}. ${ttft.label}.${endpointNote}`,
    );
    ttftFilled += 1;
  }
  if (speed && provider.outputTokensPerSec == null) {
    const sameEffort = ttft && speed.effort === ttft.effort;
    provider.outputTokensPerSec = measurement(
      Math.round(speed.score * 10) / 10,
      "tokens-per-sec",
      evidence,
      PAGES.speed,
      speed.asOf,
      `Velocidad de salida, esfuerzo ${speed.effort ?? "único"}${sameEffort ? "" : ", distinto del esfuerzo usado en el TTFT"}. ${speed.label}.${endpointNote}`,
    );
    speedFilled += 1;
  }
  if (intelligence && model.intelligence == null) {
    model.intelligence = measurement(
      Math.round(intelligence.score * 10) / 10,
      "index",
      evidence,
      PAGES.intelligence,
      intelligence.asOf,
      `Artificial Analysis Intelligence Index v5, esfuerzo ${intelligence.effort ?? "único"}. ${intelligence.label}.${endpointNote}`,
    );
    intelligenceFilled += 1;
  }
  if (coding && model.benchmarks.length === 0) {
    model.benchmarks.push({
      id: "aa-coding-index-v4",
      name: "AA Coding Index v4",
      focus: "agent",
      score: measurement(
        Math.round(coding.score * 10) / 10,
        "index",
        evidence,
        PAGES.coding,
        coding.asOf,
        `Índice de código de Artificial Analysis, esfuerzo ${coding.effort ?? "único"}. No es SWE-bench. ${coding.label}.${endpointNote}`,
      ),
    });
    codingFilled += 1;
  }

  report.push({
    name: model.name,
    phaseoId,
    ttft: ttft ? `${ttft.score}s ${ttft.effort}` : null,
    speed: speed ? `${speed.score} tok/s ${speed.effort}` : null,
    intelligence: intelligence ? `${intelligence.score} ${intelligence.effort}` : null,
    intelligenceOptions: byPage.intelligence
      .filter((row) => row.modelId === phaseoId)
      .map((row) => `${row.effort}:${row.score}`)
      .join(", "),
    coding: coding ? `${coding.score} ${coding.effort}` : null,
    benchmarks: model.benchmarks.length,
  });
}

const published = applyPublishedCards(catalog);
const missing = report.filter((row) => !row.ttft || !row.speed);
console.log(JSON.stringify({
  ttftFilled,
  speedFilled,
  intelligenceFilled,
  codingFilled,
  rows: {
    ttft: byPage.ttft.length,
    speed: byPage.speed.length,
    intelligence: byPage.intelligence.length,
    coding: byPage.coding.length,
  },
  missing: missing.map((row) => row.name),
}, null, 2));
console.log("--- sample ---");
for (const name of ["Claude Haiku 5.5", "Claude Fable 5", "Hy4 flash Free", "GPT-6.2 Sol", "Grok 4.7", "MAI Code 2"]) {
  console.log(name, report.find((row) => row.name === name));
}
const composerIds = [...new Set(byPage.coding.map((row) => row.modelId))].filter((id) => /composer|cursor/i.test(id));
console.log("composer ids", composerIds);

if (process.argv.includes("--dry")) {
  console.log("dry, catalog untouched");
} else {
  writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
  const status = JSON.parse(readFileSync(statusPath, "utf8"));
  status.sources = status.sources.filter((source) => source.id !== "phaseo-artificial-analysis");
  status.sources.push({
    id: "phaseo-artificial-analysis",
    url: "https://phaseo.app/benchmarks/aa-ttft",
    status: "200",
    detail: `Espejo público del tablero de Artificial Analysis, porque la API directa sigue en 401. TTFT publicado en ${catalog.filter((model) => model.providers.find((item) => item.id === model.referenceProviderId)?.ttftMs).length} modelos y velocidad en ${catalog.filter((model) => model.providers.find((item) => item.id === model.referenceProviderId)?.outputTokensPerSec).length}. Esfuerzo preferido: medium, luego high, low y max. Contexto nuevo en ${published.contextFilled}. La ficha de MAI Code 2 aporta DeepSWE y Terminal-Bench 2.1. Un alias Free se marca estimado porque la medida es la API del creador.`,
  });
  writeFileSync(statusPath, `${JSON.stringify(status, null, 2)}\n`);
}
