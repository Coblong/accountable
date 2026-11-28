import type { Locator, Page } from "@playwright/test";
import { expect } from "./fixtures";

/** The text of the first cell in each body row of the table. */
export async function firstColumn(page: Page): Promise<string[]> {
  return page.locator("table.data tbody tr td:first-child").allInnerTexts();
}

export function row(page: Page, name: string): Locator {
  return page.locator("table.data tbody tr").filter({ has: page.locator("td:first-child", { hasText: name }) });
}

export async function search(page: Page, label: string, text: string) {
  await page.getByRole("searchbox", { name: label }).fill(text);
}

/** Pick an option in a searchable dropdown (SearchSelect). */
export async function choose(page: Page, field: string, option: string) {
  await page.getByRole("combobox", { name: field }).click();
  await page.getByRole("option", { name: option }).first().click();
}

export async function expectToast(page: Page, text: string | RegExp) {
  await expect(page.locator(".toast").filter({ hasText: text }).first()).toBeVisible();
}

/** A pipeline card by deal ID. */
export function card(page: Page, id: number): Locator {
  return page.locator(`[data-testid="deal-card"][data-deal-id="${id}"]`);
}

export function column(page: Page, stage: string): Locator {
  return page.getByTestId(`column-${stage}`);
}

/** The deal IDs in a column, top to bottom, as shown. */
export async function columnIds(page: Page, stage: string): Promise<number[]> {
  const ids = await column(page, stage).locator('[data-testid="deal-card"]').evaluateAll((els) => els.map((el) => Number(el.getAttribute("data-deal-id"))));
  return ids;
}

/**
 * Drag with real pointer movement in small steps, which dnd-kit needs.
 * `where` picks the top or bottom edge of the target, or its middle.
 */
/**
 * Drag `source` to a point on `target`: its top edge, middle or bottom edge, or the empty
 * space just under it ("under"). Near the bottom edge is ambiguous when the dragged card is
 * as tall as the target, because the target slides down to make room.
 */
export async function dragCard(page: Page, source: Locator, target: Locator, where: "top" | "middle" | "bottom" | "under" = "middle") {
  const from = await source.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error("Can't see the card or the target");
  const startX = from.x + from.width / 2;
  const startY = from.y + from.height / 2;
  const endX = to.x + to.width / 2;
  const endY = where === "top" ? to.y + 4 : where === "bottom" ? to.y + to.height - 4 : where === "under" ? to.y + to.height + 24 : to.y + to.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 4, startY + 8, { steps: 4 });
  await page.mouse.move(endX, endY, { steps: 25 });
  await page.mouse.move(endX, endY + (where === "top" ? -2 : 2), { steps: 4 });
  await page.waitForTimeout(150);
  await page.mouse.up();
}

/** Parse "£12,500" or "£12,500.50" to pence. */
export function pence(text: string): number {
  const cleaned = text.replace(/[£,\s]/g, "");
  const [whole, fraction = ""] = cleaned.split(".");
  return Number(`${whole}${fraction.padEnd(2, "0")}`);
}

export function money(p: number): string {
  const pounds = Math.floor(p / 100);
  const rest = p % 100;
  const whole = `£${pounds.toLocaleString("en-GB")}`;
  return rest ? `${whole}.${String(rest).padStart(2, "0")}` : whole;
}
