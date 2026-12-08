import { readFileSync, writeFileSync } from "node:fs";

function keys(path) {
  const found = new Set();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.trim().match(/canonical_id: (.+)$/);
    if (!match) continue;
    const tail = match[1].trim().split("/").slice(1).join("/");
    found.add(tail.trim().replace(/\./g, "-").toLowerCase());
  }
  return found;
}

const zen = keys(process.argv[2]);
const go = keys(process.argv[3]);
const catalog = JSON.parse(readFileSync(new URL("../src/data/models.json", import.meta.url), "utf8"));

function keyOf(id) {
  return id.split("/").slice(1).join("/").replace(/\./g, "-").toLowerCase();
}

for (const model of catalog) {
  const surfaces = model.surfaces.filter((surface) => surface !== "opencode");
  const key = keyOf(model.id);
  if (zen.has(key)) surfaces.push("opencode-zen");
  if (go.has(key)) surfaces.push("opencode-go");
  if (key === "gemini-4-hydrogen") surfaces.push("antigravity");
  model.surfaces = [...new Set(surfaces)];
}

writeFileSync(new URL("../src/data/models.json", import.meta.url), `${JSON.stringify(catalog, null, 2)}\n`);
const counts = {};
for (const model of catalog) {
  for (const surface of model.surfaces) counts[surface] = (counts[surface] ?? 0) + 1;
}
console.log(counts);
