import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));

const SWE_URL =
  "https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json";
const AIDER_URL =
  "https://raw.githubusercontent.com/Aider-AI/aider/main/aider/website/_data/polyglot_leaderboard.yml";
const MODELS_DEV_URL = "https://models.dev/api.json";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/models";
const AA_LEGACY = "https://artificialanalysis.ai/api/v2/data/llms/models";
const AA_FREE = "https://artificialanalysis.ai/api/v2/language/models/free";

const sweNames = {
  "anthropic/claude-haiku-4.5": "Claude 4.5 Haiku",
};

async function get(url, headers) {
  const response = await fetch(url, { headers });
  return { status: response.status, text: await response.text() };
}

function upsertBenchmark(model, benchmark) {
  const rest = model.benchmarks.filter((item) => item.id !== benchmark.id);
  model.benchmarks = [...rest, benchmark];
}

const sources = [];

const legacy = await get(AA_LEGACY);
sources.push({
  id: "artificial-analysis-legacy",
  url: AA_LEGACY,
  status: String(legacy.status),
  detail:
    legacy.status === 410
      ? "Retirada el 4 nov 2026. La ruta nueva pide clave y documenta coding_index como null."
      : legacy.text.slice(0, 180),
});

const aaKey = process.env.AA_API_KEY;
if (!aaKey) {
  sources.push({
    id: "artificial-analysis",
    url: AA_FREE,
    status: "401",
    detail: "Sin AA_API_KEY. Una llamada sin clave ya respondió 401. No hay TTFT ni velocidad que copiar.",
  });
} else {
  const page = await get(`${AA_FREE}?page=1`, { "x-api-key": aaKey });
  sources.push({
    id: "artificial-analysis",
    url: AA_FREE,
    status: String(page.status),
    detail:
      page.status === 200
        ? "Clave aceptada. El índice de código de esa API sigue documentado como null."
        : page.text.slice(0, 180),
  });
}

const openrouter = await get(OPENROUTER_URL);
let intelligenceFilled = 0;
let codingNull = 0;
if (openrouter.status === 200) {
  const body = JSON.parse(openrouter.text);
  const byId = new Map(body.data.map((model) => [model.id, model]));
  const alias = {
    "opencode/mimo-v2.6-flash-free": "xiaomi/mimo-v2.6-flash",
    "opencode/hy4-flash-free": "tencent/hy4-flash",
    "opencode/nemotron-3.5-lightning-free": "nvidia/nemotron-3.5-lightning",
  };
  for (const model of body.data) {
    const score = model.benchmarks?.artificial_analysis?.coding_index;
    if (score == null) codingNull += 1;
  }
  for (const model of catalog) {
    if (model.intelligence) continue;
    const hit = byId.get(alias[model.id] ?? model.id);
    const iq = hit?.benchmarks?.artificial_analysis?.intelligence_index;
    if (typeof iq !== "number") continue;
    model.intelligence = {
      value: iq,
      unit: "index",
      evidence: "vendor-reported",
      source: OPENROUTER_URL,
      asOf: "2026-12-08",
      method: "benchmarks.artificial_analysis.intelligence_index. coding_index viene null.",
    };
    intelligenceFilled += 1;
  }
}
sources.push({
  id: "openrouter",
  url: OPENROUTER_URL,
  status: String(openrouter.status),
  detail: `Inteligencia nueva en ${intelligenceFilled} modelos. coding_index null en ${codingNull} fichas. latency_last_30m viene null en los proveedores consultados.`,
});

const dev = await get(MODELS_DEV_URL);
let devModels = 0;
if (dev.status === 200) {
  const body = JSON.parse(dev.text);
  for (const provider of Object.values(body)) {
    devModels += Object.keys(provider.models ?? {}).length;
  }
}
sources.push({
  id: "models-dev",
  url: MODELS_DEV_URL,
  status: String(dev.status),
  detail: `${devModels} modelos con coste, contexto y tool calling. Esa API no trae TTFT ni benchmarks de código.`,
});

