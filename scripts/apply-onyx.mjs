import { readFileSync, writeFileSync } from "node:fs";

const catalogPath = new URL("../src/data/models.json", import.meta.url);
const statusPath = new URL("../src/data/source-status.json", import.meta.url);
const html = readFileSync(`${process.env.TEMP}/onyx-coding.html`, "utf8");
const marker = 'models\\":[';
const at = html.indexOf(marker);
if (at < 0) throw new Error("La página de Onyx no trae el listado de modelos.");
const raw = html.slice(at + 'models\\":'.length, at + 180000);
const unescaped = raw.replaceAll('\\"', '"').replaceAll("\\\\", "\\");
let depth = 0;
let end = -1;
for (let i = 0; i < unescaped.length; i += 1) {
  const char = unescaped[i];
  if (char === "[") depth += 1;
  else if (char === "]") {
    depth -= 1;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
const models = JSON.parse(unescaped.slice(0, end));
const byName = new Map(models.map((model) => [model.name, model]));

const BENCHES = [
  ["swe_bench_verified", "swe-bench-verified", "SWE-bench Verified", "agent", "verified"],
  ["swe_bench_pro", "swe-bench-pro", "SWE-bench Pro", "agent", "verified"],
  ["humaneval", "humaneval", "HumanEval", "generation", "verified"],
  ["livecode_bench", "livecodebench", "LiveCodeBench", "generation", "verified"],
  ["terminal_bench", "terminal-bench-2-0", "Terminal-Bench 2.0", "debugging", "verified"],
  ["terminal_bench_21", "terminal-bench-2-1", "Terminal-Bench 2.1", "debugging", "verified"],
  ["terminal_bench_40", "terminal-bench-4-0", "Terminal-Bench 4.0", "debugging", "verified"],
  ["deepswe", "deepswe-1.1", "DeepSWE 1.1", "agent", "vendor-reported"],
];

const SOURCE = "https://onyx.app/best-llm-for-coding";
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
let added = 0;
let intelligenceFilled = 0;
const touched = [];

for (const model of catalog) {
  const row = byName.get(model.name);
  if (!row) continue;
  const have = new Set(model.benchmarks.map((item) => item.id));
  let count = 0;
  for (const [field, id, name, focus, evidence] of BENCHES) {
    const value = row.benchmarks?.[field];
    if (typeof value !== "number" || have.has(id)) continue;
    model.benchmarks.push({
      id,
      name,
      focus,
      score: {
        value,
        unit: "percent",
        evidence,
        source: SOURCE,
        asOf: "2026-10-13",
        method:
          evidence === "vendor-reported"
            ? "DeepSWE v1.1, marcado por Onyx como cifra del laboratorio. No sustituye una prueba que ya estaba."
            : "Cifra publicada en el tablero de Onyx. Una celda N/A no se copia, y una prueba que ya teníamos se queda.",
      },
    });
    count += 1;
    added += 1;
  }
  if (model.intelligence == null && typeof row.benchmarks?.aa_intelligence_index === "number") {
    model.intelligence = {
      value: row.benchmarks.aa_intelligence_index,
      unit: "index",
      evidence: "vendor-reported",
      source: SOURCE,
      asOf: "2026-10-13",
      method: "Artificial Analysis Intelligence Index republicado por Onyx. No es un cálculo de esta app.",
    };
    intelligenceFilled += 1;
  }
  if (count > 0) touched.push(`${model.name} +${count}`);
}

writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
const status = JSON.parse(readFileSync(statusPath, "utf8"));
status.sources = status.sources.filter((source) => source.id !== "onyx-coding");
status.sources.push({
  id: "onyx-coding",
  url: SOURCE,
  status: "200",
  detail: `${added} pruebas de código añadidas solo en modelos que ya estaban y solo donde esa prueba faltaba. Inteligencia nueva: ${intelligenceFilled}. Actualizado en Onyx el 2026-10-13. DeepSWE queda informado porque la página lo marca como cifra del laboratorio.`,
});
writeFileSync(statusPath, `${JSON.stringify(status, null, 2)}\n`);
console.log({ models: models.length, added, intelligenceFilled });
console.log(touched.join("\n"));
const unmatched = [...byName.keys()].filter((name) => catalog.some((model) => model.name === name));
console.log("matched names", unmatched.length);
