import statusRaw from "../data/source-status.json?raw";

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

export function Methodology() {
  const status = loadStatus(statusRaw);
  return (
    <section className="prose">
      <h2>Metodología</h2>
      <p>
        Las cifras de la tabla salen de src/data/official y, si el JSON no trae el dato, la celda dice No publicado.
      </p>
      <p>
        La tabla no muestra un coste ni un tiempo de tarea calculados. Esas cifras no entran en la comparación, el duelo, la ficha ni la vista de subagentes. No hay una media de benchmarks ni un índice único de código.
      </p>
      <p>
        Hay una fila por esfuerzo con pageLabel publicado. La celda solo usa lo que ese esfuerzo publica. Si ese esfuerzo no trae el dato, dice No publicado. Una cifra de otro esfuerzo no se copia, tampoco la de un pageLabel vacío. Esos benchmarks no forman una fila.
      </p>
      <p>
        Cada columna de código empareja el nombre publicado: SWE-bench Verified, LiveCodeBench, Terminal-Bench 2.1, SWE-bench Pro en variante full (o sin variante si no hay full; la variante hard no entra), DeepSWE, DeepSWE 1.1 o DeepSWE pass@1, y Terminal-Bench 4.0. Terminal-Bench 4.1 no entra en Terminal difícil; se ve en la ficha de ese mismo esfuerzo. Si la unidad es rate o ratio, el número se muestra tal cual. El TTFT se muestra en segundos.
      </p>
      <p>
        La licencia, el creador y los productos salen del catálogo, por catalogId. El catálogo son los modelos de la tabla de GitHub Copilot del 8 dic 2026, más Composer 2.5 en Cursor. Un coste 0 es una tarifa publicada, no un hueco. Comparar dos filas es mirar la misma columna, por ejemplo Terminal o Ing. software.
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
