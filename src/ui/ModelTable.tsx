import { CODING_CATEGORIES, independentBenchmark } from "../domain/coding-categories";
import { headline } from "../domain/metrics";
import type { SortDirection, SortKey } from "../domain/query";
import type { Model } from "../domain/schema";
import { Evidence, Missing } from "./Evidence";
import { formatMeasurement, formatNumber, licenseLabel, surfaceLabel } from "./format";

const COLUMNS: { key: SortKey | null; label: string; title?: string }[] = [
  { key: null, label: "Elegir" },
  { key: "name", label: "Modelo" },
  ...CODING_CATEGORIES.map((category) => ({
    key: category.sort,
    label: category.label,
    title: category.title,
  })),
  { key: "intelligence", label: "Inteligencia" },
  { key: "cost", label: "Coste/tarea" },
  { key: "duration", label: "Tiempo/tarea" },
  { key: "ttft", label: "TTFT" },
  { key: "context", label: "Contexto" },
  { key: "license", label: "Licencia" },
  { key: "creator", label: "Creador" },
];

export function ModelTable(props: {
  models: readonly Model[];
  selectedIds: readonly string[];
  detailId: string | null;
  task: { inputTokens: number; outputTokens: number };
  sort: SortKey;
  direction: SortDirection;
  onSort: (key: SortKey) => void;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDuel: (id: string) => void;
  onAssign: (id: string) => void;
}) {
  const costs = props.models
    .map((model) => headline(model, props.task).cost?.value)
    .filter((value): value is number => value !== undefined && value > 0);
  const cheapest = costs.length === 0 ? 0 : Math.min(...costs);
  const dearest = costs.length === 0 ? 0 : Math.max(...costs);

  function costClass(value: number): string {
    if (value <= 0 || dearest === cheapest) return "cost-low";
    const place = (value - cheapest) / (dearest - cheapest);
    if (place < 0.34) return "cost-low";
    if (place < 0.67) return "cost-mid";
    return "cost-high";
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const key = column.key;
              const active = key !== null && key === props.sort;
              const ascending = props.direction === "asc";
              return (
                <th
                  key={column.label}
                  scope="col"
                  aria-sort={key === null ? undefined : active ? (ascending ? "ascending" : "descending") : "none"}
                >
                  {key === null ? (
                    column.label
                  ) : (
                    <button
                      type="button"
                      className={active ? "sort sort-active" : "sort"}
                      onClick={() => props.onSort(key)}
                      title={
                        active
                          ? `${column.title ?? column.label}. Pulsa para invertir el orden.`
                          : (column.title ?? "Pulsa para ordenar por esta columna.")
                      }
                    >
                      {column.label}
                      {active ? <span aria-hidden="true">{ascending ? "↑" : "↓"}</span> : null}
                    </button>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {props.models.map((model) => {
            const metrics = headline(model, props.task);
            const selected = props.selectedIds.includes(model.id);
            return (
              <tr key={model.id} className={props.detailId === model.id ? "row-open" : undefined}>
                <td>
                  <input
                    type="checkbox"
                    checked={selected}
                    aria-label={`Seleccionar ${model.name}`}
                    onChange={() => props.onToggle(model.id)}
                  />
                </td>
                <td>
                  <button type="button" className="link" onClick={() => props.onOpen(model.id)}>
                    {model.name}
                  </button>
                  <span className="meta">{model.surfaces.map(surfaceLabel).join(", ")}</span>
                  <span className="row-actions">
                    <button type="button" onClick={() => props.onDuel(model.id)}>
                      Duelo
                    </button>
                    <button type="button" onClick={() => props.onAssign(model.id)}>
                      Subagente
                    </button>
                  </span>
                </td>
                {CODING_CATEGORIES.map((category) => {
                  const benchmark = independentBenchmark(model, category.benchmarkId);
                  return (
                    <td key={category.benchmarkId} className="num" title={category.title}>
                      {benchmark === undefined ? (
                        <Missing title={`${category.title} No hay una medición de VALS, Terminal-Bench, SWE-bench o DeepSWE para este modelo.`} />
                      ) : (
                        <>
                          <span className="coding-value">{formatNumber(benchmark.score.value)}</span>
                          {benchmark.effort ? <span className="meta">{benchmark.effort}</span> : null}
                          <Evidence kind={benchmark.score.evidence} />
                        </>
                      )}
                    </td>
                  );
                })}
                <td className="num metric-intel">
                  {model.intelligence === null ? (
                    <Missing title="OpenRouter no trae intelligence_index para este modelo." />
                  ) : (
                    <>
                      {formatMeasurement(model.intelligence)}
                      <Evidence kind={model.intelligence.evidence} />
                    </>
                  )}
                </td>
                <td className={metrics.cost === null ? "num" : `num ${costClass(metrics.cost.value)}`}>
                  {metrics.cost === null ? <Missing /> : (
                    <>
                      {formatMeasurement(metrics.cost)}
                      <Evidence kind={metrics.cost.evidence} />
                    </>
                  )}
                </td>
                <td className={metrics.duration === null ? "num" : "num metric-time"}>
                  {metrics.duration === null ? (
                    <Missing title="Hace falta el p50 de latencia y el de velocidad de la ruta de OpenRouter. Si esa API no mide el modelo, la celda se queda vacía." />
                  ) : (
                    <>
                      {formatMeasurement(metrics.duration)}
                      <Evidence kind={metrics.duration.evidence} />
                    </>
                  )}
                </td>
                <td className={metrics.provider.ttftMs === null ? "num" : "num metric-ttft"} title={metrics.provider.ttftMs?.method}>
                  {metrics.provider.ttftMs === null ? (
                    <Missing title="La API de OpenRouter no trae p50 de latencia para la ruta por defecto de este modelo." />
                  ) : (
                    <>
                      {formatMeasurement(metrics.provider.ttftMs)}
                      <Evidence kind={metrics.provider.ttftMs.evidence} />
                    </>
                  )}
                </td>
                <td className="num">
                  {model.contextTokens === null ? <Missing /> : (
                    <>
                      {formatMeasurement(model.contextTokens)}
                      <Evidence kind={model.contextTokens.evidence} />
                    </>
                  )}
                </td>
                <td>{licenseLabel(model.license)}</td>
                <td>{model.creator}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
