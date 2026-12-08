import { readFileSync, writeFileSync } from "node:fs";

const raw = JSON.parse(readFileSync(process.argv[2], "utf8"));
const byId = new Map(raw.data.map((model) => [model.id, model]));

const ORDER = ["opencode", "cursor", "claude", "gpt", "gemini", "copilot", "codex"];
const AS_OF = "2026-12-08";
const OPENROUTER = "https://openrouter.ai/api/v1/models";
const COPILOT = "https://docs.github.com/en/copilot/reference/ai-models/supported-models";

const ids = [
  "anthropic/claude-fable-5",
  "anthropic/claude-fable-5.1",
  "anthropic/claude-fable-5.2",
  "anthropic/claude-haiku-4.5",
  "anthropic/claude-haiku-5.5",
  "anthropic/claude-opus-4.8",
  "anthropic/claude-opus-5.5",
  "anthropic/claude-sonnet-4.6",
  "anthropic/claude-sonnet-5",
  "anthropic/claude-sonnet-5.5",
  "openai/gpt-5.3-codex",
  "openai/gpt-5.4-nano",
  "openai/gpt-5.6-luna",
  "openai/gpt-5.6-sol",
  "openai/gpt-6-astra",
  "openai/gpt-6-luna",
  "openai/gpt-6-sol",
  "openai/gpt-6.1-sol",
  "openai/gpt-6.1-terra",
  "openai/gpt-6.2-astra",
  "openai/gpt-6.2-sol",
  "google/gemini-3.8-flash",
  "google/gemini-4-argon",
  "google/gemini-4-carbon",
  "google/gemini-4-hydrogen",
  "google/gemini-4-neon",
  "x-ai/grok-4.5",
  "x-ai/grok-4.6",
  "x-ai/grok-4.7",
  "moonshotai/kimi-k3",
];

function perMillion(perToken) {
  return Math.round(Number(perToken) * 1_000_000 * 1_000_000) / 1_000_000;
}

function surfacesFor(id) {
  const selected = new Set(["copilot", "opencode"]);
  if (id.startsWith("anthropic/")) selected.add("claude");
  if (id.startsWith("openai/")) selected.add("gpt");
  if (id.startsWith("google/")) selected.add("gemini");
  if (id.startsWith("x-ai/")) selected.add("cursor");
  if (id === "openai/gpt-5.3-codex" || id.includes("/gpt-6")) selected.add("codex");
  return ORDER.filter((surface) => selected.has(surface));
}

function creatorFor(id) {
  if (id.startsWith("anthropic/")) return "Anthropic";
  if (id.startsWith("openai/")) return "OpenAI";
  if (id.startsWith("google/")) return "Google";
  if (id.startsWith("x-ai/")) return "SpaceXSI";
  if (id.startsWith("moonshotai/")) return "Moonshot";
  return "Microsoft";
}

function displayName(name) {
  const split = name.split(": ");
  return split.length === 2 ? split[1] : name;
}

function usd(value, kind) {
  return {
    value,
    unit: "usd-per-million",
    evidence: "vendor-reported",
    source: OPENROUTER,
    asOf: AS_OF,
    method: `pricing.${kind} de OpenRouter, USD por token pasado a USD por millón. Tarifa del proveedor principal, no la cuota del producto.`,
  };
}

function fromOpenRouter(id) {
  const model = byId.get(id);
  if (!model) throw new Error(`Falta ${id}`);
  const input = model.architecture?.input_modalities ?? [];
  const parameters = model.supported_parameters ?? [];
  const intelligence = model.benchmarks?.artificial_analysis?.intelligence_index;
  const inputModalities = ["text", "code"];
  if (input.includes("image")) inputModalities.push("image");
  const outputModalities = ["text", "code"];
  if (parameters.includes("structured_outputs")) outputModalities.push("structured");
  return {
    id,
    name: displayName(model.name),
    creator: creatorFor(id),
    surfaces: surfacesFor(id),
    license: model.is_open_weight
      ? { kind: "open-weights", name: "Pesos abiertos", spdx: null }
      : { kind: "proprietary", name: "Propietaria" },
    contextTokens: {
      value: model.context_length,
      unit: "tokens",
      evidence: "vendor-reported",
      source: OPENROUTER,
      asOf: AS_OF,
      method: "context_length de OpenRouter.",
    },
    inputModalities,
    outputModalities,
    intelligence:
      typeof intelligence === "number"
        ? {
            value: intelligence,
            unit: "index",
            evidence: "vendor-reported",
            source: OPENROUTER,
            asOf: AS_OF,
            method:
              "benchmarks.artificial_analysis.intelligence_index. coding_index venía null.",
          }
        : null,
    benchmarks: [],
    referenceProviderId: "openrouter",
    providers: [
      {
        id: "openrouter",
        name: "OpenRouter",
        inputUsdPerMillion: usd(perMillion(model.pricing.prompt), "prompt"),
        outputUsdPerMillion: usd(perMillion(model.pricing.completion), "completion"),
        ttftMs: null,
        outputTokensPerSec: null,
        note: `Listado en GitHub Copilot (${COPILOT}). El id de OpenRouter es ${id}.`,
      },
    ],
  };
}

function offline(model) {
  return {
    id: model.id,
    name: model.name,
    creator: model.creator,
    surfaces: model.surfaces,
    license: { kind: "proprietary", name: "Propietaria" },
    contextTokens: null,
    inputModalities: ["text", "code"],
    outputModalities: ["text", "code"],
    intelligence: null,
    benchmarks: [],
    referenceProviderId: "sin-openrouter",
    providers: [
      {
        id: "sin-openrouter",
        name: "Sin tarifa de OpenRouter",
        inputUsdPerMillion: null,
        outputUsdPerMillion: null,
        ttftMs: null,
        outputTokensPerSec: null,
        note: model.note,
      },
    ],
  };
}

const catalog = [
  ...ids.map(fromOpenRouter),
  offline({
    id: "microsoft/mai-code-2",
    name: "MAI Code 2",
    creator: "Microsoft",
    surfaces: ["copilot"],
    note: `Está en la tabla de Copilot (${COPILOT}) y no apareció en OpenRouter con este id.`,
  }),
  offline({
    id: "microsoft/mai-code-2-flash",
    name: "MAI Code 2 Flash",
    creator: "Microsoft",
    surfaces: ["copilot"],
    note: `Está en la tabla de Copilot (${COPILOT}) y no apareció en OpenRouter con este id.`,
  }),
  offline({
    id: "microsoft/mai-code-1.1-flash",
    name: "MAI-Code-1.1-Flash",
    creator: "Microsoft",
    surfaces: ["copilot"],
    note: `Está en la tabla de Copilot (${COPILOT}) y no apareció en OpenRouter con este id.`,
  }),
  offline({
    id: "cursor/composer-2.5",
    name: "Composer 2.5",
    creator: "Cursor",
    surfaces: ["cursor"],
    note: "Modelo propio de Cursor. OpenRouter no lo lista, así que no hay tarifa ni contexto en esta versión.",
  }),
];

writeFileSync(new URL("../src/data/models.json", import.meta.url), `${JSON.stringify(catalog, null, 2)}\n`);
console.log(catalog.length);
