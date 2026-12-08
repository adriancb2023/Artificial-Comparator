import { referenceSheet } from "../domain/official";
import type { Model } from "../domain/schema";
import { Missing } from "./Evidence";
import { formatNumber } from "./format";

export function DuelView(props: {
  models: readonly Model[];
  leftId: string;
  rightId: string;
  onLeft: (id: string) => void;
  onRight: (id: string) => void;
  onSwap: () => void;
}) {
  const left = props.models.find((model) => model.id === props.leftId) ?? props.models[0];
  const right = props.models.find((model) => model.id === props.rightId) ?? props.models[1] ?? props.models[0];
  if (left === undefined || right === undefined) {
    return <p>No hay modelos para el duelo.</p>;
  }
  const leftIq = referenceSheet(left.id)?.intelligence ?? null;
  const rightIq = referenceSheet(right.id)?.intelligence ?? null;

  return (
    <section className="duel">
      <div className="duel-picks">
        <label>
          Modelo A
          <select value={left.id} onChange={(event) => props.onLeft(event.target.value)}>
            {props.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={props.onSwap}>
          Intercambiar
        </button>
        <label>
          Modelo B
          <select value={right.id} onChange={(event) => props.onRight(event.target.value)}>
            {props.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="duel-grid">
        <article>
          <h2>{left.name}</h2>
          <p>Inteligencia {leftIq === null ? <Missing title="El JSON oficial no trae inteligencia en el esfuerzo de referencia." /> : formatNumber(leftIq)}</p>
          <p>La inteligencia sale del JSON oficial, en el esfuerzo de referencia. Las pruebas de código están en la tabla.</p>
        </article>
        <article>
          <h2>{right.name}</h2>
          <p>Inteligencia {rightIq === null ? <Missing title="El JSON oficial no trae inteligencia en el esfuerzo de referencia." /> : formatNumber(rightIq)}</p>
          <p>La inteligencia sale del JSON oficial, en el esfuerzo de referencia. Las pruebas de código están en la tabla.</p>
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
