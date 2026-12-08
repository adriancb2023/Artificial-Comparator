import { platformLabel } from "../domain/platforms";
import type { EvidenceKind, Focus, License, Measurement, ModalityIn, ModalityOut, Surface } from "../domain/schema";

const numberFormat = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 4,
});

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function evidenceLabel(kind: EvidenceKind): string {
  switch (kind) {
    case "verified":
      return "verificado";
    case "vendor-reported":
      return "informado";
    case "derived":
      return "calculado";
    case "estimated":
      return "estimado";
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

export function focusLabel(focus: Focus): string {
  switch (focus) {
    case "generation":
      return "Generación";
    case "editing":
      return "Edición";
    case "debugging":
      return "Depuración";
    case "agent":
      return "Agentes";
    default: {
      const exhaustive: never = focus;
      return exhaustive;
    }
  }
}

export function modalityInLabel(modality: ModalityIn): string {
  switch (modality) {
    case "text":
      return "texto";
    case "code":
      return "código";
    case "image":
      return "imagen";
    default: {
      const exhaustive: never = modality;
      return exhaustive;
    }
  }
}

export function modalityOutLabel(modality: ModalityOut): string {
  switch (modality) {
    case "text":
      return "texto";
    case "code":
      return "código";
    case "structured":
      return "estructurada";
    default: {
      const exhaustive: never = modality;
      return exhaustive;
    }
  }
}

export function surfaceLabel(surface: Surface): string {
  return platformLabel(surface);
}

export function licenseLabel(license: License): string {
  switch (license.kind) {
    case "proprietary":
      return "Propietaria";
    case "open-weights":
      return license.spdx === null ? `Pesos abiertos, ${license.name}` : `Pesos abiertos, ${license.spdx}`;
    default: {
      const exhaustive: never = license;
      return exhaustive;
    }
  }
}

export function formatMeasurement(measurement: Measurement | null): string {
  if (measurement === null) {
    return "No publicado";
  }
  const value = formatNumber(measurement.value);
  switch (measurement.unit) {
    case "percent":
      return `${value} %`;
    case "index":
      return value;
    case "usd":
      return `${value} USD`;
    case "usd-per-million":
      return `${value} USD/millón`;
    case "ms":
      return `${value} ms`;
    case "sec":
      return measurement.value >= 60
        ? `${formatNumber(measurement.value / 60)} min`
        : `${value} s`;
    case "tokens":
      return `${value} tokens`;
    case "tokens-per-sec":
      return `${value} tokens/s`;
    default: {
      const exhaustive: never = measurement.unit;
      return exhaustive;
    }
  }
}

export type PublishedKind = "index" | "seconds" | "tokens" | "usd-per-million" | "score";

export function formatPublished(
  value: number,
  kind: PublishedKind,
  scoreUnit: string | null = null,
): string {
  switch (kind) {
    case "index":
      return formatNumber(value);
    case "seconds":
      return `${formatNumber(value)} s`;
    case "tokens":
      return `${formatNumber(value)} tokens`;
    case "usd-per-million":
      return `${formatNumber(value)} USD/millón`;
    case "score":
      return scoreUnit === "percent" ? `${formatNumber(value)} %` : formatNumber(value);
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

export function formatBalance(value: number | null): string {
  if (value === null) {
    return "No publicado";
  }
  return formatNumber(value);
}

export function parseOptionalNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}
