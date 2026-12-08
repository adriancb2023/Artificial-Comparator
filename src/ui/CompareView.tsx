import { CODING_CATEGORIES } from "../domain/coding-categories";
import { codingPublished, referenceSheet } from "../domain/official";
import type { Model } from "../domain/schema";
import {
  licenseLabel,
  surfaceLabel,
  modalityInLabel,
  modalityOutLabel,
} from "./format";
import { PublishedFigure } from "./Published";

export function CompareView(props: {
  models: readonly Model[];
  onBack: () => void;
}) {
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
              <tr key={category.sort}>
                <th scope="row" title={category.title}>{category.label}</th>
                {props.models.map((model) => {
                  const published = codingPublished(model.id, category.sort);
                  return (
                    <td key={model.id} className="num">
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
              </tr>
            ))}
            <tr>
              <th scope="row">Inteligencia</th>
              {props.models.map((model) => {
                const sheet = referenceSheet(model.id);
                return (
                  <td key={model.id}>
                    <PublishedFigure
                      value={sheet?.intelligence ?? null}
                      kind="index"
                      effort={sheet?.pageLabel ?? null}
                    />
                  </td>
                );
              })}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.models.length + 1}>Latencia y contexto</th>
            </tr>
            <tr>
              <th scope="row">TTFT</th>
              {props.models.map((model) => {
                const sheet = referenceSheet(model.id);
                return (
                  <td key={model.id}>
                    <PublishedFigure
                      value={sheet?.ttftSeconds ?? null}
                      kind="seconds"
                      effort={sheet?.pageLabel ?? null}
                    />
                  </td>
                );
              })}
            </tr>
            <tr>
              <th scope="row">Contexto</th>
              {props.models.map((model) => {
                const sheet = referenceSheet(model.id);
                return (
                  <td key={model.id}>
                    <PublishedFigure
                      value={sheet?.contextTokens ?? null}
                      kind="tokens"
                      effort={sheet?.pageLabel ?? null}
                    />
                  </td>
                );
              })}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.models.length + 1}>Tarifas publicadas</th>
            </tr>
            <tr>
              <th scope="row">Entrada</th>
              {props.models.map((model) => {
                const sheet = referenceSheet(model.id);
                return (
                  <td key={model.id}>
                    <PublishedFigure
                      value={sheet?.inputUsdPerMillion ?? null}
                      kind="usd-per-million"
                      effort={sheet?.pageLabel ?? null}
                    />
                  </td>
                );
              })}
            </tr>
            <tr>
              <th scope="row">Salida</th>
              {props.models.map((model) => {
                const sheet = referenceSheet(model.id);
                return (
                  <td key={model.id}>
                    <PublishedFigure
                      value={sheet?.outputUsdPerMillion ?? null}
                      kind="usd-per-million"
                      effort={sheet?.pageLabel ?? null}
                    />
                  </td>
                );
              })}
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
              <th scope="row">Modalidad de entrada</th>
              {props.models.map((model) => (
                <td key={model.id}>{model.inputModalities.map(modalityInLabel).join(", ")}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Modalidad de salida</th>
              {props.models.map((model) => (
                <td key={model.id}>{model.outputModalities.map(modalityOutLabel).join(", ")}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
