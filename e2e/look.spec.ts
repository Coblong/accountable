// The mockup G details that carry meaning: the sidebar, ink buttons, Lost rows and Late text.
import { expect, serverToday, test } from "./fixtures";
import { column } from "./helpers";

const INK = "rgb(17, 17, 27)";
const LIME = "rgb(201, 255, 61)";
const MUTED = "rgb(87, 86, 106)";
const CORAL_TEXT = "rgb(181, 37, 25)";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

test("the sidebar shows the server's date and marks the current page in lime", async ({ page, request }) => {
  const today = await serverToday(request);
  const [y, m, d] = today.split("-").map(Number);
  const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  await page.goto("/pipeline");
  await expect(page.getByTestId("sidebar-today")).toHaveText(`Today${weekday} ${d} ${MONTHS[m - 1]} ${y}`);

  const nav = page.getByRole("navigation", { name: "Sections" });
  await expect(nav.getByRole("link", { name: "Pipeline" })).toHaveCSS("background-color", LIME);
  await expect(nav.getByRole("link", { name: "Dashboard" })).not.toHaveCSS("background-color", LIME);
});

test("primary buttons are ink with paper text", async ({ page }) => {
  await page.goto("/");
  const add = page.getByRole("button", { name: "Add deal" });
  await expect(add).toHaveCSS("background-color", INK);
  await expect(add).toHaveCSS("color", "rgb(245, 242, 232)");
});

test("Lost rows are full strength with their name and value muted", async ({ page }) => {
  await page.goto("/pipeline");
  const lost = column(page, "lost").getByTestId("deal-card").first();
  await expect(lost).toBeVisible();
  await expect(lost).toHaveCSS("opacity", "1");
  await expect(lost.locator(".nm")).toHaveCSS("color", MUTED);
  await expect(lost.locator(".v")).toHaveCSS("color", MUTED);
  // An open row keeps ink.
  await expect(column(page, "new").getByTestId("deal-card").first().locator(".nm")).toHaveCSS("color", INK);
});

test("overdue follow-ups on the dashboard show Overdue in coral before the date", async ({ page }) => {
  await page.goto("/");
  const flag = page.getByTestId("overdue").getByTestId("follow-up").first().locator(".flag");
  await expect(flag).toHaveText("Overdue ·");
  await expect(flag).toHaveCSS("color", CORAL_TEXT);
});

test("stage rows open the pipeline and size their bars against the largest stage (DSH-5)", async ({ page }) => {
  await page.goto("/");
  const widths = await page.locator(".stage-row .track").evaluateAll((tracks) =>
    tracks.map((t) => {
      const bar = t.querySelector("i");
      return bar ? bar.getBoundingClientRect().width / t.getBoundingClientRect().width : 0;
    }),
  );
  expect(widths).toHaveLength(6);
  expect(Math.max(...widths)).toBeCloseTo(1, 2);
  await page.getByTestId("stage-block-won").click();
  await expect(page).toHaveURL(/\/pipeline$/);
});
