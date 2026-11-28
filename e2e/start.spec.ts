// Criterion 1: start it and land on the dashboard, with sample data on every screen.
import { expect, test } from "./fixtures";

test("opening / shows the dashboard with sample data (DSH-1)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByTestId("headline-open-figure")).toHaveText(/£[\d,]+/);
  await expect(page.getByTestId("revenue-chart").locator(".recharts-bar-rectangle").first()).toBeVisible();
  await expect(page.getByTestId("follow-up").first()).toBeVisible();
  await expect(page.getByTestId("recent-activity").locator("li").first()).toBeVisible();
});

test("every section shows sample data, and the rail links go to each", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Sections" });

  await nav.getByRole("link", { name: "Pipeline" }).click();
  await expect(page).toHaveURL(/\/pipeline$/);
  await expect(page.getByRole("heading", { level: 1, name: "Pipeline" })).toBeVisible();
  await expect(page.getByTestId("deal-card").first()).toBeVisible();

  await nav.getByRole("link", { name: "Deals" }).click();
  await expect(page).toHaveURL(/\/deals$/);
  await expect(page.getByText("30 deals")).toBeVisible();

  await nav.getByRole("link", { name: "Contacts" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByText("40 contacts")).toBeVisible();

  await nav.getByRole("link", { name: "Organisations" }).click();
  await expect(page).toHaveURL(/\/organisations$/);
  await expect(page.getByText("15 organisations")).toBeVisible();

  await nav.getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveClass(/active/);
});
