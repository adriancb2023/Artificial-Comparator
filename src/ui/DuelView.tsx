import { headline } from "../domain/metrics";
import { percentCheaper, pricePerTask } from "../domain/flow";
import type { Model } from "../domain/schema";
import type { TaskProfile } from "../domain/tasks";
import { Missing } from "./Evidence";
import { formatNumber } from "./format";

export function DuelView(props: {
  models: readonly Model[];
  leftId: string;
  rightId: string;
  task: TaskProfile;
  onLeft: (id: string) => void;
  onRight: (id: string) => void;
  onSwap: () => void;
}) {
  const left = props.models.find((model) => model.id === props.leftId) ?? props.models[0];
  const right = props.models.find((model) => model.id === props.rightId) ?? props.models[1] ?? props.models[0];
  if (left === undefined || right === undefined) {
    return <p>No hay modelos para el duelo.</p>;
  }
  const leftCost = pricePerTask(left, props.task.inputTokens, props.task.outputTokens);
  const rightCost = pricePerTask(right, props.task.inputTokens, props.task.outputTokens);
  const cheaper =
    leftCost !== null && rightCost !== null ? percentCheaper(leftCost, rightCost) : null;
  const leftIq = left.intelligence?.value ?? null;
  const rightIq = right.intelligence?.value ?? null;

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
          <Metric label="Coste de la tarea" value={leftCost} />
          <p>Inteligencia {leftIq === null ? <Missing title="OpenRouter no trajo intelligence_index." /> : formatNumber(leftIq)}</p>
          <p>Las pruebas de código están en el catálogo, cada una en su columna.</p>
        </article>
        <article>
          <h2>{right.name}</h2>
          <Metric label="Coste de la tarea" value={rightCost} />
          <p>Inteligencia {rightIq === null ? <Missing title="OpenRouter no trajo intelligence_index." /> : formatNumber(rightIq)}</p>
          <p>Las pruebas de código están en el catálogo, cada una en su columna.</p>
        </article>
      </div>
      <div className="panel">
        <h2>Veredicto</h2>
        <p>El duelo no resume las pruebas de código en un solo número. Esa comparación está en las columnas del catálogo.</p>
        {cheaper === null ? (
          <p>Tampoco hay dos costes publicados para esta pareja.</p>
        ) : (
          <p>
            {right.name} es un {formatNumber(Math.abs(cheaper))} % {cheaper >= 0 ? "más barato" : "más caro"} por esta tarea que {left.name}.
          </p>
        )}
        <p>
          Para implementar, usa el más barato de los dos si los dos tienen precio. Para planificar, usa el de mayor inteligencia.
        </p>
        <p className="meta">
          Tarea {props.task.label}. {formatNumber(props.task.inputTokens)} tokens de entrada y {formatNumber(props.task.outputTokens)} de salida. {headline(left, props.task).cost?.method}
        </p>
      </div>
    </section>
  );
}

function Metric(props: { label: string; value: number | null }) {
  return (
    <p>
      {props.label}{" "}
      {props.value === null ? <Missing /> : `${formatNumber(props.value)} USD`}
    </p>
  );
}
