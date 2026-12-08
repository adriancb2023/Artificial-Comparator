import type { CatalogRow } from "../domain/query";
import { Missing } from "./Evidence";
import { formatNumber } from "./format";

function rowLabel(row: CatalogRow): string {
  return row.effortLabel === null ? row.model.name : `${row.model.name} · ${row.effortLabel}`;
}

function intelligenceOf(row: CatalogRow): number | null {
  if (row.effort !== null) {
    return row.effort.intelligence;
  }
  return row.model.intelligence?.value ?? null;
}

export function DuelView(props: {
  rows: readonly CatalogRow[];
  leftId: string;
  rightId: string;
  onLeft: (id: string) => void;
  onRight: (id: string) => void;
  onSwap: () => void;
}) {
  const left = props.rows.find((row) => row.id === props.leftId) ?? props.rows[0];
  const right = props.rows.find((row) => row.id === props.rightId) ?? props.rows[1] ?? props.rows[0];
  if (left === undefined || right === undefined) {
    return <p>No hay esfuerzos para el duelo.</p>;
  }
  const leftIq = intelligenceOf(left);
  const rightIq = intelligenceOf(right);

  return (
    <section className="duel">
      <div className="duel-picks">
        <label>
          Esfuerzo A
          <select value={left.id} onChange={(event) => props.onLeft(event.target.value)}>
            {props.rows.map((row) => (
              <option key={row.id} value={row.id}>
                {rowLabel(row)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={props.onSwap}>
          Intercambiar
        </button>
        <label>
          Esfuerzo B
          <select value={right.id} onChange={(event) => props.onRight(event.target.value)}>
            {props.rows.map((row) => (
              <option key={row.id} value={row.id}>
                {rowLabel(row)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="duel-grid">
        <article>
          <h2>{left.model.name}</h2>
          {left.effortLabel ? <p className="meta">{left.effortLabel}</p> : null}
          <p>
            Inteligencia{" "}
            {leftIq === null ? (
              <Missing title="Este esfuerzo no publica inteligencia." />
            ) : (
              formatNumber(leftIq)
            )}
          </p>
          <p>La inteligencia es la que publica este esfuerzo. Las pruebas de código están en la tabla.</p>
        </article>
        <article>
          <h2>{right.model.name}</h2>
          {right.effortLabel ? <p className="meta">{right.effortLabel}</p> : null}
          <p>
            Inteligencia{" "}
            {rightIq === null ? (
              <Missing title="Este esfuerzo no publica inteligencia." />
            ) : (
              formatNumber(rightIq)
            )}
          </p>
          <p>La inteligencia es la que publica este esfuerzo. Las pruebas de código están en la tabla.</p>
        </article>
      </div>
      <div className="panel">
        <h2>Veredicto</h2>
        <p>El duelo no resume las pruebas de código en un solo número. Esa comparación está en las columnas del catálogo.</p>
        <p>Para planificar, usa el de mayor inteligencia.</p>
      </div>
    </section>
  );
}
