import { CODING_CATEGORIES, independentBenchmark } from "../domain/coding-categories";
import { headline } from "../domain/metrics";
import type { Model } from "../domain/schema";
import { Evidence, Missing } from "./Evidence";
import {
  formatMeasurement,
  formatNumber,
  licenseLabel,
  surfaceLabel,
  modalityInLabel,
  modalityOutLabel,
} from "./format";

export function CompareView(props: {
  models: readonly Model[];
  task: { inputTokens: number; outputTokens: number };
  onBack: () => void;
}) {
  const names = new Set<string>();
  const benchmarkNames: string[] = [];
  for (const model of props.models) {
    for (const benchmark of model.benchmarks) {
      if (!names.has(benchmark.name)) {
        names.add(benchmark.name);
        benchmarkNames.push(benchmark.name);
      }
    }
  }

  return (
    <section className="compare">
      <div className="panel-head">
        <h2>Comparación</h2>
        <button type="button" onClick={props.onBack}>
          Volver a la tabla
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Dato</th>
              {props.models.map((model) => (
                <th scope="col" key={model.id}>
                  {model.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="group">
              <th scope="colgroup" colSpan={props.models.length + 1}>Rendimiento en código</th>
            </tr>
            {CODING_CATEGORIES.map((category) => (
              <tr key={category.benchmarkId}>
                <th scope="row" title={category.title}>{category.label}</th>
                {props.models.map((model) => {
                  const benchmark = independentBenchmark(model, category.benchmarkId);
                  return (
                    <td key={model.id} className="num">
                      {benchmark === undefined ? <Missing /> : (
                        <>
                          <span className="coding-value">{formatNumber(benchmark.score.value)}</span>
                          {benchmark.effort ? <span className="meta">{benchmark.effort}</span> : null}
                          <Evidence kind={benchmark.score.evidence} />
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th scope="row">Inteligencia</th>
              {props.models.map((model) => (
                <td key={model.id}>
                  {model.intelligence === null ? <Missing /> : formatMeasurement(model.intelligence)}
                </td>
              ))}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.models.length + 1}>Coste y tiempo</th>
            </tr>
            <tr>
              <th scope="row">Coste/tarea</th>
              {props.models.map((model) => {
                const cost = headline(model, props.task).cost;
                const values = props.models.map((item) => headline(item, props.task).cost?.value ?? null);
                const known = values.filter((value): value is number => value !== null);
                const best = known.length > 1 && cost !== null && cost.value === Math.min(...known);
                return (
                  <td key={model.id} className={best ? "best" : undefined}>
                    {cost === null ? <Missing /> : formatMeasurement(cost)}
                  </td>
                );
              })}
            </tr>
            <tr>
              <th scope="row">Tiempo/tarea</th>
              {props.models.map((model) => {
                const duration = headline(model, props.task).duration;
                return (
                  <td key={model.id}>{duration === null ? <Missing /> : formatMeasurement(duration)}</td>
                );
              })}
            </tr>
            <tr>
              <th scope="row">TTFT</th>
              {props.models.map((model) => {
                const ttft = headline(model, props.task).provider.ttftMs;
                return <td key={model.id}>{ttft === null ? <Missing /> : formatMeasurement(ttft)}</td>;
              })}
            </tr>
            <tr>
              <th scope="row">Contexto</th>
              {props.models.map((model) => (
                <td key={model.id}>
                  {model.contextTokens === null ? <Missing /> : formatMeasurement(model.contextTokens)}
                </td>
              ))}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.models.length + 1}>Disponibilidad y ficha</th>
            </tr>
            <tr>
              <th scope="row">Productos</th>
              {props.models.map((model) => (
                <td key={model.id}>{model.surfaces.map(surfaceLabel).join(", ")}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Licencia</th>
              {props.models.map((model) => (
                <td key={model.id}>{licenseLabel(model.license)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Creador</th>
              {props.models.map((model) => <td key={model.id}>{model.creator}</td>)}
            </tr>
            <tr>
              <th scope="row">Entrada</th>
              {props.models.map((model) => (
                <td key={model.id}>{model.inputModalities.map(modalityInLabel).join(", ")}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Salida</th>
              {props.models.map((model) => (
                <td key={model.id}>{model.outputModalities.map(modalityOutLabel).join(", ")}</td>
              ))}
            </tr>
            {benchmarkNames.map((name) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {props.models.map((model) => {
                  const benchmark = model.benchmarks.find((item) => item.name === name);
                  return (
                    <td key={model.id}>
                      {benchmark === undefined ? (
                        <Missing />
                      ) : (
                        <>
                          {formatMeasurement(benchmark.score)}{" "}
                          <Evidence kind={benchmark.score.evidence} />
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th scope="row">Proveedores</th>
              {props.models.map((model) => (
                <td key={model.id}>
                  <ul className="plain">
                    {model.providers.map((provider) => (
                      <li key={provider.id}>
                        {provider.name}
                        {provider.id === model.referenceProviderId ? " (referencia)" : ""}
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
