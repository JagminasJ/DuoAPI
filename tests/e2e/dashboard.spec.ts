import { expect, test } from "@playwright/test";

test("logs in, queues sync, and exports exceptions CSV", async ({ page }) => {
  await page.goto("/login");

  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByText("Manual sync enqueued.")).toBeVisible();

  await page.getByRole("link", { name: "Exceptions" }).click();
  await expect(page.getByRole("heading", { name: "Exceptions" })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toContain("duo-exceptions");
});
