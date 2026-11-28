// Pure board logic for the pipeline. moveCard mirrors the backend's move, so the
// optimistic update shows what the server will save.

import type { Deal, Stage } from "../api/types";
import { inMonthOf, isLate } from "./dates";

export const STAGES: Stage[] = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
export const OPEN_STAGES: Stage[] = ["new", "qualified", "proposal", "negotiation"];

/** A copy of STG-1 for optimistic updates only; the backend and /api/meta own the real values. */
export const USUAL_PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

export type BoardFilter = "all" | "late" | "month";

export interface Totals {
  count: number;
  value: number;
  expected: number;
}

/** STG-8, rounded half up to whole pence, the same as the backend. */
export function expectedPence(valuePence: number, probability: number): number {
  return Math.floor((valuePence * probability + 50) / 100);
}

const byPosition = (a: Deal, b: Deal) => a.position - b.position || a.id - b.id;

export function groupByStage(deals: Deal[]): Record<Stage, Deal[]> {
  const columns = Object.fromEntries(STAGES.map((s) => [s, [] as Deal[]])) as Record<Stage, Deal[]>;
  for (const deal of deals) columns[deal.stage].push(deal);
  for (const stage of STAGES) columns[stage].sort(byPosition);
  return columns;
}

export function columnTotals(deals: Deal[]): Totals {
  return {
    count: deals.length,
    value: deals.reduce((sum, d) => sum + d.value_pence, 0),
    expected: deals.reduce((sum, d) => sum + d.expected_pence, 0),
  };
}

/** PIP-2: open deals only. */
export function boardTotals(deals: Deal[]): Totals {
  return columnTotals(deals.filter((d) => OPEN_STAGES.includes(d.stage)));
}

/**
 * Move a card to `index` in the target column, where `index` counts places without the
 * card. Applies STG-2 and STG-4 when the stage changes, and renumbers both columns.
 */
export function moveCard(
  deals: Deal[],
  id: number,
  stage: Stage,
  index: number,
  today: string,
  usual: Record<Stage, number> = USUAL_PROBABILITY,
): Deal[] {
  const card = deals.find((d) => d.id === id);
  if (!card) return deals;

  let moved: Deal = { ...card };
  if (card.stage !== stage) {
    const probability = usual[stage];
    const close_date = stage === "won" || stage === "lost" ? today : card.close_date;
    moved = { ...moved, stage, probability, close_date, expected_pence: expectedPence(card.value_pence, probability) };
    moved.late = isLate(moved, today);
  }

  const columns = groupByStage(deals.filter((d) => d.id !== id));
  const target = columns[stage];
  target.splice(Math.max(0, Math.min(index, target.length)), 0, moved);

  const positions = new Map<number, number>();
  for (const s of new Set([card.stage, stage])) columns[s].forEach((d, i) => positions.set(d.id, i));

  return [...deals.filter((d) => d.id !== id), moved].map((d) => {
    const base = d.id === id ? moved : d;
    const position = positions.get(d.id);
    return position === undefined || position === base.position ? base : { ...base, position };
  });
}

/**
 * Put back one card whose move the server refused (PIP-4), as it was in `previous`.
 * Other moves made since, which may still be on their way to the server, stay as they are.
 */
export function undoMove(deals: Deal[], previous: Deal[], id: number): Deal[] {
  const before = previous.find((d) => d.id === id);
  if (!before) return deals;
  const index = groupByStage(previous)[before.stage].findIndex((d) => d.id === id);
  // moveCard renumbers both columns. The card's own fields come back from `previous`, so the
  // date moveCard would use for a close date doesn't matter here.
  return moveCard(deals, id, before.stage, index, "").map((d) =>
    d.id === id ? { ...before, position: d.position } : d,
  );
}

/** PIP-7: the search box and the All / Late / Closing this month buttons. */
export function matchesFilter(deal: Deal, search: string, filter: BoardFilter, today: string): boolean {
  const query = search.trim().toLowerCase();
  if (query) {
    const haystack = [deal.name, deal.organization_name, deal.contact_name].filter(Boolean).join(" ").toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (filter === "late") return isLate(deal, today);
  if (filter === "month") return OPEN_STAGES.includes(deal.stage) && inMonthOf(deal.close_date, today);
  return true;
}

/**
 * Where a drop among hidden cards lands in the full column (PIP-7): just below the
 * visible card above it, or at the top when dropped above every visible card.
 * Both lists leave out the card being moved.
 */
export function fullIndexForDrop(fullColumnIds: number[], visibleIds: number[], visibleIndex: number): number {
  if (visibleIndex <= 0 || visibleIds.length === 0) return 0;
  const above = visibleIds[Math.min(visibleIndex, visibleIds.length) - 1];
  return fullColumnIds.indexOf(above) + 1;
}
