import { useMemo, useState } from "react";
import { catalog } from "../domain/catalog";
import {
  expensiveBaseline,
  flowCost,
  optimizeAssignment,
  percentCheaper,
  pricePerTask,
  pricedModels,
  type Assignment,
} from "../domain/flow";
import { PLATFORMS } from "../domain/platforms";
import type { Surface } from "../domain/schema";
import { SUBAGENTS, subagentTokens, type SubagentId, type TaskProfile } from "../domain/tasks";
import { Missing } from "./Evidence";
import { formatNumber, surfaceLabel } from "./format";

export function FlowView(props: {
  task: TaskProfile;
  assignment: Assignment;
  onAssign: (role: SubagentId, modelId: string) => void;
  onReplace: (assignment: Assignment) => void;
}) {
  const [platforms, setPlatforms] = useState<Surface[]>([]);
  const pool = useMemo(
    () => (platforms.length === 0 ? catalog : catalog.filter((model) => model.surfaces.some((surface) => platforms.includes(surface)))),
    [platforms],
  );
  const candidates = pricedModels(pool, platforms);
  const total = flowCost(catalog, props.assignment, props.task);
  const baselineModel = expensiveBaseline(candidates);
  const baseline =
    baselineModel === null
      ? null
      : flowCost(
          catalog,
          {
            planner: baselineModel.id,
            research: baselineModel.id,
            code: baselineModel.id,
            debug: baselineModel.id,
          },
          props.task,
        );
  const saving = total !== null && baseline !== null ? percentCheaper(baseline, total) : null;

  function togglePlatform(surface: Surface) {
    setPlatforms((current) =>
      current.includes(surface) ? current.filter((item) => item !== surface) : [...current, surface],
    );
  }

  return (
    <section className="flow">
      <p>
        Asigna un modelo a cada subagente. El optimizador usa el de más inteligencia para planificar y el más barato con precio para investigar, escribir y revisar. No usa un índice de código porque no está publicado.
      </p>
      <div className="chips" role="group" aria-label="Plataformas activas">
        {PLATFORMS.map((platform) => (
          <button
            key={platform.id}
            type="button"
            className={platforms.includes(platform.id) ? "chip chip-active" : "chip"}
            aria-pressed={platforms.includes(platform.id)}
            onClick={() => togglePlatform(platform.id)}
          >
            {surfaceLabel(platform.id)}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          const next = optimizeAssignment(candidates);
          if (next) {
            props.onReplace(next);
          }
        }}
      >
        Optimizar coste y calidad
      </button>
      <div className="role-grid">
        {SUBAGENTS.map((role) => {
          const tokens = subagentTokens(props.task, role);
          const model = catalog.find((item) => item.id === props.assignment[role.id]);
          const cost = model ? pricePerTask(model, tokens.inputTokens, tokens.outputTokens) : null;
          return (
            <article key={role.id}>
              <h2>{role.label}</h2>
              <p className="meta">{role.detail}</p>
              <label>
                Modelo
                <select
                  value={props.assignment[role.id]}
                  onChange={(event) => props.onAssign(role.id, event.target.value)}
                >
                  {pool.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <p className="meta">
                {formatNumber(tokens.inputTokens)} de entrada y {formatNumber(tokens.outputTokens)} de salida.
              </p>
              <p>Coste {cost === null ? <Missing /> : `${formatNumber(cost)} USD`}</p>
            </article>
          );
        })}
      </div>
      <div className="panel">
        <h2>Tarea completa</h2>
        <p>Coste estimado {total === null ? <Missing /> : `${formatNumber(total)} USD`}</p>
        <p>
          Tiempo total <Missing title="No hay TTFT ni tokens por segundo publicados, así que el tiempo no se calcula." />
        </p>
        <p>
          {saving === null || baselineModel === null
            ? "El ahorro frente al modelo más caro no se puede calcular."
            : `Ahorro del ${formatNumber(Math.max(saving, 0))} % frente a usar ${baselineModel.name} en los cuatro subagentes.`}
        </p>
      </div>
    </section>
  );
}
