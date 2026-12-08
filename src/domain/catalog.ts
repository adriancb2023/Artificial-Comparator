import modelsRaw from "../data/models.json?raw";
import { catalogSchema, type Catalog } from "./schema";

export function parseCatalog(input: unknown): Catalog {
  const parsed = catalogSchema.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Catálogo inválido\n${details}`);
  }
  return parsed.data;
}

function parseJson(text: string): unknown {
  const value: unknown = JSON.parse(text);
  return value;
}

export function loadCatalog(): Catalog {
  return parseCatalog(parseJson(modelsRaw));
}

export const catalog = loadCatalog();
