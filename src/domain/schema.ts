import { z } from "zod";

export const evidenceKindSchema = z.enum([
  "verified",
  "vendor-reported",
  "derived",
  "estimated",
]);

const intervalSchema = z
  .object({
    low: z.number().finite(),
    high: z.number().finite(),
  })
  .strict();

function measurementSchema<U extends z.ZodTypeAny>(unit: U) {
  return z
    .object({
      value: z.number().finite().nonnegative(),
      unit,
      evidence: evidenceKindSchema,
      source: z.string().min(1),
      asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      method: z.string().min(1).optional(),
      interval: intervalSchema.optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
      if (data.interval && data.interval.low > data.interval.high) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El intervalo está invertido",
          path: ["interval"],
        });
      }
      if (
        data.interval &&
        (data.value < data.interval.low || data.value > data.interval.high)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El valor cae fuera del intervalo",
          path: ["value"],
        });
      }
    });
}

const percentMeasurement = measurementSchema(z.literal("percent"));
const indexMeasurement = measurementSchema(z.literal("index"));
const usdPerMillionMeasurement = measurementSchema(z.literal("usd-per-million"));
const msMeasurement = measurementSchema(z.literal("ms"));
const tokensMeasurement = measurementSchema(z.literal("tokens"));
const tokensPerSecMeasurement = measurementSchema(z.literal("tokens-per-sec"));

export const focusSchema = z.enum([
  "generation",
  "editing",
  "debugging",
  "agent",
]);

export const modalityInSchema = z.enum(["text", "code", "image"]);
export const modalityOutSchema = z.enum(["text", "code", "structured"]);
export const surfaceSchema = z.enum([
  "copilot",
  "cursor",
  "codex",
  "antigravity",
  "gemini",
  "claude",
  "gpt",
  "opencode-free",
  "opencode-go",
  "opencode-zen",
]);

const effortSchema = z.enum(["low", "medium", "high", "xhigh", "max"]);

const benchmarkSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    focus: focusSchema,
    effort: effortSchema.optional(),
    column: z.boolean().optional(),
    score: z.union([percentMeasurement, indexMeasurement]),
  })
  .strict();

const providerSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    inputUsdPerMillion: usdPerMillionMeasurement.nullable(),
    outputUsdPerMillion: usdPerMillionMeasurement.nullable(),
    ttftMs: msMeasurement.nullable(),
    outputTokensPerSec: tokensPerSecMeasurement.nullable(),
    note: z.string().min(1).nullable(),
  })
  .strict();

const proprietaryLicense = z
  .object({
    kind: z.literal("proprietary"),
    name: z.string().min(1),
  })
  .strict();

const openWeightsLicense = z
  .object({
    kind: z.literal("open-weights"),
    name: z.string().min(1),
    spdx: z.string().min(1).nullable(),
  })
  .strict();

function uniqueItems(
  values: readonly string[],
  ctx: z.RefinementCtx,
  path: (index: number) => (string | number)[],
  message: string,
) {
  const seen = new Set<string>();
  values.forEach((value, index) => {
    if (seen.has(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message,
        path: path(index),
      });
    }
    seen.add(value);
  });
}

export const modelSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    creator: z.string().min(1),
    surfaces: z.array(surfaceSchema).min(1),
    license: z.discriminatedUnion("kind", [
      proprietaryLicense,
      openWeightsLicense,
    ]),
    contextTokens: tokensMeasurement.nullable(),
    inputModalities: z.array(modalityInSchema).min(1),
    outputModalities: z.array(modalityOutSchema).min(1),
    intelligence: indexMeasurement.nullable(),
    benchmarks: z.array(benchmarkSchema),
    referenceProviderId: z.string().min(1),
    providers: z.array(providerSchema).min(1),
  })
  .strict()
  .superRefine((model, ctx) => {
    uniqueItems(
      model.surfaces,
      ctx,
      (index) => ["surfaces", index],
      "Producto repetido",
    );
    if (!model.inputModalities.includes("text")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La entrada incluye texto",
        path: ["inputModalities"],
      });
    }
    if (!model.outputModalities.includes("text")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La salida incluye texto",
        path: ["outputModalities"],
      });
    }
    uniqueItems(
      model.inputModalities,
      ctx,
      (index) => ["inputModalities", index],
      "Modalidad de entrada repetida",
    );
    uniqueItems(
      model.outputModalities,
      ctx,
      (index) => ["outputModalities", index],
      "Modalidad de salida repetida",
    );
    uniqueItems(
      model.providers.map((provider) => provider.id),
      ctx,
      (index) => ["providers", index, "id"],
      "Proveedor repetido",
    );
    const reference = model.providers.find(
      (provider) => provider.id === model.referenceProviderId,
    );
    if (reference === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "referenceProviderId no coincide con ningún proveedor",
        path: ["referenceProviderId"],
      });
    }
  });

export const catalogSchema = z.array(modelSchema).min(1).superRefine((models, ctx) => {
  uniqueItems(
    models.map((model) => model.id),
    ctx,
    (index) => [index, "id"],
    "Id de modelo repetido",
  );
});

export type EvidenceKind = z.infer<typeof evidenceKindSchema>;
export type Focus = z.infer<typeof focusSchema>;
export type ModalityIn = z.infer<typeof modalityInSchema>;
export type ModalityOut = z.infer<typeof modalityOutSchema>;
export type Surface = z.infer<typeof surfaceSchema>;
export type Benchmark = z.infer<typeof benchmarkSchema>;
export type Provider = z.infer<typeof providerSchema>;
export type License = z.infer<typeof modelSchema>["license"];
export type Model = z.infer<typeof modelSchema>;
export type Catalog = z.infer<typeof catalogSchema>;

export type Unit =
  | "percent"
  | "index"
  | "usd"
  | "usd-per-million"
  | "ms"
  | "tokens"
  | "tokens-per-sec"
  | "sec";

export type Measurement = {
  value: number;
  unit: Unit;
  evidence: EvidenceKind;
  source: string;
  asOf: string;
  method?: string;
  interval?: { low: number; high: number };
};
