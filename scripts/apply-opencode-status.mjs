import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);
const SOURCE = "https://opencode.ai/status/api/status";
const live = {
  "opencode/hy4-flash-free": [4076, 206],
  "opencode/mimo-v2.6-flash-free": [2832, 44],
  "opencode/seaglass-alpha-free": [4153, 92],
  "opencode/subq-savant-1.4-free": [13918, 141],
};

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let filled = 0;
for (const model of catalog) {
  const pair = live[model.id];
  if (!pair) continue;
  const provider = model.providers.find((item) => item.id === model.referenceProviderId);
  if (!provider || provider.ttftMs) continue;
  const [ttft, tps] = pair;
  const base = {
    evidence: "vendor-reported",
    source: SOURCE,
    asOf: "2026-12-08",
  };
  provider.ttftMs = {
    value: ttft,
    unit: "ms",
    ...base,
    method: "ttft del servicio Free de OpenCode, leído en su API de estado. No es la API del creador.",
  };
  provider.outputTokensPerSec = {
    value: tps,
    unit: "tokens-per-sec",
    ...base,
    method: "Tokens por segundo del servicio Free de OpenCode, leídos en su API de estado.",
  };
  filled += 1;
}
writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
const status = JSON.parse(readFileSync(statusPath, "utf8"));
status.sources = status.sources.filter((item) => item.id !== "opencode-status");
status.sources.push({
  id: "opencode-status",
  url: SOURCE,
  status: "200",
  detail: `TTFT y velocidad del propio host Free en ${filled} modelos (Hy4, MiMo, Seaglass, SubQ). Un gemelo del creador en OpenRouter no se copia. Tinsel, Tidepool, Iceman, Flint, Nemotron Lightning, MAI y Composer no salen en ese estado.`,
});
writeFileSync(statusPath, `${JSON.stringify(status, null, 2)}\n`);
console.log({ filled });
