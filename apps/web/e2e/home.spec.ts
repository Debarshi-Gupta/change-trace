import { expect, test } from "@playwright/test";

test("offline sample is clearly separated from live analysis", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Public GitHub pull request" })).toBeVisible();
  await page.getByRole("button", { name: "Explore sample" }).click();
  await expect(page.getByRole("heading", { name: "Remove deprecated customer identifier" })).toBeVisible();
  await expect(page.getByText(/precomputed sample/i)).toBeVisible();
  await expect(page.getByText(/does not represent a live repository scan/i)).toBeVisible();
});

test("invalid repository host is rejected without running analysis", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Repository or pull request URL").fill("https://gitlab.com/acme/repo");
  await page.getByLabel("Pull request number").fill("3");
  await page.getByRole("button", { name: "Analyze public PR" }).click();
  await expect(page.getByRole("alert")).toContainText("Only clean HTTPS github.com");
});
