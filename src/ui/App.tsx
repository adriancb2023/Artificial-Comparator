import { useState } from "react";
import { catalog } from "../domain/catalog";
import type { Assignment } from "../domain/flow";
import {
  applyQuery,
  defaultSortDirection,
  INITIAL_FILTERS,
  toggleSelection,
  type Filters as FilterState,
  type SortDirection,
  type SortKey,
} from "../domain/query";
import { TASKS, type TaskSize } from "../domain/tasks";
import { CompareView } from "./CompareView";
import { Detail } from "./Detail";
import { DuelView } from "./DuelView";
import { Filters } from "./Filters";
import { FlowView } from "./FlowView";
import { Methodology } from "./Methodology";
import { ModelTable } from "./ModelTable";
import { parseOptionalNumber } from "./format";

type Mode = "table" | "compare" | "duel" | "flow" | "methodology";

function withCap(current: FilterState, text: string, key: "maxCostUsd" | "maxTtftMs" | "maxDurationSec"): FilterState {
  const trimmed = text.trim();
  const parsed = parseOptionalNumber(text);
  if (trimmed !== "" && parsed === null) {
    return current;
  }
  return { ...current, [key]: parsed };
}

export function App() {
  const [mode, setMode] = useState<Mode>("table");
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [sort, setSort] = useState<SortKey>("cost");
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [taskSize, setTaskSize] = useState<TaskSize>("medium");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [duelLeft, setDuelLeft] = useState(catalog[0]?.id ?? "");
  const [duelRight, setDuelRight] = useState(catalog[1]?.id ?? catalog[0]?.id ?? "");
  const firstId = catalog[0]?.id ?? "";
  const [assignment, setAssignment] = useState<Assignment>({
    planner: firstId,
    research: firstId,
    code: firstId,
    debug: firstId,
  });
  const [maxCostText, setMaxCostText] = useState("");
  const [maxTtftText, setMaxTtftText] = useState("");
  const [maxDurationText, setMaxDurationText] = useState("");

  const task = TASKS[taskSize];
  const rows = applyQuery(catalog, filters, sort, direction);

  function onHeaderSort(key: SortKey) {
    if (key === sort) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSort(key);
    setDirection(defaultSortDirection(key));
  }
  const selected = selectedIds.flatMap((id) => {
    const model = catalog.find((item) => item.id === id);
    return model === undefined ? [] : [model];
  });
  const detail = catalog.find((model) => model.id === detailId) ?? null;

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setMaxCostText("");
    setMaxTtftText("");
    setMaxDurationText("");
  }

  function onToggle(id: string) {
    const next = toggleSelection(selectedIds, id);
    if (!next.ok) {
      return;
    }
    setSelectedIds(next.ids);
    if (mode === "compare" && next.ids.length < 2) {
      setMode("table");
    }
  }

  return (
    <>
      <header className="top">
        <div>
          <h1>Comparador de código</h1>
          <p>Qué modelo usar en cada subagente, con el coste de OpenRouter para el tamaño de tarea elegido.</p>
        </div>
        <nav className="nav" aria-label="Vistas">
          <button type="button" className={mode === "table" ? "chip-active" : undefined} onClick={() => setMode("table")}>Catálogo</button>
          <button type="button" className={mode === "compare" ? "chip-active" : undefined} onClick={() => setMode("compare")}>Comparar</button>
          <button type="button" className={mode === "duel" ? "chip-active" : undefined} onClick={() => setMode("duel")}>Duelo</button>
          <button type="button" className={mode === "flow" ? "chip-active" : undefined} onClick={() => setMode("flow")}>Subagentes</button>
          <button type="button" onClick={() => setMode(mode === "methodology" ? "table" : "methodology")}>Metodología</button>
        </nav>
      </header>
      <main>
        {mode === "methodology" ? <Methodology /> : null}
        {mode === "compare" ? (
          selected.length < 2 ? (
            <p className="empty">Marca al menos dos modelos en el catálogo.</p>
          ) : (
            <CompareView models={selected} task={task} onBack={() => setMode("table")} />
          )
        ) : null}
        {mode === "duel" ? (
          <DuelView
            models={catalog}
            leftId={duelLeft}
            rightId={duelRight}
            task={task}
            onLeft={setDuelLeft}
            onRight={setDuelRight}
            onSwap={() => {
              setDuelLeft(duelRight);
              setDuelRight(duelLeft);
            }}
          />
        ) : null}
        {mode === "flow" ? (
          <FlowView
            task={task}
            assignment={assignment}
            onAssign={(role, modelId) => setAssignment({ ...assignment, [role]: modelId })}
            onReplace={setAssignment}
          />
        ) : null}
        {mode === "table" ? (
          <>
            <Filters
              filters={filters}
              sort={sort}
              taskSize={taskSize}
              count={rows.length}
              total={catalog.length}
              maxCostText={maxCostText}
              maxTtftText={maxTtftText}
              maxDurationText={maxDurationText}
              onLicense={(license) => setFilters({ ...filters, license })}
              onSurface={(surface) => setFilters({ ...filters, surface })}
              onModality={(modality) => setFilters({ ...filters, modality })}
              onMinContext={(minContextTokens) => setFilters({ ...filters, minContextTokens })}
              onMaxCostText={(text) => {
                setMaxCostText(text);
                setFilters((current) => withCap(current, text, "maxCostUsd"));
              }}
              onMaxTtftText={(text) => {
                setMaxTtftText(text);
                setFilters((current) => withCap(current, text, "maxTtftMs"));
              }}
              onMaxDurationText={(text) => {
                setMaxDurationText(text);
                setFilters((current) => withCap(current, text, "maxDurationSec"));
              }}
              onSort={(key) => {
                setSort(key);
                setDirection(defaultSortDirection(key));
              }}
              onTaskSize={setTaskSize}
            />
            {rows.length === 0 ? (
              <div className="empty">
                <p>Ningún modelo pasa estos filtros.</p>
                <button type="button" onClick={resetFilters}>
                  Quitar filtros
                </button>
              </div>
            ) : (
              <ModelTable
                models={rows}
                selectedIds={selectedIds}
                detailId={detailId}
                task={task}
                sort={sort}
                direction={direction}
                onSort={onHeaderSort}
                onToggle={onToggle}
                onOpen={(id) => setDetailId(detailId === id ? null : id)}
                onDuel={(id) => {
                  setDuelLeft(id);
                  const other = catalog.find((model) => model.id !== id);
                  if (other) {
                    setDuelRight(other.id);
                  }
                  setMode("duel");
                }}
                onAssign={(id) => {
                  setAssignment({ ...assignment, code: id });
                  setMode("flow");
                }}
              />
            )}
            {detail !== null ? <Detail model={detail} onClose={() => setDetailId(null)} /> : null}
          </>
        ) : null}
      </main>
      {selectedIds.length > 0 ? (
        <div className="bar">
          <p>
            {selectedIds.length} seleccionados.
          </p>
          <button
            type="button"
            disabled={selectedIds.length < 2}
            onClick={() => setMode("compare")}
          >
            Comparar
          </button>
        </div>
      ) : null}
    </>
  );
}
