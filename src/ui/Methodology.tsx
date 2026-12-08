import statusRaw from "../data/source-status.json?raw";
import { STANDARD_TASK, taskCostUsd } from "../domain/metrics";
import type { Measurement } from "../domain/schema";
import { formatNumber } from "./format";

type SourceStatus = {
  syncedAt: string;
  sources: { id: string; url: string; status: string; detail: string }[];
};

function isSourceStatus(value: unknown): value is SourceStatus {
  if (typeof value !== "object" || value === null) return false;
  if (!("syncedAt" in value) || !("sources" in value)) return false;
  return typeof value.syncedAt === "string" && Array.isArray(value.sources);
}

function loadStatus(text: string): SourceStatus {
  const value: unknown = JSON.parse(text);
  return isSourceStatus(value) ? value : { syncedAt: "", sources: [] };
}

function examplePrice(value: number): Measurement {
  return {
    value,
    unit: "usd-per-million",
    evidence: "estimated",
    source: "derived:formula-example",
    asOf: "2026-12-08",
    method: "Precio de ejemplo. No es una tarifa del catálogo.",
  };
}

export function Methodology() {
  const status = loadStatus(statusRaw);
  const exampleCost = taskCostUsd({
    inputUsdPerMillion: examplePrice(5),
    outputUsdPerMillion: examplePrice(25),
  });
  return (
    <section className="prose">
      <h2>Metodología</h2>
      <p>Cada cifra del catálogo lleva una etiqueta.</p>
      <ul>
        <li>Verificado. Un tablero de un tercero publica el número.</li>
        <li>Informado. Lo publica OpenRouter o la ficha del modelo.</li>
        <li>Calculado. El coste y el tiempo de la tarea salen de la tarifa y de la velocidad publicadas. No hay una media de benchmarks.</li>
        <li>Una cifra que la fuente marca como estimated no entra. Esa celda se queda en No publicado.</li>
      </ul>
      <p>
        La tarea fija cuenta {formatNumber(STANDARD_TASK.inputTokens)} tokens de entrada y{" "}
        {formatNumber(STANDARD_TASK.outputTokens)} de salida. Es una edición con contexto de archivos en el prompt y un parche corto en la respuesta. No incluye tokens de razonamiento.
      </p>
      <p>
        El coste es la entrada por su precio más la salida por el suyo. Con 5 USD y 25 USD por millón, la tarea sale a {formatNumber(exampleCost.value)} USD. Ese ejemplo no es un modelo del catálogo.
      </p>
      <p>
        El tiempo es el TTFT en segundos más {formatNumber(STANDARD_TASK.outputTokens)} dividido por los tokens de salida por segundo. Si falta el TTFT o la velocidad, la celda dice No publicado.
      </p>
      <p>
        Cada columna de código es una prueba sola. Entra una cifra de VALS, del tablero oficial de Terminal-Bench, del JSON oficial de SWE-bench, del tablero SWE-bench Pro de Scale o del JSON oficial de DeepSWE. Una ficha del laboratorio, Onyx o un blog no rellena esa columna. Si esa prueba publica varios esfuerzos, la celda muestra el más alto que completó todas las tareas, y la ficha lista el resto. Las cifras de otra web o de otro arnés quedan en el fichero de contraste y no entran en la celda.
      </p>
      <p>
        El coste, el tiempo y el TTFT de la fila usan solo el proveedor marcado como referencia. El detalle lista el resto de ofertas.
      </p>
      <p>
        El catálogo son los modelos de la tabla de GitHub Copilot del 8 dic 2026, más Composer 2.5 en Cursor. El precio y el contexto salen de la API de OpenRouter en esa fecha. Es la tarifa del proveedor principal de OpenRouter, no la cuota de Copilot, Cursor ni Claude.
      </p>
      <p>
        No hay un índice único de código. Comparar dos modelos es mirar la misma columna, por ejemplo Terminal o Ing. software.
      </p>
      <p>
        La inteligencia, cuando existe, es el intelligence_index de esa misma respuesta. OpenCode Zen y OpenCode Go salen del catálogo de OpenCode cruzado con estos ids. OpenCode Free es el grupo Free del selector, con tarifa 0 en la API de modelos. Codex marca el modelo Codex y la familia GPT-6. Cursor marca Grok 4.5, 4.6, 4.7 y Composer 2.5.
      </p>
      <h2>Fuentes sincronizadas el {status.syncedAt}</h2>
      <ul>
        {status.sources.map((source) => (
          <li key={source.id}>
            <a href={source.url}>{source.id}</a> ({source.status}). {source.detail}
          </li>
        ))}
      </ul>
      <p>Si una página no publicó el dato, la celda dice No publicado. Un coste 0 es una tarifa publicada, no un hueco.</p>
    </section>
  );
}
