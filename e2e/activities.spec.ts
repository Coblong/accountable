// Criterion 5: activities, follow-ups and stage-change entries.
import type { Page } from "@playwright/test";
import { apiGet, expect, serverToday, test } from "./fixtures";
import { card, dragCard, expectToast, row, search } from "./helpers";

interface Deal {
  id: number;
  name: string;
  stage: string;
  position: number;
  contact_id: number | null;
  contact_name: string | null;
  organization_name: string | null;
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function logActivity(page: Page, kind: "Note" | "Call" | "Email", description: string, followUp?: string) {
  const form = page.getByRole("region", { name: "Log activity" });
  await form.getByRole("radio", { name: kind }).click();
  await form.getByLabel("Description").fill(description);
  if (followUp) await form.getByLabel("Follow-up date").fill(followUp);
  await form.getByRole("button", { name: "Log" }).click();
  await expectToast(page, "Activity logged");
}

const entries = (page: Page) => page.getByRole("region", { name: "Timeline" }).getByTestId("timeline-entry");

async function openContact(page: Page, name: string) {
  await page.goto("/contacts");
  await search(page, "Search contacts", name);
  await row(page, name).locator("td").nth(2).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

test("a note with a follow-up on a contact goes to the top of their timeline and the dashboard (ACT-1, ACT-2)", async ({ page, request }) => {
  const tomorrow = addDays(await serverToday(request), 1);
  await openContact(page, "Tom Hughes");
  await logActivity(page, "Note", "Asked for an intro to their CTO", tomorrow);
  await expect(entries(page).first()).toContainText("Asked for an intro to their CTO");
  await expect(entries(page).first()).toContainText("Follow up");
  await expect(entries(page).first()).toContainText("Today");

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Dashboard" }).click();
  const upcoming = page.getByTestId("upcoming");
  await expect(upcoming.getByTestId("follow-up").filter({ hasText: "Asked for an intro to their CTO" })).toContainText("Tom Hughes");
});

test("a call on a deal shows on the deal's and its main contact's timelines, and can be marked done (ACT-1, ACT-5)", async ({ page, request }) => {
  const today = await serverToday(request);
  const deals = await apiGet<Deal[]>(request, "/deals");
  const deal = deals.find((d) => d.name === "Data pipeline build")!;

  await page.goto(`/deals/${deal.id}`);
  await logActivity(page, "Call", "Walked through the data model", addDays(today, 3));
  await expect(entries(page).first()).toContainText("Walked through the data model");

  await page.getByRole("region", { name: "Details" }).getByRole("link", { name: deal.contact_name! }).click();
  await expect(page.getByRole("heading", { level: 1, name: deal.contact_name! })).toBeVisible();
  const top = entries(page).first();
  await expect(top).toContainText("Walked through the data model");
  await expect(top.getByRole("link", { name: "Data pipeline build" })).toBeVisible();

  // Mark it done from the timeline, and it leaves the dashboard.
  await top.getByRole("checkbox", { name: /Mark follow-up/ }).click();
  await expect(top.locator(".follow-up.done")).toBeVisible();
  await page.goto("/");
  await expect(page.getByTestId("upcoming")).toBeVisible();
  await expect(page.getByTestId("follow-up").filter({ hasText: "Walked through the data model" })).toHaveCount(0);
  // It's still in the recent activity, as it happened.
  await expect(page.getByTestId("recent-activity")).toContainText("Walked through the data model");
});

test("notes can be edited and deleted, but stage changes can't (ACT-3, DEL-4)", async ({ page, request }) => {
  await openContact(page, "Freya Lund");
  await logActivity(page, "Note", "Prefers email to calls");
  const entry = entries(page).filter({ hasText: "Prefers email to calls" });

  await entry.getByRole("button", { name: 'Edit "Prefers email to calls"' }).click();
  const dialog = page.getByRole("dialog", { name: "Edit activity" });
  await dialog.getByRole("radio", { name: "Email" }).click();
  await dialog.getByLabel("Description").fill("Prefers email to calls, mornings only");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expectToast(page, "Activity saved");
  const edited = entries(page).filter({ hasText: "mornings only" });
  await expect(edited.getByRole("img", { name: "Email" })).toBeVisible();

  await edited.getByRole("button", { name: /^Delete/ }).click();
  await page.getByRole("dialog", { name: "Delete this email?" }).getByRole("button", { name: "Delete" }).click();
  await expect(entries(page).filter({ hasText: "mornings only" })).toHaveCount(0);

  // A stage-change entry has no edit or delete buttons.
  const deals = await apiGet<Deal[]>(request, "/deals");
  const deal = deals.find((d) => d.stage === "negotiation")!;
  await page.goto(`/deals/${deal.id}`);
  const stageChange = entries(page).filter({ hasText: "Moved from" }).first();
  await expect(stageChange).toBeVisible();
  await expect(stageChange.getByRole("button")).toHaveCount(0);
});

test("a drag on the pipeline adds a stage-change entry everywhere it belongs (STG-6)", async ({ page, request }) => {
  const deals = await apiGet<Deal[]>(request, "/deals");
  const proposal = deals.filter((d) => d.stage === "proposal").sort((a, b) => a.position - b.position);
  const negotiation = deals.filter((d) => d.stage === "negotiation").sort((a, b) => a.position - b.position);
  const moving = proposal[2];

  await page.goto("/pipeline");
  const response = page.waitForResponse((r) => r.url().includes("/move"));
  await dragCard(page, card(page, moving.id), card(page, negotiation[0].id));
  await response;

  const text = "Moved from Proposal to Negotiation";
  await page.goto(`/deals/${moving.id}`);
  await expect(entries(page).first()).toContainText(text);
  await expect(entries(page).first()).toContainText("Today");
  await page.goto(`/contacts/${moving.contact_id}`);
  await expect(entries(page).first()).toContainText(text);
  await page.goto("/");
  const recent = page.getByTestId("recent-activity").locator("li").first();
  await expect(recent).toContainText(text);
  await expect(recent).toContainText(moving.name);
});
