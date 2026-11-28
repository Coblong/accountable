// Criteria 2 and 3 for contacts.
import { apiGet, expect, test } from "./fixtures";
import { expectToast, firstColumn, row, search } from "./helpers";

interface ContactRow {
  id: number;
  name: string;
  status: string;
}

test("the table has the CON-1 columns and opens sorted by name (TBL-5)", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.locator("table.data thead th")).toHaveText(["Name", "Organisation", "Job title", "Email", "Phone", "Status", "Actions"]);
  const names = await firstColumn(page);
  expect(names).toHaveLength(40);
  expect(names[0]).toBe("Ada Mensah");
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en-GB", { sensitivity: "base" })));
});

test("add a lead with no organisation, find them, sort by status, and make them a customer", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  const dialog = page.getByRole("dialog", { name: "Add contact" });
  await expect(dialog.getByLabel("Status")).toHaveValue("lead"); // a new contact starts as a lead
  await dialog.getByLabel("Name").fill("Zoe Quint");
  await dialog.getByLabel("Email").fill("zoe@quint-studio.io");
  await dialog.getByLabel("Job title").fill("Founder");
  await dialog.getByRole("button", { name: "Add contact" }).click();
  await expectToast(page, "Contact added");
  await expect(page.getByText("41 contacts")).toBeVisible();

  await search(page, "Search contacts", "zoe q");
  expect(await firstColumn(page)).toEqual(["Zoe Quint"]);
  await expect(row(page, "Zoe Quint").locator("td").nth(1)).toHaveText("");
  await expect(row(page, "Zoe Quint")).toContainText("Lead");
  await search(page, "Search contacts", "");

  // Sort by status: leads first, then customers first.
  await page.getByRole("button", { name: "Status" }).click();
  await expect(page.locator("table.data tbody tr").first()).toContainText("Lead");
  await page.getByRole("button", { name: "Status" }).click();
  await expect(page.locator("table.data tbody tr").first()).toContainText("Customer");

  // Edit to Customer, reload, and it's kept.
  await row(page, "Zoe Quint").getByRole("button", { name: "Edit Zoe Quint" }).click();
  const edit = page.getByRole("dialog", { name: "Edit contact" });
  await edit.getByLabel("Status").selectOption("customer");
  await edit.getByRole("button", { name: "Save" }).click();
  await expectToast(page, "Contact saved");
  await page.reload();
  await search(page, "Search contacts", "Zoe");
  await expect(row(page, "Zoe Quint")).toContainText("Customer");
});

test("the status filter works for each status and survives a reload (CON-2)", async ({ page }) => {
  await page.goto("/contacts");
  const filter = page.getByRole("group", { name: "Filter by status" });
  for (const [label, key, count] of [
    ["Lead", "lead", 15],
    ["Qualified", "qualified", 13],
    ["Customer", "customer", 12],
  ] as const) {
    await filter.getByRole("button", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`/contacts\\?status=${key}$`));
    await expect(page.getByText(`${count} contacts`)).toBeVisible();
    const statuses = await page.locator("table.data tbody tr td:nth-child(6)").allInnerTexts();
    expect(new Set(statuses)).toEqual(new Set([label.toUpperCase()]));
  }
  await page.reload();
  await expect(filter.getByRole("button", { name: "Customer" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("12 contacts")).toBeVisible();
  await filter.getByRole("button", { name: "All" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByText("40 contacts")).toBeVisible();
});

test("a contact's page shows details, organisation, deals and timeline (CON-3)", async ({ page }) => {
  await page.goto("/contacts");
  await row(page, "Ellie Hart").locator("td").nth(3).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ellie Hart" })).toBeVisible();
  const details = page.getByRole("region", { name: "Details" });
  await expect(details.getByRole("link", { name: "Fernwood Health" })).toBeVisible();
  await expect(details).toContainText("CEO");
  await expect(details).toContainText("ellie@fernwood-health.io");
  const deals = page.getByRole("region", { name: /Deals/ });
  await expect(deals.getByRole("link", { name: "Prototype sprint" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" }).getByTestId("timeline-entry").first()).toBeVisible();

  await details.getByRole("link", { name: "Fernwood Health" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fernwood Health" })).toBeVisible();
});

test("deleting a contact removes what the dialog says (DEL-2)", async ({ page, request }) => {
  const contacts = await apiGet<ContactRow[]>(request, "/contacts");
  const sam = contacts.find((c) => c.name === "Sam Okoro")!;
  const impact = await apiGet<{ activities: number; deals: number }>(request, `/contacts/${sam.id}/delete-impact`);
  const before = await apiGet<{ timeline: unknown[] }>(request, `/contacts/${sam.id}`);
  const dealActivities = before.timeline.length - impact.activities;

  await page.goto("/contacts");
  await row(page, "Sam Okoro").getByRole("button", { name: "Delete Sam Okoro" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete Sam Okoro?" });
  await expect(dialog).toContainText(`${impact.activities} ${impact.activities === 1 ? "activity" : "activities"} logged only on Sam Okoro will be deleted.`);
  await expect(dialog).toContainText(`${impact.deals} ${impact.deals === 1 ? "deal has" : "deals have"} Sam Okoro as the main contact`);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expectToast(page, "Sam Okoro was deleted");
  await expect(row(page, "Sam Okoro")).toHaveCount(0);

  // Their deal keeps its activities, with no main contact.
  const deals = await apiGet<{ id: number; organization_name: string | null; contact_id: number | null }[]>(request, "/deals");
  const deal = deals.find((d) => d.organization_name === "Saltmarsh Climate")!;
  expect(deal.contact_id).toBeNull();
  const detail = await apiGet<{ timeline: unknown[] }>(request, `/deals/${deal.id}`);
  expect(detail.timeline.length).toBe(dealActivities);
});
