import { expect, test } from "@playwright/test";
import { analyzeSnapshots } from "@changetrace/analysis-core";
import { canonicalParityReport, createParityInput, PARITY_FIXTURE } from "@changetrace/analysis-core/test-fixtures";
import { parseSourcesInNode } from "@changetrace/parser-adapters/node";

const encode = (files: readonly { path: string; text: string; sha256: string }[]) => files.map((file) => ({ path: file.path, bytes: new TextEncoder().encode(file.text), sha256: file.sha256 }));

test("offline sample is clearly separated from live analysis", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Public GitHub pull request" })).toBeVisible();
  await page.getByRole("button", { name: "Enable local cache" }).click();
  await expect(page.getByRole("status").first()).toContainText(/caching enabled/i);
  await page.getByRole("button", { name: "Clear local cache" }).click();
  await expect(page.getByRole("status").first()).toContainText(/cache cleared/i);
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "Explore sample" }).click();
  await expect(page.getByRole("heading", { name: "Remove deprecated customer identifier" })).toBeVisible();
  await expect(page.getByText(/precomputed sample/i).first()).toBeVisible();
  await expect(page.getByText(/does not represent a live repository scan/i)).toBeVisible();
});

test("invalid repository host is rejected without running analysis", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Repository or pull request URL").fill("https://gitlab.com/acme/repo");
  await page.getByLabel("Pull request number").fill("3");
  await page.getByRole("button", { name: "Analyze public PR" }).click();
  await expect(page.getByRole("alert")).toContainText("Only clean HTTPS github.com");
});

test("browser and Node runtimes produce the same fixture report", async ({ page }) => {
  page.on("console", (message) => { if (message.type() === "error") console.error(`Browser console: ${message.text()}`); });
  page.on("pageerror", (error) => console.error(`Browser exception: ${error.stack}`));
  const nodeBase = await parseSourcesInNode(encode(PARITY_FIXTURE.base), PARITY_FIXTURE.pullRequest.baseSha);
  const nodeHead = await parseSourcesInNode(encode(PARITY_FIXTURE.head), PARITY_FIXTURE.pullRequest.headSha);
  const expected = canonicalParityReport(analyzeSnapshots(createParityInput(nodeBase, nodeHead)));
  await page.goto("/e2e/parity.html");
  await expect(page.locator("#status")).toHaveText("complete", { timeout: 30_000 });
  const actual = await page.evaluate(() => (window as unknown as { __parityReport: unknown }).__parityReport);
  expect(actual).toEqual(expected);
  expect(actual.graph.impactPaths.map((item) => item.impactedNodeId)).toContain("FILE:src/services/user.ts");
});
