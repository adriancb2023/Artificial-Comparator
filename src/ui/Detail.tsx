import type { OfficialBenchmark, OfficialEffort } from "../domain/official";
import type { CatalogRow } from "../domain/query";
import { licenseLabel, surfaceLabel, modalityInLabel, modalityOutLabel } from "./format";
import { PublishedFigure } from "./Published";

function EffortFacts(props: { effort: OfficialEffort | null }) {
  const effort = props.effort;
  return (
    <dl className="facts">
      <div>
        <dt>Inteligencia</dt>
        <dd>
          <PublishedFigure value={effort?.intelligence ?? null} kind="index" />
        </dd>
      </div>
      <div>
        <dt>TTFT</dt>
        <dd>
          <PublishedFigure value={effort?.ttftSeconds ?? null} kind="seconds" />
        </dd>
      </div>
      <div>
        <dt>Contexto</dt>
        <dd>
          <PublishedFigure value={effort?.contextTokens ?? null} kind="tokens" />
        </dd>
      </div>
      <div>
        <dt>Entrada</dt>
        <dd>
          <PublishedFigure value={effort?.inputUsdPerMillion ?? null} kind="usd-per-million" />
        </dd>
      </div>
      <div>
        <dt>Salida</dt>
        <dd>
          <PublishedFigure value={effort?.outputUsdPerMillion ?? null} kind="usd-per-million" />
        </dd>
      </div>
    </dl>
  );
}

function BenchmarkItem(props: { benchmark: OfficialBenchmark }) {
  const benchmark = props.benchmark;
  return (
    <>
      <strong>
        {benchmark.name}
        {benchmark.variant ? ` · ${benchmark.variant}` : ""}
      </strong>
      <PublishedFigure value={benchmark.score} kind="score" scoreUnit={benchmark.unit} />
      {benchmark.harness ? <span className="meta">{benchmark.harness}</span> : null}
      {benchmark.pageLabel ? <span className="meta">{benchmark.pageLabel}</span> : null}
      {benchmark.sourceUrl ? (
        <a href={benchmark.sourceUrl} target="_blank" rel="noreferrer">
          Fuente
        </a>
      ) : null}
      {benchmark.asOf ? <span className="meta">{benchmark.asOf}</span> : null}
    </>
  );
}

export function Detail(props: { row: CatalogRow; onClose: () => void }) {
  const model = props.row.model;
  const effort = props.row.effort;
  const label = props.row.effortLabel;

  return (
    <section className="panel" aria-label={`Detalle de ${model.name}${label ? `, ${label}` : ""}`}>
      <div className="panel-head">
        <h2>{model.name}</h2>
        <button type="button" onClick={props.onClose}>
          Cerrar
        </button>
      </div>
      {label ? <p className="meta">{label}</p> : null}
      <p className="meta">
        {model.creator}. {licenseLabel(model.license)}. {model.surfaces.map(surfaceLabel).join(", ")}.
      </p>
      <p className="meta">
        Entrada {model.inputModalities.map(modalityInLabel).join(", ")}. Salida{" "}
        {model.outputModalities.map(modalityOutLabel).join(", ")}.
      </p>
      <h3>Este esfuerzo</h3>
      {effort?.sourceUrl ? (
        <p className="meta">
          <a href={effort.sourceUrl} target="_blank" rel="noreferrer">
            {effort.sourceUrl}
          </a>
        </p>
      ) : null}
      <EffortFacts effort={effort} />
      {effort === null || effort.benchmarks.length === 0 ? (
        <p>Este esfuerzo no publica benchmarks.</p>
      ) : (
        <ul className="benchmarks">
          {effort.benchmarks.map((benchmark, benchIndex) => (
            <li key={`${benchmark.name}-${benchmark.variant ?? "sin-variante"}-${benchIndex}`}>
              <BenchmarkItem benchmark={benchmark} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