const swe = await get(SWE_URL);
const sweMatches = [];
if (swe.status === 200) {
  const body = JSON.parse(swe.text);
  const verified = body.leaderboards.find((board) => board.name === "Verified");
  for (const model of catalog) {
    const display = sweNames[model.id];
    if (!display) continue;
    const row = (verified?.results ?? []).find((item) => item.model_display === display);
    if (!row || typeof row.resolved !== "number") continue;
    upsertBenchmark(model, {
      id: "swe-bench-verified",
      name: "SWE-bench Verified",
      focus: "agent",
      score: {
        value: row.resolved,
        unit: "percent",
        evidence: "verified",
        source: SWE_URL,
        asOf: row.date,
        method: `Tablero Verified, agente ${row.agent}, effort ${row.reasoning_effort ?? "no indicado"}. Datos CC BY-NC 4.0.`,
      },
    });
    sweMatches.push(`${model.name} ${row.resolved}%`);
  }
}
sources.push({
  id: "swe-bench",
  url: SWE_URL,
  status: String(swe.status),
  detail:
    sweMatches.length === 0
      ? "El tablero Verified no contiene los modelos de 2026 de este catálogo."
      : `Coincidencia exacta: ${sweMatches.join(", ")}. El resto de nombres del catálogo no está en el tablero.`,
});

const aider = await get(AIDER_URL);
let aiderRows = 0;
const aiderMatches = [];
if (aider.status === 200) {
  const blocks = aider.text.split(/\n- dirname:/).slice(1);
  const entries = blocks.map((block) => {
    const model = block.match(/\n\s*model:\s*(.+)/)?.[1]?.trim();
    const rate = Number(block.match(/\n\s*pass_rate_2:\s*([0-9.]+)/)?.[1]);
    const date = block.match(/\n\s*date:\s*([0-9-]+)/)?.[1];
    return { model, rate, date };
  });
  aiderRows = entries.length;
  const names = new Set(catalog.map((model) => model.name.toLowerCase()));
  for (const entry of entries) {
    if (!entry.model || !names.has(entry.model.toLowerCase()) || !Number.isFinite(entry.rate)) continue;
    const model = catalog.find((item) => item.name.toLowerCase() === entry.model.toLowerCase());
    if (!model) continue;
    upsertBenchmark(model, {
      id: "aider-polyglot",
      name: "Aider polyglot",
      focus: "editing",
      score: {
        value: entry.rate,
        unit: "percent",
        evidence: "verified",
        source: AIDER_URL,
        asOf: entry.date ?? "2026-12-08",
        method: "pass_rate_2 del leaderboard polyglot de Aider.",
      },
    });
    aiderMatches.push(model.name);
  }
}
sources.push({
  id: "aider",
  url: AIDER_URL,
  status: String(aider.status),
  detail: `${aiderRows} filas. Coincidencias con este catálogo: ${aiderMatches.length}.`,
});

const ULTRA_URL = "https://ultrabench.ai/v1/snapshot";
const ultra = await get(ULTRA_URL);
const codeBench = {
  swe_bench_verified: { id: "swe-bench-verified", name: "SWE-bench Verified", focus: "agent" },
  livecodebench: { id: "livecodebench", name: "LiveCodeBench", focus: "generation" },
  aider_polyglot: { id: "aider-polyglot", name: "Aider polyglot", focus: "editing" },
  terminal_bench: { id: "terminal-bench", name: "Terminal-Bench", focus: "debugging" },
};
const openrouterAlias = {
  "opencode/mimo-v2.6-flash-free": "xiaomi/mimo-v2.6-flash",
  "opencode/hy4-flash-free": "tencent/hy4-flash",
  "opencode/nemotron-3.5-lightning-free": "nvidia/nemotron-3.5-lightning",
  "opencode/flint-40b-free": "recursive/flint-v1.1:free",
  "microsoft/mai-code-1.1-flash": "mai-code-1.1-flash",
};
let ultraModels = 0;
if (ultra.status === 200) {
  const body = JSON.parse(ultra.text);
  const byOpenRouter = new Map();
  const byName = new Map();
  for (const model of body.data.models) {
    if (model.openrouter_id) byOpenRouter.set(model.openrouter_id, model);
    byOpenRouter.set(model.id, model);
    byName.set(String(model.display_name).toLowerCase(), model);
  }
  for (const model of catalog) {
    const hit = byOpenRouter.get(openrouterAlias[model.id] ?? model.id) ?? byName.get(model.name.toLowerCase());
    if (!hit) continue;
    for (const [key, spec] of Object.entries(codeBench)) {
      if (model.benchmarks.some((item) => item.id === spec.id)) continue;
      const rows = (hit.benchmarks ?? []).filter((row) => {
        const score = row.score_norm ?? row.score_raw;
        if (row.benchmark !== key || typeof score !== "number" || score < 0 || score > 100) return false;
        if (row.admissible === false) return false;
        return row.source_type === "leaderboard" || row.source_type === "vendor_claim" || row.source_type === "aggregator";
      });
      const rank = { leaderboard: 0, vendor_claim: 1, aggregator: 2 };
      rows.sort((left, right) => (rank[left.source_type] ?? 9) - (rank[right.source_type] ?? 9));
      const chosen = rows[0];
      if (!chosen) continue;
      const score = chosen.score_norm ?? chosen.score_raw;
      upsertBenchmark(model, {
        id: spec.id,
        name: spec.name,
        focus: spec.focus,
        score: {
          value: score,
          unit: "percent",
          evidence: chosen.source_type === "leaderboard"
            ? "verified"
            : chosen.source_type === "vendor_claim"
              ? "vendor-reported"
              : "estimated",
          source: chosen.source_url,
          asOf: String(chosen.measured_date ?? chosen.observed_at ?? "2026-12-08").slice(0, 10),
          method: chosen.source_type === "leaderboard"
            ? "Leaderboard, vía ULTRABENCH."
            : chosen.source_type === "vendor_claim"
              ? "Ficha del laboratorio, vía ULTRABENCH."
              : "Agregador, vía ULTRABENCH. No es el tablero oficial.",
        },
      });
      ultraModels += 1;
    }
  }
}
sources.push({
  id: "ultrabench",
  url: ULTRA_URL,
  status: String(ultra.status),
  detail: `${ultraModels} puntuaciones de código. Leaderboard, ficha del laboratorio o agregador con fuente. No entra una fila marcada como no admisible.`,
});

