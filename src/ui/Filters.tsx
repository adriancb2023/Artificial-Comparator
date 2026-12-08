import { PLATFORMS } from "../domain/platforms";
import type { Filters as FilterState, SortKey } from "../domain/query";
import { TASKS, TASK_SIZES, type TaskSize } from "../domain/tasks";
import { parseOptionalNumber, surfaceLabel } from "./format";

const SORTS: { id: SortKey; label: string }[] = [
  { id: "name", label: "Modelo" },
  { id: "sweVerified", label: "Ing. software" },
  { id: "liveCode", label: "Competitiva" },
  { id: "terminal21", label: "Terminal" },
  { id: "swePro", label: "Ing. difícil" },
  { id: "deepSwe", label: "Agente" },
  { id: "terminal40", label: "Terminal difícil" },
  { id: "intelligence", label: "Inteligencia" },
  { id: "ttft", label: "TTFT" },
  { id: "context", label: "Contexto" },
  { id: "inputPrice", label: "Entrada" },
  { id: "outputPrice", label: "Salida" },
  { id: "license", label: "Licencia" },
  { id: "creator", label: "Creador" },
];

export function Filters(props: {
  filters: FilterState;
  sort: SortKey;
  taskSize: TaskSize;
  count: number;
  total: number;
  maxTtftText: string;
  onLicense: (license: FilterState["license"]) => void;
  onSurface: (surface: FilterState["surface"]) => void;
  onModality: (modality: FilterState["modality"]) => void;
  onMinContext: (tokens: number) => void;
  onMaxTtftText: (text: string) => void;
  onSort: (sort: SortKey) => void;
  onTaskSize: (size: TaskSize) => void;
}) {
  const ttftInvalid = props.maxTtftText.trim() !== "" && parseOptionalNumber(props.maxTtftText) === null;

  return (
    <section className="filters">
      <div className="filter-grid">
        <label>
          Licencia
          <select
            value={props.filters.license}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "any" || value === "proprietary" || value === "open-weights") {
                props.onLicense(value);
              }
            }}
          >
            <option value="any">Cualquiera</option>
            <option value="open-weights">Pesos abiertos</option>
            <option value="proprietary">Propietaria</option>
          </select>
        </label>
        <label>
          Producto
          <select
            value={props.filters.surface}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "any") {
                props.onSurface("any");
                return;
              }
              const match = PLATFORMS.find((surface) => surface.id === value);
              if (match) {
                props.onSurface(match.id);
              }
            }}
          >
            <option value="any">Cualquiera</option>
            {PLATFORMS.map((surface) => (
              <option key={surface.id} value={surface.id}>
                {surfaceLabel(surface.id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Modalidad de entrada
          <select
            value={props.filters.modality}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "any" || value === "text" || value === "code" || value === "image") {
                props.onModality(value);
              }
            }}
          >
            <option value="any">Cualquiera</option>
            <option value="text">Texto</option>
            <option value="code">Código</option>
            <option value="image">Imagen</option>
          </select>
        </label>
        <label>
          Contexto mínimo
          <select
            value={String(props.filters.minContextTokens)}
            onChange={(event) => props.onMinContext(Number(event.target.value))}
          >
            <option value="0">Sin mínimo</option>
            <option value="128000">128 mil tokens</option>
            <option value="200000">200 mil tokens</option>
            <option value="1000000">1 millón de tokens</option>
          </select>
        </label>
        <label>
          TTFT máximo, s
          <input
            inputMode="decimal"
            value={props.maxTtftText}
            aria-invalid={ttftInvalid}
            placeholder="Sin tope"
            onChange={(event) => props.onMaxTtftText(event.target.value)}
          />
        </label>
        <label>
          Tamaño de tarea
          <select
            value={props.taskSize}
            onChange={(event) => {
              const match = TASK_SIZES.find((size) => size === event.target.value);
              if (match) {
                props.onTaskSize(match);
              }
            }}
          >
            {TASK_SIZES.map((size) => (
              <option key={size} value={size}>
                {TASKS[size].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Orden
          <select
            value={props.sort}
            onChange={(event) => {
              const value = event.target.value;
              const match = SORTS.find((item) => item.id === value);
              if (match) {
                props.onSort(match.id);
              }
            }}
          >
            {SORTS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="count">
        {props.count} de {props.total} modelos
      </p>
    </section>
  );
}
