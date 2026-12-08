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
        Cada columna de código usa el nombre publicado de la prueba. Si varios esfuerzos traen esa prueba, la celda muestra la cifra del pageLabel más alto, en el orden max, xhigh, high, medium, low. No se elige la cifra más alta. Terminal-Bench 4.1 no entra en Terminal difícil. La variante hard de SWE-bench Pro no entra en Ing. difícil. Esas filas se quedan en la ficha. Si la unidad es rate o ratio, el número se muestra tal cual.
      </p>
      <p>
        Inteligencia, TTFT, contexto y las tarifas de entrada y de salida salen del mismo esfuerzo: el pageLabel más alto que publica al menos uno de esos datos. Si ese esfuerzo no trae inteligencia, la celda queda en No publicado aunque otro esfuerzo sí la publique. El TTFT se muestra en segundos. La ficha lista cada esfuerzo con lo que publica.
      </p>
      <p>
        La licencia, el creador y los productos salen del catálogo. El catálogo son los modelos de la tabla de GitHub Copilot del 8 dic 2026, más Composer 2.5 en Cursor. Un coste 0 es una tarifa publicada, no un hueco. Comparar dos modelos es mirar la misma columna, por ejemplo Terminal o Ing. software.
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
