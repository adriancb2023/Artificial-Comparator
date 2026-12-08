import { officialModel, referenceEffortIndex, referenceSheet } from "../domain/official";
import type { OfficialBenchmark, OfficialEffort } from "../domain/official";
import type { Model } from "../domain/schema";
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

export function Detail(props: { model: Model; onClose: () => void }) {
  const record = officialModel(props.model.id);
  const sheet = referenceSheet(props.model.id);
  const referenceIndex = referenceEffortIndex(props.model.id);
  const referenceEffort =
    record !== undefined && referenceIndex !== null ? (record.efforts[referenceIndex] ?? null) : null;

  return (
    <section className="panel" aria-label={`Detalle de ${props.model.name}`}>
      <div className="panel-head">
        <h2>{props.model.name}</h2>
        <button type="button" onClick={props.onClose}>
          Cerrar
        </button>
      </div>
      <p className="meta">
        {props.model.creator}. {licenseLabel(props.model.license)}.{" "}
        {props.model.surfaces.map(surfaceLabel).join(", ")}.
      </p>
      <p className="meta">
        Entrada {props.model.inputModalities.map(modalityInLabel).join(", ")}. Salida{" "}
        {props.model.outputModalities.map(modalityOutLabel).join(", ")}.
      </p>
      <h3>En la tabla</h3>
      <p className="meta">
        {sheet === null
          ? "Sin esfuerzo de referencia"
          : (sheet.pageLabel ?? "Sin pageLabel")}
      </p>
      <EffortFacts effort={referenceEffort} />
      <h3>Esfuerzos publicados</h3>
      {record === undefined ? (
        <p>No hay JSON oficial para este modelo.</p>
      ) : record.efforts.length === 0 ? (
        <p>El JSON oficial no trae esfuerzos.</p>
      ) : (
        record.efforts.map((effort, index) => (
          <section key={`${effort.pageLabel ?? "sin-etiqueta"}-${effort.sourceUrl ?? "sin-fuente"}-${index}`}>
            <h3>
              {effort.pageLabel ?? "Sin pageLabel"}
              {index === referenceIndex ? <span className="tag">referencia</span> : null}
            </h3>
            {effort.sourceUrl ? (
              <p className="meta">
                <a href={effort.sourceUrl} target="_blank" rel="noreferrer">
                  {effort.sourceUrl}
                </a>
              </p>
            ) : null}
            <EffortFacts effort={effort} />
            {effort.benchmarks.length === 0 ? (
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
        ))
      )}
    </section>
  );
}
