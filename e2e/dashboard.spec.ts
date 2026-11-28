// Criteria 6 and 7: the dashboard's figures and charts.
import { apiGet, expect, serverToday, test } from "./fixtures";
import { expectToast, money } from "./helpers";

interface Dashboard {
  headline: {
    open_value_pence: number;
    open_count: number;
    late_count: number;
    expected_pence: number;
    won_this_month_pence: number;
    won_12m_pence: number;
    win_rate: number | null;
  };
  revenue_by_month: { revenue_pence: number }[];
  follow_ups: { overdue: { id: number; description: string }[]; upcoming: unknown[] };
  recent_activity: unknown[];
}

interface Deal {
  id: number;
  stage: string;
  value_pence: number;
  close_date: string | null;
}

test("the headline figures match GET /api/dashboard, which the page calls once (DSH-2, DSH-8)", async ({ page, request }) => {
  const data = await apiGet<Dashboard>(request, "/dashboard");
  let calls = 0;
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/api/dashboard") calls += 1;
  });
  await page.goto("/");
  const h = data.headline;
  await expect(page.getByTestId("headline-open-figure")).toHaveText(money(h.open_value_pence));
  await expect(page.getByTestId("headline-open")).toContainText(`${h.open_count} open deals, ${h.late_count} late`);
  await expect(page.getByTestId("headline-expected-figure")).toHaveText(money(h.expected_pence));
  await expect(page.getByTestId("headline-won-figure")).toHaveText(money(h.won_this_month_pence));
  await expect(page.getByTestId("headline-won")).toContainText(`${money(h.won_12m_pence)} in the last 12 months`);
  await expect(page.getByTestId("headline-win-rate-figure")).toHaveText(`${h.win_rate}%`);
  await page.waitForTimeout(500);
  expect(calls).toBe(1);
});

test("the dashboard's open totals equal the pipeline board's", async ({ page }) => {
  await page.goto("/");
  const open = await page.getByTestId("headline-open-figure").innerText();
  const expected = await page.getByTestId("headline-expected-figure").innerText();
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Pipeline" }).click();
  await expect(page.getByTestId("board-value")).toHaveText(open);
  await expect(page.getByTestId("board-expected")).toHaveText(expected);
});

