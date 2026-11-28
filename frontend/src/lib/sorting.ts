// Sorting for tables (TBL-2): text ignoring case, numbers and dates as values, empty values last.

export type Compare<T> = (a: T, b: T) => number;

export const compareText: Compare<string> = (a, b) => a.localeCompare(b, "en-GB", { sensitivity: "base", numeric: true });

export const compareNumbers: Compare<number> = (a, b) => a - b;

/** ISO dates sort correctly as strings. */
export const compareDates: Compare<string> = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function emptyToUndefined<T>(value: T | null | undefined): T | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

export function isEmpty(value: unknown): boolean {
  return emptyToUndefined(value) === undefined;
}

/** Sort by a value, ascending or descending, with empty values always last. Stable. */
export function sortWithEmptyLast<Row, V>(rows: Row[], get: (row: Row) => V | null | undefined, compare: Compare<V>, descending: boolean): Row[] {
  const filled = rows.filter((row) => !isEmpty(get(row)));
  const empty = rows.filter((row) => isEmpty(get(row)));
  const sorted = [...filled].sort((a, b) => {
    const result = compare(get(a) as V, get(b) as V);
    return descending ? -result : result;
  });
  return [...sorted, ...empty];
}
