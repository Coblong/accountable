// Criterion 4: the pipeline board.
import type { Page } from "@playwright/test";
import { apiGet, expect, serverToday, test } from "./fixtures";
import { card, column, columnIds, dragCard, expectToast, money } from "./helpers";

interface Deal {
  id: number;
  name: string;
  stage: string;
  value_pence: number;
  probability: number;
  expected_pence: number;
  close_date: string | null;
  position: number;
  late: boolean;
  organization_name: string | null;
  contact_id: number | null;
}

const STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
const OPEN = STAGES.slice(0, 4);

async function deals(request: import("@playwright/test").APIRequestContext) {
  const all = await apiGet<Deal[]>(request, "/deals");
  const byStage = (stage: string) => all.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position);
  return { all, byStage };
}

const sum = (list: Deal[], key: "value_pence" | "expected_pence") => list.reduce((s, d) => s + d[key], 0);

function shortDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${d.toLocaleString("en-GB", { month: "short" })}`;
}

async function waitForMove(page: Page) {
  return page.waitForResponse((r) => r.url().includes("/move") && r.request().method() === "POST");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/pipeline");
  await expect(page.getByTestId("deal-card").first()).toBeVisible();
});

test("six columns in order, each header matching its deals (PIP-1, PIP-2)", async ({ page, request }) => {
  const { all, byStage } = await deals(request);
  await expect(page.locator("section.col")).toHaveCount(6);
  const labels = await page.locator("section.col h2").allInnerTexts();
  expect(labels.map((l) => l.toLowerCase())).toEqual(STAGES);

  for (const stage of STAGES) {
    const list = byStage(stage);
    const col = column(page, stage);
    await expect(col.getByTestId("column-count")).toHaveText(String(list.length));
    await expect(col.getByTestId("column-value")).toHaveText(money(sum(list, "value_pence")));
    if (OPEN.includes(stage)) await expect(col.getByTestId("column-expected")).toHaveText(money(sum(list, "expected_pence")));
    expect(await columnIds(page, stage)).toEqual(list.map((d) => d.id));
  }

  const open = all.filter((d) => OPEN.includes(d.stage));
  await expect(page.getByTestId("board-value")).toHaveText(money(sum(open, "value_pence")));
  await expect(page.getByTestId("board-expected")).toHaveText(money(sum(open, "expected_pence")));
});

test("late deals' cards show Late in coral before the date (DEA-2)", async ({ page, request }) => {
  const { all } = await deals(request);
  const late = all.filter((d) => d.late);
  expect(late).toHaveLength(3);
  for (const d of late) await expect(card(page, d.id).locator(".flag")).toHaveText("Late ·");
  await expect(page.locator('[data-testid="deal-card"] .flag')).toHaveCount(3);
  await expect(card(page, late[0].id).locator(".flag")).toHaveCSS("color", "rgb(181, 37, 25)");
});

test("clicking a card without dragging opens the deal", async ({ page, request }) => {
  const { byStage } = await deals(request);
  const target = byStage("proposal")[0];
  await card(page, target.id).click();
  await expect(page).toHaveURL(new RegExp(`/deals/${target.id}$`));
});

test("totals change before the server answers, and the deals list shows the new stage (PIP-3, PIP-4)", async ({ page, request }) => {
  const { all, byStage } = await deals(request);
  const moving = byStage("proposal")[0];
  const open = all.filter((d) => OPEN.includes(d.stage));
  const expectedAfter = sum(open, "expected_pence") - moving.expected_pence + Math.floor((moving.value_pence * 75 + 50) / 100);

  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/deals/*/move", async (route) => {
    await held;
    await route.continue();
  });

  await dragCard(page, card(page, moving.id), card(page, byStage("negotiation")[0].id));

  // The request is still held, but the board has moved.
  await expect(column(page, "negotiation").getByTestId("column-count")).toHaveText(String(byStage("negotiation").length + 1));
  await expect(column(page, "proposal").getByTestId("column-count")).toHaveText(String(byStage("proposal").length - 1));
  await expect(page.getByTestId("board-expected")).toHaveText(money(expectedAfter));
  await expect(column(page, "negotiation").getByTestId("column-value")).toHaveText(
    money(sum(byStage("negotiation"), "value_pence") + moving.value_pence),
  );

  const response = waitForMove(page);
  release();
  expect((await response).ok()).toBeTruthy();
  await page.unroute("**/api/deals/*/move");

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Deals" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Deals" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search deals" }).fill(moving.organization_name!);
  const row = page.locator("table.data tbody tr").filter({ hasText: moving.name });
  await expect(row).toContainText("Negotiation");
  await expect(row).toContainText("75%");
});

test("dragging to Won sets the close date to today and the open totals drop (PIP-2, STG-4)", async ({ page, request }) => {
  const { all, byStage } = await deals(request);
  const today = await serverToday(request);
  const moving = byStage("negotiation")[0];
  const openValue = sum(all.filter((d) => OPEN.includes(d.stage)), "value_pence");

  const response = waitForMove(page);
  await dragCard(page, card(page, moving.id), card(page, byStage("won")[0].id), "top");
  await response;

  await expect(column(page, "won").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  await expect(card(page, moving.id)).toContainText(shortDate(today));
  await expect(page.getByTestId("board-value")).toHaveText(money(openValue - moving.value_pence));
  const updated = await apiGet<Deal>(request, `/deals/${moving.id}`);
  expect(updated.stage).toBe("won");
  expect(updated.close_date).toBe(today);
  expect(updated.probability).toBe(100);
});

test("a card dropped lower in its own column stays there after a reload (PIP-3)", async ({ page, request }) => {
  const { byStage } = await deals(request);
  const ids = byStage("new").map((d) => d.id);
  const response = waitForMove(page);
  await dragCard(page, card(page, ids[0]), card(page, ids[2]), "bottom");
  await response;
  const expected = [ids[1], ids[2], ids[0], ...ids.slice(3)];
  expect(await columnIds(page, "new")).toEqual(expected);
  await page.reload();
  await expect(page.getByTestId("deal-card").first()).toBeVisible();
  expect(await columnIds(page, "new")).toEqual(expected);
});

test("a card dropped between two cards in another column stays there after a reload (PIP-3)", async ({ page, request }) => {
  const { byStage } = await deals(request);
  const moving = byStage("qualified")[1];
  const target = byStage("negotiation").map((d) => d.id);
  const response = waitForMove(page);
  await dragCard(page, card(page, moving.id), card(page, target[1]), "top");
  await response;
  const expected = [target[0], moving.id, ...target.slice(1)];
  expect(await columnIds(page, "negotiation")).toEqual(expected);
  await page.reload();
  await expect(page.getByTestId("deal-card").first()).toBeVisible();
  expect(await columnIds(page, "negotiation")).toEqual(expected);
  expect(await columnIds(page, "qualified")).not.toContain(moving.id);
});

test("a card can be moved with the keyboard: Space, arrow keys, Space (PIP-6)", async ({ page, request }) => {
  const { byStage } = await deals(request);
  const moving = byStage("new")[0];
  await card(page, moving.id).focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(150);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(250);
  await expect(page.getByText(`${moving.name} is over the Qualified column`)).toBeAttached();
  const response = waitForMove(page);
  await page.keyboard.press("Space");
  await response;
  await expect(column(page, "qualified").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  const updated = await apiGet<Deal>(request, `/deals/${moving.id}`);
  expect(updated.stage).toBe("qualified");
  expect(updated.probability).toBe(25);

  // Enter opens the deal.
  await card(page, moving.id).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/deals/${moving.id}$`));
});

