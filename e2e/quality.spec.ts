// QLT-2, QLT-4 and FRM-4.
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectToast } from "./helpers";

async function noSidewaysScroll(page: Page) {
  const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(widths.scroll).toBeLessThanOrEqual(widths.client);
}

/** Elements whose content spills out of them. */
async function overflowing(page: Page, selector: string) {
  return page.locator(selector).evaluateAll((els) =>
    els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => (el.textContent ?? "").slice(0, 40)),
  );
}

test("at 1280 by 800 nothing overlaps on the dashboard or the pipeline (QLT-2)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.getByTestId("headline-open-figure")).toBeVisible();
  await noSidewaysScroll(page);
  const chart = await page.locator(".chart-panel").boundingBox();
  const stages = await page.locator(".stage-panel").boundingBox();
  const week = await page.locator(".this-week").boundingBox();
  expect(chart!.x + chart!.width).toBeLessThanOrEqual(week!.x);
  expect(stages!.x + stages!.width).toBeLessThanOrEqual(week!.x);
  expect(chart!.y + chart!.height).toBeLessThanOrEqual(stages!.y);
  // This week scrolls inside the page rather than stretching it.
  expect(week!.y + week!.height).toBeLessThanOrEqual(800);
  expect(await overflowing(page, ".kpis > div")).toEqual([]);
  expect(await overflowing(page, ".stage-row")).toEqual([]);

  await page.goto("/pipeline");
  await expect(page.getByTestId("deal-card").first()).toBeVisible();
  await noSidewaysScroll(page);
  const title = await page.locator(".pipeline-head > div").first().boundingBox();
  const tools = await page.locator(".pipeline-head .page-actions").boundingBox();
  expect(title!.x + title!.width).toBeLessThanOrEqual(tools!.x);
  expect(await overflowing(page, ".ch")).toEqual([]);
});

test("below 1280 wide the page scrolls sideways rather than breaking (QLT-2)", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/deals");
  await expect(page.getByText("30 deals")).toBeVisible();
  const widths = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(widths).toBeGreaterThanOrEqual(1280);
});

test("tabbing through each page shows a visible focus ring (QLT-4)", async ({ page }) => {
  for (const path of ["/", "/pipeline", "/deals", "/contacts", "/organisations"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return { ok: true, what: "body" };
        const style = getComputedStyle(el);
        const visible = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2;
        return { ok: visible, what: `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent?.slice(0, 30)}` };
      });
      expect(ring.ok, `focus ring on ${path}: ${ring.what}`).toBe(true);
    }
  }
});

test("a form can be filled in and saved with the keyboard alone (QLT-4, FRM-4)", async ({ page }) => {
  await page.goto("/organisations");
  await expect(page.getByText("15 organisations")).toBeVisible();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    const text = await page.evaluate(() => document.activeElement?.textContent ?? "");
    if (text.includes("Add organisation")) break;
  }
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Add organisation" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Name")).toBeFocused();
  await page.keyboard.type("Keyboard Co");
  await page.keyboard.press("Tab");
  await page.keyboard.type("keyboard-co.io");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Software");
  await page.keyboard.press("Enter");
  await expectToast(page, "Organisation added");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("16 organisations")).toBeVisible();
});

test("Escape closes a dialog without saving (FRM-4)", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.getByText("40 contacts")).toBeVisible();
  await page.getByRole("button", { name: "Add contact" }).click();
  const dialog = page.getByRole("dialog", { name: "Add contact" });
  await dialog.getByLabel("Name").fill("Not saved");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("40 contacts")).toBeVisible();
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(page.getByRole("dialog", { name: "Add contact" }).getByLabel("Name")).toHaveValue("");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("field errors show under the field when it loses focus (FRM-2)", async ({ page }) => {
  await page.goto("/organisations");
  await page.getByRole("button", { name: "Add organisation" }).click();
  const dialog = page.getByRole("dialog", { name: "Add organisation" });
  await dialog.getByLabel("Website").fill("ftp://nope");
  await dialog.getByLabel("Industry").focus();
  await expect(dialog.getByText("Enter a web address such as https://example.com")).toBeVisible();
  await dialog.getByRole("button", { name: "Add organisation" }).click();
  await expect(dialog.getByText("Enter a name")).toBeVisible();
  await expect(dialog.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");
});

test("a missing record shows the 'doesn't exist any more' message", async ({ page, allowConsole }) => {
  allowConsole.push(/status of 404/);
  for (const [path, what, back] of [
    ["/deals/99999", "deal", "Back to deals"],
    ["/contacts/99999", "contact", "Back to contacts"],
    ["/organisations/99999", "organisation", "Back to organisations"],
  ]) {
    await page.goto(path);
    await expect(page.getByText(`This ${what} doesn't exist any more.`)).toBeVisible();
    await expect(page.getByRole("link", { name: back })).toBeVisible();
  }
});
