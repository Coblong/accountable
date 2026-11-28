import { describe, expect, it } from "vitest";
import type { Deal, Stage } from "../api/types";
import {
  boardTotals,
  columnTotals,
  expectedPence,
  fullIndexForDrop,
  groupByStage,
  matchesFilter,
  moveCard,
  undoMove,
  USUAL_PROBABILITY,
} from "./pipeline";

const TODAY = "2026-11-27";

let nextId = 1;
function deal(stage: Stage, position: number, over: Partial<Deal> = {}): Deal {
  const id = over.id ?? nextId++;
  const probability = over.probability ?? USUAL_PROBABILITY[stage];
  const value_pence = over.value_pence ?? 1_000_000;
  return {
    id,
    name: `Deal ${id}`,
    organization_id: null,
    organization_name: null,
    contact_id: null,
    contact_name: null,
    stage,
    value_pence,
    probability,
    close_date: null,
    position,
    expected_pence: expectedPence(value_pence, probability),
    late: false,
    created_at: "",
    updated_at: "",
    ...over,
  };
}

const ids = (deals: Deal[]) => deals.map((d) => d.id);

describe("grouping and totals", () => {
  it("keeps the position order in each column", () => {
    const a = deal("new", 1, { id: 101 });
    const b = deal("new", 0, { id: 102 });
    const c = deal("won", 0, { id: 103 });
    const columns = groupByStage([a, b, c]);
    expect(ids(columns.new)).toEqual([102, 101]);
    expect(ids(columns.won)).toEqual([103]);
    expect(columns.lost).toEqual([]);
  });

  it("adds up a column's value and expected revenue", () => {
    const deals = [deal("proposal", 0, { value_pence: 3_500_000 }), deal("proposal", 1, { value_pence: 3_333 * 100, probability: 33 })];
    expect(columnTotals(deals)).toEqual({ count: 2, value: 3_500_000 + 333_300, expected: 1_750_000 + 109_989 });
  });

  it("leaves Won and Lost out of the board's totals (PIP-2)", () => {
    const deals = [deal("new", 0, { value_pence: 100_000 }), deal("won", 0, { value_pence: 900_000 }), deal("lost", 0, { value_pence: 500_000 })];
    expect(boardTotals(deals)).toEqual({ count: 1, value: 100_000, expected: 10_000 });
  });

  it("rounds expected revenue half up to whole pence, like the backend", () => {
    expect(expectedPence(2, 25)).toBe(1);
    expect(expectedPence(333, 25)).toBe(83);
  });
});

describe("moveCard", () => {
  it("reorders within a column", () => {
    const deals = [deal("new", 0, { id: 1 }), deal("new", 1, { id: 2 }), deal("new", 2, { id: 3 })];
    const moved = groupByStage(moveCard(deals, 1, "new", 2, TODAY));
    expect(ids(moved.new)).toEqual([2, 3, 1]);
    expect(moved.new.map((d) => d.position)).toEqual([0, 1, 2]);
  });

  it("moves across columns, updating stage, probability and order as the backend would", () => {
    const deals = [
      deal("proposal", 0, { id: 1, close_date: "2026-12-10" }),
      deal("proposal", 1, { id: 2 }),
      deal("negotiation", 0, { id: 3 }),
      deal("negotiation", 1, { id: 4 }),
    ];
    const after = moveCard(deals, 1, "negotiation", 1, TODAY);
    const columns = groupByStage(after);
    expect(ids(columns.proposal)).toEqual([2]);
    expect(columns.proposal[0].position).toBe(0);
    expect(ids(columns.negotiation)).toEqual([3, 1, 4]);
    expect(columns.negotiation.map((d) => d.position)).toEqual([0, 1, 2]);
    const card = after.find((d) => d.id === 1)!;
    expect(card.probability).toBe(75);
    expect(card.expected_pence).toBe(750_000);
    expect(card.close_date).toBe("2026-12-10");
  });

  it("sets the close date to today when moved to Won or Lost", () => {
    const deals = [deal("negotiation", 0, { id: 1, close_date: "2026-11-20", late: true })];
    const card = moveCard(deals, 1, "won", 0, TODAY)[0];
    expect(card.close_date).toBe(TODAY);
    expect(card.probability).toBe(100);
    expect(card.late).toBe(false);
  });

  it("keeps a hand-set probability when the card stays in its column", () => {
    const deals = [deal("proposal", 0, { id: 1, probability: 35 }), deal("proposal", 1, { id: 2 })];
    expect(moveCard(deals, 1, "proposal", 1, TODAY).find((d) => d.id === 1)!.probability).toBe(35);
  });

  it("puts a card last when the index is past the end", () => {
    const deals = [deal("new", 0, { id: 1 }), deal("new", 1, { id: 2 })];
    expect(ids(groupByStage(moveCard(deals, 1, "new", 99, TODAY)).new)).toEqual([2, 1]);
  });
});

