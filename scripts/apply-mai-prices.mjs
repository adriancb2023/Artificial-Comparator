import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);
const SOURCE =
  "https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing";

const prices = {
  "microsoft/mai-code-2": {
    input: 0.5,
    output: 2.5,
    method:
      "Tarifa por millón de tokens en GitHub Copilot. Promoción de 0,50 y 2,50 USD hasta el 17 may 2027. Se factura en créditos de IA, 1 crédito = 0,01 USD. No es OpenRouter.",
  },
  "microsoft/mai-code-2-flash": {
    input: 0.05,
    output: 0.25,
    method:
      "Tarifa por millón de tokens en GitHub Copilot. Promoción de 0,05 y 0,25 USD hasta el 17 may 2027. Se factura en créditos de IA, 1 crédito = 0,01 USD. No es OpenRouter.",
  },
  "microsoft/mai-code-1.1-flash": {
    input: 0.2,
    output: 1.2,
    method:
      "Tarifa por millón de tokens en GitHub Copilot. Se factura en créditos de IA, 1 crédito = 0,01 USD. La ventana de contexto no está publicada. No es OpenRouter.",
  },
};

const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let filled = 0;
for (const model of catalog) {
  const price = prices[model.id];
  if (!price) continue;
  const provider = model.providers.find((item) => item.id === model.referenceProviderId);
  if (!provider || provider.inputUsdPerMillion) continue;
  const measurement = (value) => ({
    value,
    unit: "usd-per-million",
    evidence: "vendor-reported",
    source: SOURCE,
    asOf: "2026-12-08",
    method: price.method,
  });
  provider.inputUsdPerMillion = measurement(price.input);
  provider.outputUsdPerMillion = measurement(price.output);
  provider.name = "GitHub Copilot";
  provider.note = "Tarifa por token de Copilot. OpenRouter no lista este modelo.";
  filled += 1;
}
writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
const status = JSON.parse(readFileSync(statusPath, "utf8"));
status.sources = status.sources.filter((item) => item.id !== "copilot-mai-prices");
status.sources.push({
  id: "copilot-mai-prices",
  url: SOURCE,
  status: "200",
  detail: `Tarifa de Copilot en ${filled} modelos MAI. El contexto de MAI-Code-1.1-Flash no está publicado. El precio 0 de SubQ Free no se sustituye por la tarifa de pago de subq.ai.`,
});
writeFileSync(statusPath, `${JSON.stringify(status, null, 2)}\n`);
console.log({ filled });