test("a move the server refuses goes back, with an error message (PIP-4)", async ({ page, request, allowConsole }) => {
  allowConsole.push(/status of 500/);
  const { all, byStage } = await deals(request);
  const moving = byStage("proposal")[0];
  const openExpected = sum(all.filter((d) => OPEN.includes(d.stage)), "expected_pence");
  await page.route("**/api/deals/*/move", (route) => route.fulfill({ status: 500, body: "{}", contentType: "application/json" }));

  await dragCard(page, card(page, moving.id), card(page, byStage("negotiation")[0].id));
  await expectToast(page, "Couldn't move the deal");
  await expect(column(page, "proposal").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  expect(await columnIds(page, "proposal")).toEqual(byStage("proposal").map((d) => d.id));
  await expect(page.getByTestId("board-expected")).toHaveText(money(openExpected));
  await page.unroute("**/api/deals/*/move");
});

test("a refused move puts back only its own card, not a later move still waiting (PIP-4)", async ({ page, request, allowConsole }) => {
  allowConsole.push(/status of 500/);
  const { byStage } = await deals(request);
  const first = byStage("proposal")[0];
  const second = byStage("new")[0];

  let refuseFirst!: () => void;
  let releaseSecond!: () => void;
  const firstHeld = new Promise<void>((resolve) => (refuseFirst = resolve));
  const secondHeld = new Promise<void>((resolve) => (releaseSecond = resolve));
  await page.route("**/api/deals/*/move", async (route) => {
    if (route.request().url().includes(`/deals/${first.id}/move`)) {
      await firstHeld;
      await route.fulfill({ status: 500, body: "{}", contentType: "application/json" });
    } else {
      await secondHeld;
      await route.continue();
    }
  });

  await dragCard(page, card(page, first.id), card(page, byStage("negotiation")[0].id));
  await expect(column(page, "negotiation").locator(`[data-deal-id="${first.id}"]`)).toBeVisible();
  await dragCard(page, card(page, second.id), card(page, byStage("qualified")[0].id));
  await expect(column(page, "qualified").locator(`[data-deal-id="${second.id}"]`)).toBeVisible();

  refuseFirst();
  await expectToast(page, "Couldn't move the deal");
  await expect(column(page, "proposal").locator(`[data-deal-id="${first.id}"]`)).toBeVisible();
  // The second move is still waiting for the server, and stays where it was dropped.
  await expect(column(page, "qualified").locator(`[data-deal-id="${second.id}"]`)).toBeVisible();

  const response = waitForMove(page);
  releaseSecond();
  expect((await response).ok()).toBeTruthy();
  await page.unroute("**/api/deals/*/move");

  await page.reload();
  await expect(column(page, "qualified").locator(`[data-deal-id="${second.id}"]`)).toBeVisible();
  await expect(column(page, "proposal").locator(`[data-deal-id="${first.id}"]`)).toBeVisible();
});

test("a deal added from a column starts at that stage, at the top (PIP-5)", async ({ page }) => {
  await page.getByRole("button", { name: "Add deal to Qualified" }).click();
  const dialog = page.getByRole("dialog", { name: "Add deal" });
  await expect(dialog.getByLabel("Stage")).toHaveValue("qualified");
  await expect(dialog.getByLabel("Probability")).toHaveValue("25");
  await dialog.getByLabel("Name").fill("Pilot integration");
  await dialog.getByLabel("Value").fill("9000");
  await dialog.getByRole("button", { name: "Add deal" }).click();
  await expectToast(page, "Deal added");
  await expect(column(page, "qualified").getByTestId("deal-card").first()).toContainText("Pilot integration");
});

test("search and the Late filter hide cards but not totals (PIP-7)", async ({ page, request }) => {
  const { all } = await deals(request);
  const boardValue = await page.getByTestId("board-value").innerText();
  const proposalValue = await column(page, "proposal").getByTestId("column-value").innerText();

  await page.getByRole("searchbox", { name: "Search deals" }).fill("marrow");
  const marrow = all.filter((d) => d.organization_name === "Marrow Bio");
  await expect(page.getByTestId("deal-card")).toHaveCount(marrow.length);
  await expect(page.getByTestId("board-value")).toHaveText(boardValue);
  await expect(column(page, "proposal").getByTestId("column-value")).toHaveText(proposalValue);

  await page.getByRole("searchbox", { name: "Search deals" }).fill("");
  await page.getByRole("group", { name: "Show deals" }).getByRole("button", { name: "Late" }).click();
  await expect(page.getByTestId("deal-card")).toHaveCount(3);
  await expect(page.getByTestId("board-value")).toHaveText(boardValue);

  await page.getByRole("group", { name: "Show deals" }).getByRole("button", { name: "Closing this month" }).click();
  const today = await serverToday(request);
  const thisMonth = all.filter((d) => OPEN.includes(d.stage) && d.close_date?.slice(0, 7) === today.slice(0, 7));
  await expect(page.getByTestId("deal-card")).toHaveCount(thisMonth.length);
});

test("a card dropped among hidden cards goes just below the visible card above it (PIP-7)", async ({ page, request }) => {
  const { byStage } = await deals(request);
  const proposal = byStage("proposal").map((d) => d.id);
  const lateQualified = byStage("qualified").find((d) => d.late)!;
  const lateProposal = byStage("proposal").find((d) => d.late)!;

  await page.getByRole("group", { name: "Show deals" }).getByRole("button", { name: "Late" }).click();
  await expect(page.getByTestId("deal-card")).toHaveCount(3);

  const response = waitForMove(page);
  await dragCard(page, card(page, lateQualified.id), card(page, lateProposal.id), "under");
  await response;

  await page.getByRole("group", { name: "Show deals" }).getByRole("button", { name: "All" }).click();
  const at = proposal.indexOf(lateProposal.id) + 1;
  const expected = [...proposal.slice(0, at), lateQualified.id, ...proposal.slice(at)];
  expect(await columnIds(page, "proposal")).toEqual(expected);
  await page.reload();
  await expect(page.getByTestId("deal-card").first()).toBeVisible();
  expect(await columnIds(page, "proposal")).toEqual(expected);
});
