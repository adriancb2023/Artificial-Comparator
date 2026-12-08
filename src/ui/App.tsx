import { useState } from "react";
import { catalog } from "../domain/catalog";
import type { Assignment } from "../domain/flow";
import {
  applyQuery,
  catalogRows,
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

function withCap(current: FilterState, text: string, key: "maxTtftSeconds"): FilterState {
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
  const [sort, setSort] = useState<SortKey>("name");
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [taskSize, setTaskSize] = useState<TaskSize>("medium");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const allRows = catalogRows(catalog);
  const [duelLeft, setDuelLeft] = useState(allRows[0]?.id ?? "");
  const [duelRight, setDuelRight] = useState(allRows[1]?.id ?? allRows[0]?.id ?? "");
  const firstId = catalog[0]?.id ?? "";
  const [assignment, setAssignment] = useState<Assignment>({
    planner: firstId,
    research: firstId,
    code: firstId,
    debug: firstId,
  });
  const [maxTtftText, setMaxTtftText] = useState("");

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
    const row = allRows.find((item) => item.id === id);
    return row === undefined ? [] : [row];
  });
  const detail = allRows.find((row) => row.id === detailId) ?? null;

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
    setMaxTtftText("");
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
          <p>Hay una fila por esfuerzo. Cada celda usa solo lo que ese esfuerzo publica. Si el dato no está, dice No publicado.</p>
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
            <p className="empty">Marca al menos dos filas en el catálogo.</p>
          ) : (
            <CompareView rows={selected} onBack={() => setMode("table")} />
          )
        ) : null}
        {mode === "duel" ? (
          <DuelView
            rows={allRows}
            leftId={duelLeft}
            rightId={duelRight}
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
              total={allRows.length}
              maxTtftText={maxTtftText}
              onLicense={(license) => setFilters({ ...filters, license })}
              onSurface={(surface) => setFilters({ ...filters, surface })}
              onModality={(modality) => setFilters({ ...filters, modality })}
              onMinContext={(minContextTokens) => setFilters({ ...filters, minContextTokens })}
              onMaxTtftText={(text) => {
                setMaxTtftText(text);
                setFilters((current) => withCap(current, text, "maxTtftSeconds"));
              }}
              onSort={(key) => {
                setSort(key);
                setDirection(defaultSortDirection(key));
              }}
              onTaskSize={setTaskSize}
            />
            {rows.length === 0 ? (
              <div className="empty">
                <p>Ninguna fila pasa estos filtros.</p>
                <button type="button" onClick={resetFilters}>
                  Quitar filtros
                </button>
              </div>
            ) : (
              <ModelTable
                rows={rows}
                selectedIds={selectedIds}
                detailId={detailId}
                sort={sort}
                direction={direction}
                onSort={onHeaderSort}
                onToggle={onToggle}
                onOpen={(id) => setDetailId(detailId === id ? null : id)}
                onDuel={(id) => {
                  setDuelLeft(id);
                  const other = allRows.find((row) => row.id !== id);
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
            {detail !== null ? <Detail row={detail} onClose={() => setDetailId(null)} /> : null}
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