describe("matchesFilter (PIP-7)", () => {
  const d = deal("proposal", 0, {
    name: "MVP build",
    organization_name: "Tidewater Pay",
    contact_name: "Ruby Fenn",
    close_date: "2026-11-20",
    late: true,
  });

  it("searches the name, organisation and contact, ignoring case", () => {
    expect(matchesFilter(d, "mvp", "all", TODAY)).toBe(true);
    expect(matchesFilter(d, "TIDEWATER", "all", TODAY)).toBe(true);
    expect(matchesFilter(d, "ruby", "all", TODAY)).toBe(true);
    expect(matchesFilter(d, "kiln", "all", TODAY)).toBe(false);
    expect(matchesFilter(d, "  ", "all", TODAY)).toBe(true);
  });

  it("filters to late deals", () => {
    expect(matchesFilter(d, "", "late", TODAY)).toBe(true);
    expect(matchesFilter({ ...d, close_date: "2026-12-01" }, "", "late", TODAY)).toBe(false);
  });

  it("filters to open deals closing this month", () => {
    expect(matchesFilter(d, "", "month", TODAY)).toBe(true);
    expect(matchesFilter({ ...d, close_date: "2026-11-30" }, "", "month", TODAY)).toBe(true);
    expect(matchesFilter({ ...d, close_date: "2026-12-01" }, "", "month", TODAY)).toBe(false);
    expect(matchesFilter({ ...d, close_date: null }, "", "month", TODAY)).toBe(false);
    expect(matchesFilter({ ...d, stage: "won", close_date: "2026-11-06" }, "", "month", TODAY)).toBe(false);
  });
});

describe("fullIndexForDrop (PIP-7)", () => {
  // Column A B C D E, with B and D hidden by a filter.
  const full = [1, 2, 3, 4, 5];
  const visible = [1, 3, 5];

  it("puts a drop at the top at the top", () => {
    expect(fullIndexForDrop(full, visible, 0)).toBe(0);
  });

  it("puts a drop below a visible card just below it, before hidden cards after it", () => {
    expect(fullIndexForDrop(full, visible, 1)).toBe(1); // below A, before hidden B
    expect(fullIndexForDrop(full, visible, 2)).toBe(3); // below C, before hidden D
  });

  it("puts a drop at the bottom just below the last visible card", () => {
    expect(fullIndexForDrop(full, visible, 3)).toBe(5);
    expect(fullIndexForDrop([1, 2, 3], [1], 1)).toBe(1);
  });

  it("works with nothing hidden or an empty column", () => {
    expect(fullIndexForDrop([1, 2, 3], [1, 2, 3], 2)).toBe(2);
    expect(fullIndexForDrop([], [], 0)).toBe(0);
    expect(fullIndexForDrop([7, 8], [], 0)).toBe(0);
  });
});

describe("undoMove (PIP-4)", () => {
  it("puts back only the refused card, keeping a later move that's still waiting", () => {
    const a = deal("proposal", 0, { id: 901, probability: 60, close_date: "2026-12-10" });
    const p1 = deal("proposal", 1, { id: 902 });
    const n1 = deal("negotiation", 0, { id: 903 });
    const b = deal("new", 0, { id: 904 });
    const q1 = deal("qualified", 0, { id: 905 });
    const start = [a, p1, n1, b, q1];

    const afterA = moveCard(start, a.id, "won", 0, TODAY);
    const afterB = moveCard(afterA, b.id, "qualified", 1, TODAY);

    // A's move fails while B's is still waiting.
    const undone = undoMove(afterB, start, a.id);
    const columns = groupByStage(undone);

    expect(columns.proposal.map((d) => d.id)).toEqual([901, 902]);
    expect(columns.proposal.map((d) => d.position)).toEqual([0, 1]);
    expect(columns.won).toEqual([]);
    expect(columns.qualified.map((d) => d.id)).toEqual([905, 904]);
    expect(columns.new).toEqual([]);

    const back = undone.find((d) => d.id === a.id)!;
    expect(back).toMatchObject({ stage: "proposal", probability: 60, close_date: "2026-12-10", position: 0 });
  });

  it("leaves the board alone when the card isn't in the earlier list", () => {
    const start = [deal("new", 0, { id: 950 })];
    expect(undoMove(start, [], 950)).toBe(start);
  });
});
