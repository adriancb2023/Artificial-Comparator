import { CODING_CATEGORIES } from "../domain/coding-categories";
import { codingPublished, referenceSheet } from "../domain/official";
import type { SortDirection, SortKey } from "../domain/query";
import type { Model } from "../domain/schema";
import { licenseLabel, surfaceLabel } from "./format";
import { PublishedFigure } from "./Published";

const COLUMNS: { key: SortKey | null; label: string; title?: string }[] = [
  { key: null, label: "Elegir" },
  { key: "name", label: "Modelo" },
  ...CODING_CATEGORIES.map((category) => ({
    key: category.sort,
    label: category.label,
    title: category.title,
  })),
  { key: "intelligence", label: "Inteligencia", title: "Inteligencia del esfuerzo de referencia del JSON oficial." },
  { key: "ttft", label: "TTFT", title: "TTFT publicado, en segundos." },
  { key: "context", label: "Contexto", title: "Contexto publicado del esfuerzo de referencia." },
  { key: "inputPrice", label: "Entrada", title: "Tarifa de entrada publicada, USD por millón." },
  { key: "outputPrice", label: "Salida", title: "Tarifa de salida publicada, USD por millón." },
  { key: "license", label: "Licencia" },
  { key: "creator", label: "Creador" },
];

export function ModelTable(props: {
  models: readonly Model[];
  selectedIds: readonly string[];
  detailId: string | null;
  sort: SortKey;
  direction: SortDirection;
  onSort: (key: SortKey) => void;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onDuel: (id: string) => void;
  onAssign: (id: string) => void;
}) {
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
            const sheet = referenceSheet(model.id);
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
                  const published = codingPublished(model.id, category.sort);
                  return (
                    <td key={category.sort} className="num" title={category.title}>
                      <PublishedFigure
                        value={published?.score ?? null}
                        kind="score"
                        scoreUnit={published?.unit ?? null}
                        effort={published?.pageLabel ?? null}
                        prominent
                      />
                    </td>
                  );
                })}
                <td className={sheet?.intelligence === null || sheet === null ? "num" : "num metric-intel"}>
                  <PublishedFigure
                    value={sheet?.intelligence ?? null}
                    kind="index"
                    effort={sheet?.pageLabel ?? null}
                  />
                </td>
                <td className={sheet?.ttftSeconds === null || sheet === null ? "num" : "num metric-ttft"}>
                  <PublishedFigure
                    value={sheet?.ttftSeconds ?? null}
                    kind="seconds"
                    effort={sheet?.pageLabel ?? null}
                  />
                </td>
                <td className="num">
                  <PublishedFigure
                    value={sheet?.contextTokens ?? null}
                    kind="tokens"
                    effort={sheet?.pageLabel ?? null}
                  />
                </td>
                <td className="num">
                  <PublishedFigure
                    value={sheet?.inputUsdPerMillion ?? null}
                    kind="usd-per-million"
                    effort={sheet?.pageLabel ?? null}
                  />
                </td>
                <td className="num">
                  <PublishedFigure
                    value={sheet?.outputUsdPerMillion ?? null}
                    kind="usd-per-million"
                    effort={sheet?.pageLabel ?? null}
                  />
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