test("marking a deal Won raises Won this month and the win rate (DSH-4)", async ({ page, request }) => {
  const before = await apiGet<Dashboard>(request, "/dashboard");
  const deals = await apiGet<Deal[]>(request, "/deals");
  const today = await serverToday(request);
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}`;
  const closed = deals.filter((d) => (d.stage === "won" || d.stage === "lost") && d.close_date && d.close_date.slice(0, 7) > yearAgo);
  const won = closed.filter((d) => d.stage === "won").length;
  const deal = deals.find((d) => d.stage === "negotiation")!;

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit deal" });
  await dialog.getByLabel("Stage").selectOption("won");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expectToast(page, "Deal saved");
  await expect(page.locator(".page-title-row .pill")).toHaveText("Won");

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByTestId("headline-won-figure")).toHaveText(money(before.headline.won_this_month_pence + deal.value_pence));
  const rate = Math.round((100 * (won + 1)) / (closed.length + 1));
  expect(rate).toBeGreaterThan(before.headline.win_rate!);
  await expect(page.getByTestId("headline-win-rate-figure")).toHaveText(`${rate}%`);
});

test("marking an overdue follow-up done on the dashboard removes it straight away (ACT-5, DSH-7)", async ({ page, request }) => {
  const data = await apiGet<Dashboard>(request, "/dashboard");
  const first = data.follow_ups.overdue[0];
  await page.goto("/");
  const overdue = page.getByTestId("overdue");
  await expect(page.getByTestId("overdue-count")).toHaveText(String(data.follow_ups.overdue.length));

  // Hold the request back: the row goes before the server answers.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/activities/*", async (route) => {
    await held;
    await route.continue();
  });
  await overdue.getByRole("checkbox", { name: `Mark "${first.description}" done` }).click();
  await expect(overdue.getByText(first.description)).toHaveCount(0);
  await expect(page.getByTestId("overdue-count")).toHaveText(String(data.follow_ups.overdue.length - 1));
  release();
  await expectToast(page, "Follow-up done");
  await page.unroute("**/api/activities/*");

  await page.reload();
  await expect(page.getByTestId("overdue-count")).toHaveText(String(data.follow_ups.overdue.length - 1));
  await expect(page.getByTestId("overdue").getByText(first.description)).toHaveCount(0);
});

test("the chart has a bar for each month with revenue and a 12-point average line (DSH-3)", async ({ page, request }) => {
  const data = await apiGet<Dashboard>(request, "/dashboard");
  await page.goto("/");
  const chart = page.getByTestId("revenue-chart");
  await expect(chart.locator(".recharts-xAxis .recharts-cartesian-axis-tick")).toHaveCount(12);
  const withRevenue = data.revenue_by_month.filter((m) => m.revenue_pence > 0).length;
  await expect(chart.locator(".recharts-bar-rectangle path")).toHaveCount(withRevenue);
  // One dashed average line across all 12 months, with no dots until hovered.
  const line = chart.locator(".recharts-line-curve");
  await expect(line).toHaveCount(1);
  await expect(line).toHaveAttribute("stroke-dasharray", "5 4");
  expect((await line.getAttribute("d"))!.match(/[ML]/g)).toHaveLength(12);
  await expect(chart.locator(".recharts-line-dots circle")).toHaveCount(0);
  // The current month's bar is ink, the others warm grey, with no outlines.
  const bars = chart.locator(".recharts-bar-rectangle path");
  const fills = await bars.evaluateAll((els) => els.map((el) => el.getAttribute("fill")));
  expect(fills.at(-1)).toBe("#11111b");
  expect(new Set(fills.slice(0, -1))).toEqual(new Set(["#d9d5c8"]));
  const strokes = await bars.evaluateAll((els) => els.map((el) => el.getAttribute("stroke")));
  expect(strokes.every((s) => s === null || s === "none")).toBe(true);
});

test("six stage blocks show, and clicking one opens the pipeline (DSH-5)", async ({ page }) => {
  await page.goto("/");
  for (const stage of ["new", "qualified", "proposal", "negotiation", "won", "lost"]) {
    await expect(page.getByTestId(`stage-block-${stage}`)).toBeVisible();
  }
  await page.getByTestId("stage-block-proposal").click();
  await expect(page).toHaveURL(/\/pipeline$/);
});

test("See all lists the recent activity (DSH-6)", async ({ page, request }) => {
  const data = await apiGet<Dashboard>(request, "/dashboard");
  await page.goto("/");
  await expect(page.getByTestId("recent-activity").locator("li")).not.toHaveCount(0);
  expect(await page.getByTestId("recent-activity").locator("li").count()).toBeGreaterThanOrEqual(4);
  await page.getByRole("link", { name: "See all" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Recent activity" })).toBeVisible();
  await expect(page.getByTestId("activity-row")).toHaveCount(Math.min(50, data.recent_activity.length));
});

test("recent activity shows as many entries as fit, and at least 4 (DSH-6)", async ({ page }) => {
  const recent = page.getByTestId("recent-activity").locator("li");
  const panel = page.locator(".this-week");

  // At the usual size, the entries shown fit without scrolling the panel (or there are only 4).
  await page.goto("/");
  await expect(recent.first()).toBeVisible();
  const usual = await recent.count();
  expect(usual).toBeGreaterThanOrEqual(4);
  if (usual > 4) {
    expect(await panel.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  }

  // A taller window fits more of them. The sample follow-ups fill about 1,000px first.
  await page.setViewportSize({ width: 1440, height: 2200 });
  await expect.poll(() => recent.count()).toBeGreaterThan(usual);
  expect(await panel.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
});
