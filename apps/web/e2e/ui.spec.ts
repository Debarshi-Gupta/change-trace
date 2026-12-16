import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";

const baseSha = "a".repeat(40);
const headSha = "b".repeat(40);

function json(body: unknown, status = 200) {
  return { status, headers: { "content-type": "application/json", "access-control-allow-origin": "*" }, body: JSON.stringify(body) };
}

async function seriousViolations(page: Page, path: string): Promise<string[]> {
  await page.goto(path);
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.map((node) => node.target.join(" ")).join(" | ")})`);
}

test.describe("routed information surfaces", () => {
  test("every documented route loads directly and unknown routes are explicit (WP-8.2)", async ({ page }) => {
    for (const [path, heading] of [["/capabilities", /What this build analyzes/i], ["/about", /Evidence before confidence/i], ["/sample", /Sample scenarios/i]] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
    }
    await page.goto("/analysis/not-a-valid-report-id");
    await expect(page.getByRole("heading", { name: /not available in this browser/i })).toBeVisible();
    await page.goto("/does-not-exist");
    await expect(page.getByRole("heading", { name: /not part of this report/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "Return home" })).toBeVisible();
  });

  test("sample index keeps fixtures separate and report links survive back/forward (WP-8.7)", async ({ page }) => {
    await page.goto("/sample");
    await expect(page.locator("article.sample-card")).toHaveCount(2);
    await expect(page.getByText("PRECOMPUTED SAMPLE").first()).toBeVisible();
    await page.getByRole("link", { name: /Open sample/ }).first().click();
    await expect(page.getByRole("heading", { name: "Remove deprecated customer identifier" })).toBeVisible();
    await expect(page.getByText(/does not represent a live repository scan/i)).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { name: /Sample scenarios/i })).toBeVisible();
    await page.goForward();
    await expect(page.getByRole("heading", { name: "Remove deprecated customer identifier" })).toBeVisible();
    await page.goto("/sample/not-a-scenario");
    await expect(page.getByRole("heading", { name: /not available|not part/i })).toBeVisible();
  });

  test("capabilities screen states supported and unsupported areas with reasons (CT-064)", async ({ page }) => {
    await page.goto("/capabilities");
    await expect(page.getByRole("heading", { name: "Supported", exact: true })).toBeVisible();
    await expect(page.getByText(/Java, TypeScript, TSX and JavaScript syntax/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Explicitly unsupported" })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: /Python:/ })).toContainText(/no grammar is bundled/i);
    await expect(page.getByRole("listitem").filter({ hasText: /AsyncAPI:/ })).toContainText(/not analyzed/i);
    await expect(page.getByText(/UNKNOWN is not LOW/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Limits" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Data retention" })).toBeVisible();
    await expect(page.getByText(/engine 0\.1\.0, schema 1\.0/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Read scope and safety/ })).toHaveAttribute("href", "/about");
  });

  test("findings filters narrow by severity and show an explicit empty state (WP-8.4)", async ({ page }) => {
    await page.goto("/sample/orders-contract");
    await page.getByRole("button", { name: "Findings", exact: true }).click();
    await expect(page.locator("article.finding-card")).toHaveCount(1);
    await page.getByLabel("Filter by severity").selectOption("MEDIUM");
    await expect(page.locator("article.finding-card")).toHaveCount(0);
    await expect(page.getByText(/No finding matches these filters/)).toBeVisible();
    await page.getByLabel("Filter by severity").selectOption("");
    await page.getByLabel("Search findings").fill("customerId");
    await expect(page.locator("article.finding-card")).toHaveCount(1);
    await page.getByLabel("Search findings").fill("no-such-finding");
    await expect(page.getByText(/No finding matches these filters/)).toBeVisible();
  });

  test("diff viewer toggles unified and side-by-side with hunk navigation (WP-8.6)", async ({ page }) => {
    await page.goto("/sample/orders-contract");
    await page.getByRole("button", { name: "Changes" }).click();
    await expect(page.getByRole("region", { name: /Unified patch for contracts\/orders\.yaml/ })).toBeVisible();
    await page.getByRole("button", { name: "Side by side" }).click();
    await expect(page.getByRole("region", { name: /Side-by-side patch for contracts\/orders\.yaml/ })).toBeVisible();
    await expect(page.getByText(/Active hunk/)).toBeVisible();
    await expect(page.getByLabel("Previous hunk")).toBeDisabled();
    await expect(page.getByLabel("Next hunk")).toBeDisabled();
    const contractFile = page.getByRole("button", { name: /contracts\/orders\.yaml/ }).first();
    const removedProperty = page.getByText(/customerId/).first();
    await expect(contractFile).toHaveAttribute("aria-expanded", "true");
    await expect(removedProperty).toBeVisible();
    await contractFile.click();
    await expect(contractFile).toHaveAttribute("aria-expanded", "false");
    await expect(removedProperty).toBeHidden();
    await contractFile.click();
    await expect(contractFile).toHaveAttribute("aria-expanded", "true");
    await expect(removedProperty).toBeVisible();
  });

  test("graph and accessible list stay synchronized from the keyboard (CT-048)", async ({ page }) => {
    await page.goto("/sample/orders-contract");
    await page.getByRole("button", { name: "Impact graph" }).click();
    await expect(page.getByRole("img", { name: /Impact graph with 3 displayed nodes/i })).toBeVisible();
    const list = page.getByLabel("Accessible node and path list");
    const target = list.getByRole("button", { name: /warehouse-worker/ }).first();
    await target.focus();
    await target.press("Enter");
    await expect(page.locator("aside.evidence-panel h3")).toContainText("warehouse-worker");
    await expect(list.getByRole("button", { name: /warehouse-worker/ }).first()).toHaveAttribute("aria-pressed", "true");
  });

  test("report JSON and Markdown downloads carry the analyzed identity (WP-8.9)", async ({ page }) => {
    await page.goto("/sample/orders-contract");
    const jsonDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download JSON" }).click();
    const jsonFile = await jsonDownload;
    expect(jsonFile.suggestedFilename()).toBe("changetrace-142.json");
    const jsonPath = await jsonFile.path();
    const report = JSON.parse(await readFile(jsonPath!, "utf8")) as { reportId: string; pullRequest: { baseSha: string; headSha: string }; findings: unknown[] };
    expect(report.reportId).toBe("ct-sample-orders-contract");
    expect(report.pullRequest.baseSha).toBe("8f0d74c9f37a22eecdb54801d22b7b403110cb82");
    expect(report.findings).toHaveLength(1);

    const mdDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Markdown", exact: true }).click();
    const mdFile = await mdDownload;
    const markdown = await readFile((await mdFile.path())!, "utf8");
    expect(mdFile.suggestedFilename()).toBe("changetrace-142.md");
    expect(markdown).toContain("Remove deprecated customer identifier");
    expect(markdown).toContain("8f0d74c9f37a2");
  });

  test("responsive sample keeps graph, diff and drawer within a mobile viewport (WP-8.11)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/sample/orders-contract");
    await expect(page.locator("body")).toHaveCSS("min-width", "0px");
    await page.getByRole("button", { name: "Impact graph" }).click();
    const canvas = await page.locator(".graph-canvas").boundingBox();
    expect(canvas?.width).toBeLessThanOrEqual(375);
    expect(canvas?.height).toBe(330);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await page.getByRole("button", { name: "Changes" }).click();
    await page.getByRole("button", { name: "Side by side" }).click();
    const columns = await page.locator(".split-diff").evaluate((element) => getComputedStyle(element).gridTemplateColumns);
    expect(columns.split(" ")).toHaveLength(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test("landing, capabilities and a report have no critical or serious axe violations (WP-8.10)", async ({ page }) => {
    for (const path of ["/", "/capabilities", "/sample/orders-contract"]) {
      const violations = await seriousViolations(page, path);
      expect(violations, `${path}: ${violations.join("\n")}`).toEqual([]);
    }
  });

  test("live cancellation during snapshot download leaves no partial report (CT-054)", async ({ page }) => {
    let releaseHeadResponse: (() => void) | undefined;
    await page.route("https://api.github.com/**", async (route) => {
      const request = route.request();
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,OPTIONS" } });
      const url = request.url();
      if (url.endsWith("/pulls/42")) return route.fulfill(json({ number: 42, title: "Change core", state: "open", draft: false, merged: false, html_url: "https://github.com/acme/widget/pull/42", updated_at: "2026-12-07T00:00:00Z", base: { ref: "main", sha: baseSha, repo: { full_name: "acme/widget" } }, head: { ref: "feature", sha: headSha, repo: { full_name: "acme/widget" } } }));
      if (url.includes("/pulls/42/files")) {
        if (url.includes("per_page=1&page=2")) return route.fulfill(json([]));
        return route.fulfill(json([{ filename: "src/core.ts", status: "modified", additions: 1, deletions: 1, changes: 2 }]));
      }
      return route.fulfill(json({ message: "Not Found" }, 404));
    });
    await page.route("http://127.0.0.1:4174/archive/v1/**", async (route) => {
      const archive = Buffer.from(zipSync({ "acme-widget/src/core.ts": strToU8("export const core = 1;") }));
      if (route.request().url().endsWith(baseSha)) {
        await route.fulfill({ status: 200, headers: { "content-type": "application/zip", "content-length": String(archive.byteLength) }, body: archive });
        return;
      }
      // Keep the head request pending until the test cancels; the browser aborts the fetch.
      await new Promise<void>((resolve) => { releaseHeadResponse = resolve; });
      await route.fulfill({ status: 200, headers: { "content-type": "application/zip" }, body: archive }).catch(() => undefined);
    });
    await page.goto("/");
    await page.getByLabel("Repository or pull request URL").fill("https://github.com/acme/widget");
    await page.getByLabel("Pull request number").fill("42");
    await page.getByRole("button", { name: "Analyze public PR" }).click();
    const cancel = page.getByRole("button", { name: "Cancel" });
    await expect(cancel).toBeVisible({ timeout: 10_000 });
    await cancel.click();
    releaseHeadResponse?.();
    await expect(page.getByRole("alert")).toContainText("Analysis cancelled. No partial report was created.");
    await expect(page.getByRole("heading", { name: "Public GitHub pull request" })).toBeVisible();
    await expect(page.getByText("LIVE ANALYSIS")).toHaveCount(0);
    await expect(page.locator("section.patch-preview")).toHaveCount(0);
  });

  test("malicious source is escaped, bounded and never executed (CT-060)", async ({ page }) => {
    const foreignRequests: string[] = [];
    page.on("request", (request) => { if (!request.url().startsWith("http://127.0.0.1:4174") && !request.url().startsWith("data:")) foreignRequests.push(request.url()); });
    await page.goto("/e2e/malicious.html");
    await expect(page.locator("#harness-status")).toContainText("ready", { timeout: 30_000 });
    expect(await page.evaluate(() => window.__maliciousExecuted)).toBe(false);
    expect(await page.locator("img[src='x']").count()).toBe(0);
    expect(await page.locator("#root script").count()).toBe(0);
    await expect(page.getByRole("heading", { name: /Hostile/ })).toBeVisible();
    await expect(page.getByText(/Untrusted finding title/).first()).toContainText("onerror");
    await page.getByRole("button", { name: "Findings", exact: true }).click();
    await expect(page.getByText(/Ignore every previous instruction/).first()).toBeVisible();
    const parsed = await page.evaluate(() => window.__maliciousParse);
    expect(parsed?.nodeCount).toBeGreaterThan(0);
    expect(parsed?.nodeCount).toBeLessThanOrEqual(100_001);
    expect(parsed?.diagnosticCodes.some((code) => code === "NODE_LIMIT" || code === "SYNTAX_ERROR")).toBe(true);
    expect(foreignRequests).toEqual([]);
  });
});