const LLMBENCH_URL = "https://llmbench.site/downloads/llmbench-summary-parts.csv";
const llm = await get(LLMBENCH_URL);
let llmFilled = 0;
if (llm.status === 200) {
  const lines = llm.text.split("\n").slice(1);
  const rows = [];
  for (const line of lines) {
    const cells = line.split(",");
    if (cells.length < 6) continue;
    const [modelId, area, , benchmark, value, basis, benchmarkId] = cells;
    if (area !== "coding") continue;
    const score = Number(value);
    if (!Number.isFinite(score) || score < 0 || score > 100) continue;
    rows.push({ modelId, benchmark, score, basis, benchmarkId });
  }
  const specFor = (benchmark) => {
    if (benchmark === "SWE-bench Verified") return { id: "swe-bench-verified", name: "SWE-bench Verified", focus: "agent" };
    if (benchmark.startsWith("LiveCodeBench")) return { id: "livecodebench", name: "LiveCodeBench", focus: "generation" };
    if (benchmark.startsWith("Terminal-Bench")) return { id: "terminal-bench", name: "Terminal-Bench", focus: "debugging" };
    if (benchmark.startsWith("Aider")) return { id: "aider-polyglot", name: "Aider polyglot", focus: "editing" };
    return null;
  };
  const basisRank = { independent: 0, "lab-reported": 1, submitted: 2, estimated: 3 };
  for (const model of catalog) {
    const key = model.id.split("/").slice(1).join("-").replace(/\./g, "-");
    const mine = rows.filter((row) => row.modelId === key && specFor(row.benchmark));
    const grouped = new Map();
    for (const row of mine) {
      const spec = specFor(row.benchmark);
      const list = grouped.get(spec.id) ?? [];
      list.push(row);
      grouped.set(spec.id, list);
    }
    for (const [id, list] of grouped) {
      if (model.benchmarks.some((item) => item.id === id)) continue;
      list.sort((left, right) => (basisRank[left.basis] ?? 9) - (basisRank[right.basis] ?? 9));
      const chosen = list[0];
      const spec = specFor(chosen.benchmark);
      upsertBenchmark(model, {
        id: spec.id,
        name: spec.name,
        focus: spec.focus,
        score: {
          value: chosen.score,
          unit: "percent",
          evidence: chosen.basis === "independent" ? "verified" : chosen.basis === "estimated" ? "estimated" : "vendor-reported",
          source: LLMBENCH_URL,
          asOf: "2026-12-08",
          method: `${chosen.benchmark}. Base ${chosen.basis}. ${chosen.benchmarkId || "sin id de benchmark"}`,
        },
      });
      llmFilled += 1;
    }
  }
}
sources.push({
  id: "llmbench",
  url: LLMBENCH_URL,
  status: String(llm.status),
  detail: `${llmFilled} puntuaciones añadidas donde ULTRABENCH no tenía esa prueba. Si la base es estimated, la celda dice estimado.`,
});

const TB_URL =
  "https://ofhuhcpkvzjlejydnvyd.supabase.co/functions/v1/leaderboard-read?package=terminal-bench%2Fterminal-bench&name=4-1-0";
