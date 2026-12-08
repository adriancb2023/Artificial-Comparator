import { CODING_CATEGORIES } from "../domain/coding-categories";
import { codingInEffort } from "../domain/official";
import type { CatalogRow, SortDirection, SortKey } from "../domain/query";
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
  { key: "intelligence", label: "Inteligencia", title: "Inteligencia que publica este esfuerzo." },
  { key: "ttft", label: "TTFT", title: "TTFT que publica este esfuerzo, en segundos." },
  { key: "context", label: "Contexto", title: "Contexto que publica este esfuerzo." },
  { key: "inputPrice", label: "Entrada", title: "Tarifa de entrada que publica este esfuerzo, USD por millón." },
  { key: "outputPrice", label: "Salida", title: "Tarifa de salida que publica este esfuerzo, USD por millón." },
  { key: "license", label: "Licencia" },
  { key: "creator", label: "Creador" },
];

function rowTitle(row: CatalogRow): string {
  return row.effortLabel === null ? row.model.name : `${row.model.name}, ${row.effortLabel}`;
}

export function ModelTable(props: {
  rows: readonly CatalogRow[];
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
          {props.rows.map((row) => {
            const effort = row.effort;
            const selected = props.selectedIds.includes(row.id);
            const title = rowTitle(row);
            return (
              <tr key={row.id} className={props.detailId === row.id ? "row-open" : undefined}>
                <td>
                  <input
                    type="checkbox"
                    checked={selected}
                    aria-label={`Seleccionar ${title}`}
                    onChange={() => props.onToggle(row.id)}
                  />
                </td>
                <td>
                  <button type="button" className="link" onClick={() => props.onOpen(row.id)}>
                    {row.model.name}
                    {row.effortLabel ? <span className="meta">{row.effortLabel}</span> : null}
                  </button>
                  <span className="meta">{row.model.surfaces.map(surfaceLabel).join(", ")}</span>
                  <span className="row-actions">
                    <button type="button" onClick={() => props.onDuel(row.id)}>
                      Duelo
                    </button>
                    <button type="button" onClick={() => props.onAssign(row.model.id)}>
                      Subagente
                    </button>
                  </span>
                </td>
                {CODING_CATEGORIES.map((category) => {
                  const published = effort === null ? null : codingInEffort(effort, category.sort);
                  return (
                    <td key={category.sort} className="num" title={category.title}>
                      <PublishedFigure
                        value={published?.score ?? null}
                        kind="score"
                        scoreUnit={published?.unit ?? null}
                        prominent
                      />
                    </td>
                  );
                })}
                <td className={effort === null || effort.intelligence === null ? "num" : "num metric-intel"}>
                  <PublishedFigure value={effort?.intelligence ?? null} kind="index" />
                </td>
                <td className={effort === null || effort.ttftSeconds === null ? "num" : "num metric-ttft"}>
                  <PublishedFigure value={effort?.ttftSeconds ?? null} kind="seconds" />
                </td>
                <td className="num">
                  <PublishedFigure value={effort?.contextTokens ?? null} kind="tokens" />
                </td>
                <td className="num">
                  <PublishedFigure value={effort?.inputUsdPerMillion ?? null} kind="usd-per-million" />
                </td>
                <td className="num">
                  <PublishedFigure value={effort?.outputUsdPerMillion ?? null} kind="usd-per-million" />
                </td>
                <td>{licenseLabel(row.model.license)}</td>
                <td>{row.model.creator}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
