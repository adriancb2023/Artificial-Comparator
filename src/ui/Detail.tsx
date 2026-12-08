import { headline } from "../domain/metrics";
import type { Model } from "../domain/schema";
import { Evidence, Missing } from "./Evidence";
import {
  focusLabel,
  formatMeasurement,
  formatNumber,
  licenseLabel,
  surfaceLabel,
  modalityInLabel,
  modalityOutLabel,
} from "./format";

export function Detail(props: { model: Model; onClose: () => void }) {
  const metrics = headline(props.model);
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
      <dl className="facts">
        <div>
          <dt>Inteligencia</dt>
          <dd>
            {props.model.intelligence === null ? <Missing /> : (
              <>
                {formatMeasurement(props.model.intelligence)}{" "}
                <Evidence kind={props.model.intelligence.evidence} />
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Coste por tarea</dt>
          <dd>
            {metrics.cost === null ? <Missing /> : (
              <>
                {formatMeasurement(metrics.cost)} <Evidence kind="derived" />
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Tiempo por tarea</dt>
          <dd>
            {metrics.duration === null ? <Missing /> : (
              <>
                {formatMeasurement(metrics.duration)} <Evidence kind="derived" />
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>TTFT del proveedor de referencia</dt>
          <dd>
            {metrics.provider.ttftMs === null ? <Missing /> : (
              <>
                {formatMeasurement(metrics.provider.ttftMs)}{" "}
                <Evidence kind={metrics.provider.ttftMs.evidence} />
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Contexto</dt>
          <dd>
            {props.model.contextTokens === null ? <Missing /> : (
              <>
                {formatMeasurement(props.model.contextTokens)}{" "}
                <Evidence kind={props.model.contextTokens.evidence} />
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Entrada</dt>
          <dd>{props.model.inputModalities.map(modalityInLabel).join(", ")}</dd>
        </div>
        <div>
          <dt>Salida</dt>
          <dd>{props.model.outputModalities.map(modalityOutLabel).join(", ")}</dd>
        </div>
      </dl>
      <h3>Benchmarks</h3>
      {props.model.benchmarks.length === 0 ? (
        <p>Este modelo no tiene benchmarks en el catálogo.</p>
      ) : (
        <ul className="benchmarks">
          {props.model.benchmarks.map((benchmark, index) => (
            <li key={`${benchmark.id}-${benchmark.effort ?? "sin-esfuerzo"}-${index}`}>
              <strong>
                {benchmark.name}
                {benchmark.effort ? ` · ${benchmark.effort}` : ""}
              </strong>
              {benchmark.column ? <span className="tag">columna</span> : null}
              <span className="meta">{focusLabel(benchmark.focus)}</span>
              <span>
                {formatMeasurement(benchmark.score)} <Evidence kind={benchmark.score.evidence} />
              </span>
              {benchmark.score.interval ? (
                <span className="meta">
                  Intervalo {formatNumber(benchmark.score.interval.low)} a{" "}
                  {formatNumber(benchmark.score.interval.high)}
                </span>
              ) : null}
              <a href={benchmark.score.source} target="_blank" rel="noreferrer">
                Fuente
              </a>
              <span className="meta">{benchmark.score.asOf}</span>
              {benchmark.score.method ? <span className="meta">{benchmark.score.method}</span> : null}
            </li>
          ))}
        </ul>
      )}
      <h3>Proveedores</h3>
      <ul className="providers">
        {props.model.providers.map((provider) => {
          const reference = provider.id === props.model.referenceProviderId;
          const cost =
            provider.inputUsdPerMillion !== null && provider.outputUsdPerMillion !== null
              ? headline({ ...props.model, referenceProviderId: provider.id }).cost
              : null;
          return (
            <li key={provider.id}>
              <strong>{provider.name}</strong>
              {reference ? <span className="tag">referencia</span> : null}
              <span>
                Entrada{" "}
                {provider.inputUsdPerMillion === null ? (
                  <Missing />
                ) : (
                  <>
                    {formatMeasurement(provider.inputUsdPerMillion)}{" "}
                    <Evidence kind={provider.inputUsdPerMillion.evidence} />
                  </>
                )}
              </span>
              <span>
                Salida{" "}
                {provider.outputUsdPerMillion === null ? (
                  <Missing />
                ) : (
                  <>
                    {formatMeasurement(provider.outputUsdPerMillion)}{" "}
                    <Evidence kind={provider.outputUsdPerMillion.evidence} />
                  </>
                )}
              </span>
              <span>
                Coste de la tarea {cost === null ? <Missing /> : formatMeasurement(cost)}
              </span>
              <span>
                TTFT{" "}
                {provider.ttftMs === null ? <Missing /> : formatMeasurement(provider.ttftMs)}
              </span>
              {provider.note ? <span className="meta">{provider.note}</span> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
