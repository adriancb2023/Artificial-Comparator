import { CODING_CATEGORIES } from "../domain/coding-categories";
import { codingInEffort } from "../domain/official";
import type { CatalogRow } from "../domain/query";
import {
  licenseLabel,
  surfaceLabel,
  modalityInLabel,
  modalityOutLabel,
} from "./format";
import { PublishedFigure } from "./Published";

export function CompareView(props: {
  rows: readonly CatalogRow[];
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
              {props.rows.map((row) => (
                <th scope="col" key={row.id}>
                  {row.model.name}
                  {row.effortLabel ? <span className="meta">{row.effortLabel}</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="group">
              <th scope="colgroup" colSpan={props.rows.length + 1}>Rendimiento en código</th>
            </tr>
            {CODING_CATEGORIES.map((category) => (
              <tr key={category.sort}>
                <th scope="row" title={category.title}>{category.label}</th>
                {props.rows.map((row) => {
                  const published = row.effort === null ? null : codingInEffort(row.effort, category.sort);
                  return (
                    <td key={row.id} className="num">
                      <PublishedFigure
                        value={published?.score ?? null}
                        kind="score"
                        scoreUnit={published?.unit ?? null}
                        prominent
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th scope="row">Inteligencia</th>
              {props.rows.map((row) => (
                <td key={row.id}>
                  <PublishedFigure value={row.effort?.intelligence ?? null} kind="index" />
                </td>
              ))}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.rows.length + 1}>Latencia y contexto</th>
            </tr>
            <tr>
              <th scope="row">TTFT</th>
              {props.rows.map((row) => (
                <td key={row.id}>
                  <PublishedFigure value={row.effort?.ttftSeconds ?? null} kind="seconds" />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Contexto</th>
              {props.rows.map((row) => (
                <td key={row.id}>
                  <PublishedFigure value={row.effort?.contextTokens ?? null} kind="tokens" />
                </td>
              ))}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.rows.length + 1}>Tarifas publicadas</th>
            </tr>
            <tr>
              <th scope="row">Entrada</th>
              {props.rows.map((row) => (
                <td key={row.id}>
                  <PublishedFigure value={row.effort?.inputUsdPerMillion ?? null} kind="usd-per-million" />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Salida</th>
              {props.rows.map((row) => (
                <td key={row.id}>
                  <PublishedFigure value={row.effort?.outputUsdPerMillion ?? null} kind="usd-per-million" />
                </td>
              ))}
            </tr>
            <tr className="group">
              <th scope="colgroup" colSpan={props.rows.length + 1}>Disponibilidad y ficha</th>
            </tr>
            <tr>
              <th scope="row">Productos</th>
              {props.rows.map((row) => (
                <td key={row.id}>{row.model.surfaces.map(surfaceLabel).join(", ")}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Licencia</th>
              {props.rows.map((row) => (
                <td key={row.id}>{licenseLabel(row.model.license)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Creador</th>
              {props.rows.map((row) => <td key={row.id}>{row.model.creator}</td>)}
            </tr>
            <tr>
              <th scope="row">Modalidad de entrada</th>
              {props.rows.map((row) => (
                <td key={row.id}>{row.model.inputModalities.map(modalityInLabel).join(", ")}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Modalidad de salida</th>
              {props.rows.map((row) => (
                <td key={row.id}>{row.model.outputModalities.map(modalityOutLabel).join(", ")}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
