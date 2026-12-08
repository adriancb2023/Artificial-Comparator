import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "https://opencode.ai/zen/v1/models";
const AS_OF = "2026-12-08";

function model(entry) {
  const input = ["text", "code"];
  if (entry.image) input.push("image");
  const output = ["text", "code"];
  if (entry.structured) output.push("structured");
  return {
    id: entry.id,
    name: entry.name,
    creator: entry.creator,
    surfaces: ["opencode-free"],
    license: entry.open
      ? { kind: "open-weights", name: "Pesos abiertos", spdx: null }
      : { kind: "proprietary", name: "Propietaria" },
    contextTokens:
      entry.context === null
        ? null
        : {
            value: entry.context,
            unit: "tokens",
            evidence: "vendor-reported",
            source: SOURCE,
            asOf: AS_OF,
            method: "limit.context del catálogo de modelos de OpenCode.",
          },
    inputModalities: input,
    outputModalities: output,
    intelligence: null,
    benchmarks: [],
    referenceProviderId: "opencode-free",
    providers: [
      {
        id: "opencode-free",
        name: "OpenCode Free",
        inputUsdPerMillion: {
          value: 0,
          unit: "usd-per-million",
          evidence: "vendor-reported",
          source: SOURCE,
          asOf: AS_OF,
          method: entry.priceMethod,
        },
        outputUsdPerMillion: {
          value: 0,
          unit: "usd-per-million",
          evidence: "vendor-reported",
          source: SOURCE,
          asOf: AS_OF,
          method: entry.priceMethod,
        },
        ttftMs: null,
        outputTokensPerSec: null,
        note: entry.note,
      },
    ],
  };
}

const published =
  "cost.text.input.price y cost.text.output.price son 0 en el catálogo Free de OpenCode.";
const picker =
  "Está en el grupo Free del selector de OpenCode el 2026-12-08. La API de modelos leída ese día no traía este id, así que el contexto no se publica. El coste 0 es el del grupo Free.";

const extra = [
  model({
    id: "opencode/subq-savant-1.4-free",
    name: "SubQ Savant 1.4 Free",
    creator: "Subquadratic",
    open: false,
    image: true,
    structured: true,
    context: 4194304,
    priceMethod: published,
    note: "Entrada de texto e imagen. Salida estructurada. Contexto de 4.194.304 tokens.",
  }),
  model({
    id: "opencode/tinsel-alpha-free",
    name: "Tinsel Alpha Free",
    creator: "OpenCode",
    open: false,
    image: true,
    structured: true,
    context: 1048576,
    priceMethod: published,
    note: "Modelo stealth del grupo Free. Acepta imagen.",
  }),
  model({
    id: "opencode/seaglass-alpha-free",
    name: "Seaglass Alpha Free",
    creator: "OpenCode",
    open: false,
    image: false,
    structured: false,
    context: 1048576,
    priceMethod: published,
    note: "Modelo stealth del grupo Free.",
  }),
  model({
    id: "opencode/tidepool-alpha-free",
    name: "Tidepool Alpha Free",
    creator: "OpenCode",
    open: false,
    image: false,
    structured: false,
    context: null,
    priceMethod: picker,
    note: picker,
  }),
  model({
    id: "opencode/hy4-flash-free",
    name: "Hy4 flash Free",
    creator: "Tencent",
    open: true,
    image: true,
    structured: false,
    context: 1048576,
    priceMethod: published,
    note: "Acepta imagen. Contexto de 1.048.576 tokens.",
  }),
  model({
    id: "opencode/iceman-free",
    name: "Iceman Free",
    creator: "OpenCode",
    open: false,
    image: false,
    structured: false,
    context: 262144,
    priceMethod: published,
    note: "Modelo stealth del grupo Free.",
  }),
  model({
    id: "opencode/flint-40b-free",
    name: "Flint 40B Free",
    creator: "Recursive",
    open: true,
    image: false,
    structured: true,
    context: 262144,
    priceMethod: published,
    note: "Pesos abiertos. Salida estructurada.",
  }),
  model({
    id: "opencode/mimo-v2.6-flash-free",
    name: "MiMo-V2.6-Flash Free",
    creator: "Xiaomi",
    open: true,
    image: true,
    structured: false,
    context: 200000,
    priceMethod: published,
    note: "Acepta imagen.",
  }),
  model({
    id: "opencode/nemotron-3.5-lightning-free",
    name: "Nemotron 3.5 Lightning Free",
    creator: "NVIDIA",
    open: true,
    image: false,
    structured: true,
    context: 262144,
    priceMethod: published,
    note: "Pesos abiertos. Salida estructurada.",
  }),
];

const path = new URL("../src/data/models.json", import.meta.url);
const catalog = JSON.parse(readFileSync(path, "utf8"));
const ids = new Set(catalog.map((item) => item.id));
for (const item of extra) {
  if (!ids.has(item.id)) catalog.push(item);
}
writeFileSync(path, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(catalog.length);
