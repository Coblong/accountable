// Criterion 2: the reset command brings back the sample data (DAT-3).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { E2E_DATABASE_URL } from "../playwright.config";
import { expect, test } from "./fixtures";
import { expectToast, row, search } from "./helpers";

test("the seed command replaces changed data with the sample data", async ({ page }) => {
  await page.goto("/organisations");
  await row(page, "Quillstone").getByRole("button", { name: "Edit Quillstone" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit organisation" });
  await dialog.getByLabel("Name").fill("Renamed Ltd");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expectToast(page, "Organisation saved");
  await expect(row(page, "Renamed Ltd")).toBeVisible();

  // The command behind `npm run seed`, pointed at the test database.
  const output = execFileSync("uv", ["run", "--directory", "backend", "python", "-m", "app.seed"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    encoding: "utf8",
  });
  expect(output).toContain("Loaded the sample data");

  await page.reload();
  await expect(page.getByText("15 organisations")).toBeVisible();
  await search(page, "Search organisations", "Quillstone");
  await expect(row(page, "Quillstone")).toBeVisible();
  await search(page, "Search organisations", "Renamed");
  await expect(row(page, "Renamed Ltd")).toHaveCount(0);
});
