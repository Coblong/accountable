// Criteria 2, 3 and 4 for the deals table and deal pages.
import { apiGet, expect, test } from "./fixtures";
import { choose, expectToast, firstColumn, row, search } from "./helpers";

interface DealRow {
  id: number;
  name: string;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  close_date: string | null;
  late: boolean;
  stage: string;
}

const closeDates = (page: import("@playwright/test").Page) => page.locator("table.data tbody tr td:nth-child(8)").allInnerTexts();

test("the table has the DEA-1 columns and opens sorted by close date, soonest first (TBL-5)", async ({ page, request }) => {
  await page.goto("/deals");
  await expect(page.locator("table.data thead th")).toHaveText([
    "Name",
    "Organisation",
    "Contact",
    "Stage",
    "Value",
    "Probability",
    "Expected",
    "Close date",
    "Actions",
  ]);
  await expect(page.locator("th[aria-sort='ascending']")).toHaveText("Close date");
  const deals = await apiGet<DealRow[]>(request, "/deals");
  const dated = deals.filter((d) => d.close_date).sort((a, b) => a.close_date!.localeCompare(b.close_date!));
  const cells = await closeDates(page);
  expect(cells).toHaveLength(30);
  expect(cells.at(-1)).toBe(""); // the deal with no close date is last
  const firstRow = page.locator("table.data tbody tr").first();
  await expect(firstRow).toContainText(dated[0].contact_name!);
});

test("add a deal with no organisation, find it, and sort by value and close date", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  const dialog = page.getByRole("dialog", { name: "Add deal" });
  await dialog.getByLabel("Name").fill("Data audit");
  await dialog.getByLabel("Value").fill("2,750");
  await expect(dialog.getByLabel("Probability")).toHaveValue("10");
  await dialog.getByRole("button", { name: "Add deal" }).click();
  await expectToast(page, "Deal added");
  await expect(page.getByText("31 deals")).toBeVisible();

  await search(page, "Search deals", "data AUDIT");
  expect(await firstColumn(page)).toEqual(["Data audit"]);
  await expect(row(page, "Data audit")).toContainText("£2,750");
  await expect(row(page, "Data audit")).toContainText("£275");
  await search(page, "Search deals", "");

  // Value sorts as money, not text.
  await page.getByRole("button", { name: "Value" }).click();
  await expect(page.locator("table.data tbody tr").first()).toContainText("Data audit");
  await page.getByRole("button", { name: "Value" }).click();
  await expect(page.locator("table.data tbody tr").first()).toContainText("£48,000");

  // Close date, both ways: deals with no close date stay last.
  await page.getByRole("button", { name: "Close date" }).click();
  await expect(page.locator("th[aria-sort='ascending']")).toHaveText("Close date");
  expect((await closeDates(page)).at(-1)).toBe("");
  await page.getByRole("button", { name: "Close date" }).click();
  await expect(page.locator("th[aria-sort='descending']")).toHaveText("Close date");
  const cells = await closeDates(page);
  expect(cells.slice(-2)).toEqual(["", ""]);
  expect(cells[0]).not.toBe("");
});

test("late deals have the Late tag in the table (DEA-2)", async ({ page, request }) => {
  const deals = await apiGet<DealRow[]>(request, "/deals");
  const late = deals.filter((d) => d.late);
  expect(late).toHaveLength(3);
  await page.goto("/deals");
  await expect(page.locator("table.data tbody tr").filter({ hasText: "Late" })).toHaveCount(3);
  for (const deal of late) {
    await expect(page.locator("table.data tbody tr").filter({ hasText: deal.contact_name! })).toContainText("Late");
  }
});

test("a probability set by hand is kept after a reload (STG-3)", async ({ page }) => {
  await page.goto("/deals");
  await search(page, "Search deals", "Mobile MVP");
  await row(page, "Mobile MVP").getByRole("button", { name: "Edit Mobile MVP" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit deal" });
  await dialog.getByLabel("Probability").fill("40");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expectToast(page, "Deal saved");
  await page.reload();
  await search(page, "Search deals", "Mobile MVP");
  await expect(row(page, "Mobile MVP")).toContainText("40%");
  await expect(row(page, "Mobile MVP")).toContainText("Qualified");
});

test("a deal's page shows its details, stage pill, links and timeline (DEA-3)", async ({ page }) => {
  await page.goto("/deals");
  await search(page, "Search deals", "Marketplace MVP");
  await row(page, "Marketplace MVP").locator("td").nth(4).click();
  await expect(page.getByRole("heading", { level: 1, name: "Marketplace MVP" })).toBeVisible();
  await expect(page.locator(".page-title-row .pill")).toHaveText("Negotiation");
  const details = page.getByRole("region", { name: "Details" });
  await expect(details.getByRole("link", { name: "Stallholder" })).toBeVisible();
  await expect(details.getByRole("link", { name: "Maya Collins" })).toBeVisible();
  await expect(details).toContainText("£31,000");
  await expect(details).toContainText("75%");
  await expect(details).toContainText("£23,250");
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText("Moved from Proposal to Negotiation");

  // A deal can also be saved with an organisation chosen from the dropdown.
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit deal" });
  await choose(page, "Organisation", "Kiln Analytics");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(details.getByRole("link", { name: "Kiln Analytics" })).toBeVisible();
});

test("deleting a deal deletes its activities, from the contact's timeline too (DEL-3)", async ({ page, request }) => {
  const deals = await apiGet<DealRow[]>(request, "/deals");
  const deal = deals.find((d) => d.name === "Marketplace MVP")!;
  const impact = await apiGet<{ activities: number }>(request, `/deals/${deal.id}/delete-impact`);
  expect(impact.activities).toBeGreaterThan(0);

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Delete Marketplace MVP?" });
  await expect(dialog).toContainText(`Its ${impact.activities} activities will be deleted too`);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(page.getByText("29 deals")).toBeVisible();

  const contact = await apiGet<{ timeline: { deal: { id: number } | null }[] }>(request, `/contacts/${deal.contact_id}`);
  expect(contact.timeline.filter((a) => a.deal?.id === deal.id)).toEqual([]);
  await page.goto(`/contacts/${deal.contact_id}`);
  await expect(page.getByRole("region", { name: "Timeline" })).not.toContainText("Moved from Proposal to Negotiation");
});
