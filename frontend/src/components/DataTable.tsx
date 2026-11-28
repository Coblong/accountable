import {
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { compareDates, compareNumbers, compareText, emptyToUndefined } from "../lib/sorting";
import { IconButton } from "./Button";

export type SortKind = "text" | "number" | "date";

export interface Column<T> {
  id: string;
  header: string;
  /** The value used to sort and search. Null or blank counts as empty. */
  value: (row: T) => string | number | null;
  sort: SortKind;
  cell?: (row: T) => ReactNode;
  align?: "right";
  className?: string;
  /** Whether the search box looks at this column. Text columns are searched by default. */
  searchable?: boolean;
}

interface Props<T extends { id: number }> {
  rows: T[];
  columns: Column<T>[];
  initialSort: { id: string; desc?: boolean };
  noun: { one: string; many: string };
  searchLabel: string;
  onOpen: (row: T) => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  toolbar?: ReactNode;
  /** Shown when there are no records at all. */
  empty?: ReactNode;
  /** Shown when nothing matches; defaults to offering to clear the search. */
  noMatches?: ReactNode;
}

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });

const COMPARE = {
  text: (a: unknown, b: unknown) => compareText(String(a), String(b)),
  number: (a: unknown, b: unknown) => compareNumbers(Number(a), Number(b)),
  date: (a: unknown, b: unknown) => compareDates(String(a), String(b)),
};

/** A table with search, sorting by heading, and edit and delete on each row (TBL-1 to TBL-6). */
export function DataTable<T extends { id: number }>(props: Props<T>) {
  const { rows, columns, initialSort, noun, searchLabel, onOpen, onEdit, onDelete, toolbar, empty, noMatches } = props;
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: initialSort.id, desc: Boolean(initialSort.desc) }]);

  const tableColumns = useMemo(
    () =>
      columns.map((col) => ({
        id: col.id,
        header: col.header,
        accessorFn: (row: T) => emptyToUndefined(col.value(row)),
        sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }, id: string) =>
          COMPARE[col.sort](a.getValue(id), b.getValue(id)),
        sortUndefined: "last" as const,
        sortDescFirst: false,
      })),
    [columns],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    const searched = columns.filter((c) => c.searchable ?? c.sort === "text");
    return rows.filter((row) => searched.some((c) => String(c.value(row) ?? "").toLowerCase().includes(query)));
  }, [rows, columns, search]);

  const table = useTable({
    features,
    // The column shapes match TanStack's; its generics are stricter than this generic component needs.
    columns: tableColumns as never,
    data: filtered,
    getRowId: (row: T) => String(row.id),
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    enableMultiSort: false,
  });

  const sortedRows = table.getRowModel().rows.map((r) => r.original as T);
  const headers = table.getHeaderGroups()[0]?.headers ?? [];
  const byId = new Map(columns.map((c) => [c.id, c]));

  return (
    <div className="table-panel">
      <div className="table-tools">
        <div className="search">
          <Search size={16} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder={searchLabel}
            aria-label={searchLabel}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {toolbar}
        <span className="label table-count" aria-live="polite">
          {sortedRows.length} {sortedRows.length === 1 ? noun.one : noun.many}
        </span>
      </div>

      {rows.length === 0 && empty ? (
        empty
      ) : sortedRows.length === 0 ? (
        (noMatches ?? (
          <div className="table-empty" role="status">
            <span>No {noun.many} match "{search}".</span>
            <button type="button" className="link-btn" onClick={() => setSearch("")}>
              Clear search
            </button>
          </div>
        ))
      ) : (
        <table className="data">
          <thead>
            <tr>
              {headers.map((header) => {
                const col = byId.get(header.column.id)!;
                const sorted = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    className={`label ${col.align === "right" ? "num" : ""}`}
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}
                  >
                    <button
                      type="button"
                      className="sort-btn"
                      data-sorted={Boolean(sorted)}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {col.header}
                      {sorted === "asc" && <ArrowUp size={12} aria-hidden="true" />}
                      {sorted === "desc" && <ArrowDown size={12} aria-hidden="true" />}
                    </button>
                  </th>
                );
              })}
              <th className="label num">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={row.id} className="clickable" onClick={() => onOpen(row)}>
                {columns.map((col) => (
                  <td key={col.id} className={`${col.align === "right" ? "num" : ""} ${col.className ?? ""}`.trim()}>
                    {col.cell ? col.cell(row) : (col.value(row) ?? "")}
                  </td>
                ))}
                <td className="num">
                  <div className="row-actions" onClick={(e) => e.stopPropagation()}>
                    <IconButton label={`Edit ${rowName(row)}`} onClick={() => onEdit(row)}>
                      <Pencil size={16} aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Delete ${rowName(row)}`} onClick={() => onDelete(row)}>
                      <Trash2 size={16} aria-hidden="true" />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function rowName(row: unknown): string {
  return (row as { name?: string }).name ?? "row";
}