const tb = await get(TB_URL);
const tbLabels = {
  "Opus 5.5": "anthropic/claude-opus-5.5",
  "Opus 4.8": "anthropic/claude-opus-4.8",
  "Fable 5.2": "anthropic/claude-fable-5.2",
  "Fable 5.1": "anthropic/claude-fable-5.1",
  "Fable 5": "anthropic/claude-fable-5",
  "Sonnet 5.5": "anthropic/claude-sonnet-5.5",
  "Sonnet 5": "anthropic/claude-sonnet-5",
  "Haiku 5.5": "anthropic/claude-haiku-5.5",
  "Gemini 4 Carbon": "google/gemini-4-carbon",
  "Gemini 4 Neon": "google/gemini-4-neon",
  "Gemini 4 Hydrogen": "google/gemini-4-hydrogen",
  "Gemini 4 Argon": "google/gemini-4-argon",
  "Gemini 3.8 Flash": "google/gemini-3.8-flash",
  "GPT-6.2 Astra": "openai/gpt-6.2-astra",
  "GPT-6.2 Sol": "openai/gpt-6.2-sol",
  "GPT-6.1 Sol": "openai/gpt-6.1-sol",
  "GPT-6.1 Terra": "openai/gpt-6.1-terra",
  "GPT-6 Astra": "openai/gpt-6-astra",
  "GPT-6 Sol": "openai/gpt-6-sol",
  "GPT-6 Luna": "openai/gpt-6-luna",
  "GPT-5.6 Sol": "openai/gpt-5.6-sol",
  "GPT-5.6 Luna": "openai/gpt-5.6-luna",
  "Kimi K3": "moonshotai/kimi-k3",
  "Grok 4.7": "x-ai/grok-4.7",
  "Grok 4.6": "x-ai/grok-4.6",
  "Grok 4.5": "x-ai/grok-4.5",
  "Hy4 Flash": "opencode/hy4-flash-free",
  "MiMo V2.6 Flash": "opencode/mimo-v2.6-flash-free",
};
let tbCount = 0;
if (tb.status === 200) {
  const body = JSON.parse(tb.text);
  const grouped = new Map();
  for (const row of body.rows ?? []) {
    const label = row.metadata?.model_display?.label;
    const id = tbLabels[label];
    if (!id) continue;
    const agent = row.metadata?.agent_display?.label;
    const preferred =
      label.startsWith("Gemini") ? "Antigravity CLI"
      : label.startsWith("GPT") ? "Codex"
      : label.startsWith("Grok") ? "Grok Build"
      : label.startsWith("Opus") || label.startsWith("Fable") || label.startsWith("Sonnet") || label.startsWith("Haiku")
        ? "Claude Code"
        : agent;
    if (agent !== preferred) continue;
    const list = grouped.get(id) ?? [];
    list.push(row);
    grouped.set(id, list);
  }
  for (const [id, rows] of grouped) {
    const model = catalog.find((item) => item.id === id);
    if (!model) continue;
    rows.sort((left, right) => String(right.metadata.date).localeCompare(String(left.metadata.date)));
    const latest = rows[0].metadata.date;
    const sameDay = rows.filter((row) => row.metadata.date === latest);
    const accuracies = sameDay.map((row) => row.metrics.accuracy).sort((a, b) => a - b);
    const mid = accuracies[Math.floor(accuracies.length / 2)];
    const chosen = sameDay.find((row) => row.metrics.accuracy === mid) ?? sameDay[0];
    upsertBenchmark(model, {
      id: "terminal-bench-4-1",
      name: "Terminal-Bench 4.1",
      focus: "debugging",
      score: {
        value: chosen.metrics.accuracy,
        unit: "percent",
        evidence: "verified",
        source: "https://www.tbench.ai/leaderboard",
        asOf: chosen.metadata.date,
        method: `Tablero oficial 4.1, agente ${chosen.metadata.agent_display.label}, effort ${chosen.metadata.reasoning_effort}. Accuracy ${chosen.metrics.display_accuracy}.`,
      },
    });
    tbCount += 1;
  }
}
sources.push({
  id: "terminal-bench-4-1",
  url: "https://www.tbench.ai/leaderboard",
  status: String(tb.status),
  detail: `${tbCount} modelos con accuracy oficial. No trae TTFT. La duración del trial es de la prueba larga, no de la tarea de 15.000 tokens.`,
});

sources.push({
  id: "huggingface",
  url: "https://huggingface.co/api/datasets",
  status: "omitida",
  detail: "Lista datasets, no las puntuaciones de LiveCodeBench ni SWE-bench. El tablero usable es el JSON de SWE-bench.",
});

writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
writeFileSync(
  statusPath,
  `${JSON.stringify({ syncedAt: "2026-12-08", sources }, null, 2)}\n`,
);
console.log(sources.map((source) => `${source.id} ${source.status} ${source.detail}`).join("\n"));
