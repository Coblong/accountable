import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable, type Column } from "./DataTable";

interface Row {
  id: number;
  name: string;
  value: number;
  close: string | null;
}

const rows: Row[] = [
  { id: 1, name: "banana build", value: 900_000, close: "2026-12-10" },
  { id: 2, name: "Apple retainer", value: 10_000_000, close: null },
  { id: 3, name: "cherry sprint", value: 25_000, close: "2026-02-01" },
];

const columns: Column<Row>[] = [
  { id: "name", header: "Name", value: (r) => r.name, sort: "text" },
  { id: "value", header: "Value", value: (r) => r.value, sort: "number" },
  { id: "close", header: "Close date", value: (r) => r.close, sort: "date" },
];

function setup(overrides: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
  const handlers = { onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  render(
    <DataTable
      rows={rows}
      columns={columns}
      initialSort={{ id: "name" }}
      noun={{ one: "deal", many: "deals" }}
      searchLabel="Search deals"
      {...handlers}
      {...overrides}
    />,
  );
  return handlers;
}

const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);

describe("DataTable", () => {
  it("sorts by the initial column, ignoring case", () => {
    setup();
    expect(names()).toEqual(["Apple retainer", "banana build", "cherry sprint"]);
  });

  it("filters the rows as you type, ignoring case (TBL-1)", async () => {
    setup();
    await userEvent.type(screen.getByRole("searchbox", { name: "Search deals" }), "BUILD");
    expect(names()).toEqual(["banana build"]);
    expect(screen.getByText("1 deal")).toBeInTheDocument();
  });

  it("sorts ascending, then descending, when a heading is clicked (TBL-2)", async () => {
    setup();
    const valueHeading = screen.getByRole("button", { name: "Value" });
    await userEvent.click(valueHeading);
    expect(names()).toEqual(["cherry sprint", "banana build", "Apple retainer"]);
    await userEvent.click(valueHeading);
    expect(names()).toEqual(["Apple retainer", "banana build", "cherry sprint"]);
  });

  it("keeps empty values last in both directions (TBL-2)", async () => {
    setup();
    const closeHeading = screen.getByRole("button", { name: "Close date" });
    await userEvent.click(closeHeading);
    expect(names()).toEqual(["cherry sprint", "banana build", "Apple retainer"]);
    await userEvent.click(closeHeading);
    expect(names()).toEqual(["banana build", "cherry sprint", "Apple retainer"]);
  });

  it("says when nothing matches and offers to clear the search (TBL-6)", async () => {
    setup();
    const search = screen.getByRole("searchbox", { name: "Search deals" });
    await userEvent.type(search, "zzz");
    expect(screen.getByText('No deals match "zzz".')).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(search).toHaveValue("");
    expect(names()).toHaveLength(3);
  });

  it("opens the record from the row, but not from the edit and delete buttons (TBL-4)", async () => {
    const handlers = setup();
    await userEvent.click(screen.getByRole("button", { name: "Edit banana build" }));
    expect(handlers.onEdit).toHaveBeenCalledWith(rows[0]);
    await userEvent.click(screen.getByRole("button", { name: "Delete banana build" }));
    expect(handlers.onDelete).toHaveBeenCalledWith(rows[0]);
    expect(handlers.onOpen).not.toHaveBeenCalled();

    await userEvent.click(screen.getByText("banana build"));
    expect(handlers.onOpen).toHaveBeenCalledWith(rows[0]);
  });

  it("shows the empty state when there are no records", () => {
    setup({ rows: [], empty: <p>No deals yet.</p> });
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
  });
});
