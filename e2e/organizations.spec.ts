// Criteria 2 and 3 for organisations.
import { expect, test } from "./fixtures";
import { expectToast, firstColumn, row, search } from "./helpers";

test("the table has the ORG-1 columns and opens sorted by name (TBL-5)", async ({ page }) => {
  await page.goto("/organisations");
  const headings = page.locator("table.data thead th");
  await expect(headings).toHaveText(["Name", "Industry", "Website", "Contacts", "Open deals", "Open value", "Actions"]);
  const names = await firstColumn(page);
  expect(names).toHaveLength(15);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en-GB", { sensitivity: "base" })));
  await expect(page.locator("th[aria-sort='ascending']")).toHaveText("Name");
});

test("add, search, sort, edit and reload an organisation", async ({ page }) => {
  await page.goto("/organisations");

  // Add (TBL-3)
  await page.getByRole("button", { name: "Add organisation" }).click();
  const dialog = page.getByRole("dialog", { name: "Add organisation" });
  await dialog.getByLabel("Name").fill("Northwind Robotics");
  await dialog.getByLabel("Website").fill("northwind-robotics.io");
  await dialog.getByLabel("Industry").fill("Robotics");
  await dialog.getByRole("button", { name: "Add organisation" }).click();
  await expectToast(page, "Organisation added");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("16 organisations")).toBeVisible();
  await expect(row(page, "Northwind Robotics")).toContainText("northwind-robotics.io");

  // Search by part of the name, ignoring case (TBL-1)
  await search(page, "Search organisations", "northWIND");
  expect(await firstColumn(page)).toEqual(["Northwind Robotics"]);
  await search(page, "Search organisations", "");

  // Sort by name both ways (TBL-2)
  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0]).toBe("Tidewater Pay");
  await page.getByRole("button", { name: "Name" }).click();
  expect((await firstColumn(page))[0]).toBe("Brightmoor Logistics");

  // Edit from the row's button (TBL-4)
  await row(page, "Northwind Robotics").getByRole("button", { name: "Edit Northwind Robotics" }).click();
  const edit = page.getByRole("dialog", { name: "Edit organisation" });
  await expect(edit.getByLabel("Name")).toHaveValue("Northwind Robotics");
  await edit.getByLabel("Industry").fill("Hardware");
  await edit.getByRole("button", { name: "Save" }).click();
  await expectToast(page, "Organisation saved");
  await expect(row(page, "Northwind Robotics")).toContainText("Hardware");

  // Reload: still there
  await page.reload();
  await expect(row(page, "Northwind Robotics")).toContainText("Hardware");
  await expect(row(page, "Northwind Robotics")).toContainText("northwind-robotics.io");
});

test("a row opens the organisation's page with its contacts and deals (ORG-2)", async ({ page }) => {
  await page.goto("/organisations");
  await row(page, "Lumen Labs").locator("td").nth(1).click();
  await expect(page).toHaveURL(/\/organisations\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lumen Labs" })).toBeVisible();
  await expect(page.getByText("Document search for housing associations")).toBeVisible();
  await expect(page.getByRole("link", { name: "lumenlabs.io" })).toBeVisible();

  const contacts = page.getByRole("region", { name: /Contacts/ });
  await expect(contacts.getByRole("link")).toHaveText(["Chloe Evans", "Ethan Wright"]);
  const deals = page.getByRole("region", { name: /Deals/ });
  await expect(deals.getByRole("link")).toHaveCount(2);

  // Edit from the page
  await page.getByRole("button", { name: "Edit" }).click();
  const edit = page.getByRole("dialog", { name: "Edit organisation" });
  await edit.getByLabel("Notes").fill("Repeat customer. Wants a phase two.");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Repeat customer. Wants a phase two.")).toBeVisible();

  // Linked records open their pages
  await contacts.getByRole("link", { name: "Chloe Evans" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Chloe Evans" })).toBeVisible();
  await page.goBack();
  await deals.getByRole("link", { name: "AI feature sprint" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "AI feature sprint" })).toBeVisible();
});

test("deleting gives the counts and keeps contacts and deals with no organisation (DEL-1)", async ({ page }) => {
  await page.goto("/organisations");
  await row(page, "Lumen Labs").getByRole("button", { name: "Delete Lumen Labs" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete Lumen Labs?" });
  await expect(dialog).toContainText("Its 2 contacts and 2 deals will be kept, with no organisation.");
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expectToast(page, "Lumen Labs was deleted");
  await expect(page.getByText("14 organisations")).toBeVisible();
  await expect(row(page, "Lumen Labs")).toHaveCount(0);

  await page.goto("/contacts");
  await search(page, "Search contacts", "Chloe Evans");
  await expect(row(page, "Chloe Evans").locator("td").nth(1)).toHaveText("");
  await page.goto("/deals");
  await search(page, "Search deals", "AI feature sprint");
  await expect(page.getByText("2 deals")).toBeVisible();
  await expect(page.locator("table.data tbody tr").filter({ hasText: "Chloe Evans" }).locator("td").nth(1)).toHaveText("");
});

test("delete from the organisation's page goes back to the table", async ({ page }) => {
  await page.goto("/organisations");
  await row(page, "Orbit Health").locator("td").nth(1).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog", { name: "Delete Orbit Health?" }).getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/organisations$/);
  await expect(page.getByText("14 organisations")).toBeVisible();
});
