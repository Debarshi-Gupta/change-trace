import * as core from "@actions/core";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { normalizeRepositoryInput } from "@changetrace/github-client";
import { analyzePublicPullRequest } from "@changetrace/runtime-node";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";

async function run(): Promise<void> {
  const event = await readEvent();
  const repositoryRaw = core.getInput("repository") || process.env.GITHUB_REPOSITORY || "";
  let prNumber = core.getInput("pull-number");
  if (!prNumber && event.name === "pull_request") prNumber = String(event.pullRequestNumber ?? "");
  if (!repositoryRaw || !prNumber) throw new Error("A repository and pull-number are required. Manual dispatch must provide both inputs; arbitrary SHAs are not accepted.");
  const repoUrl = repositoryRaw.includes("://") ? repositoryRaw : `https://github.com/${repositoryRaw}`;
  const input = normalizeRepositoryInput(repoUrl, prNumber);
  const maxFiles = parseBounded(core.getInput("max-files") || "2000", 2_000, 1, 3_000);
  const maxBytes = parseBounded(core.getInput("max-bytes") || "262144000", 250 * 1024 * 1024, 1, 1024 * 1024 * 1024);
  const formats = (core.getInput("format") || "json,md").split(",").map((format) => format.trim()).filter(Boolean);
  if (!formats.length || formats.some((format) => format !== "json" && format !== "md")) throw new Error("format must be json, md, or json,md.");
  const { report } = await analyzePublicPullRequest(input.repository, input.number, { maxFiles, maxCompressedBytes: maxBytes, onProgress: (phase) => core.info(`ChangeTrace phase: ${phase}`) });
  const jsonPath = "changetrace-report.json", markdownPath = "changetrace-report.md";
  if (formats.includes("json")) { await writeFile(jsonPath, serializeReport(report), { encoding: "utf8", mode: 0o600 }); core.setOutput("report-json", jsonPath); }
  if (formats.includes("md")) { await writeFile(markdownPath, renderMarkdown(report), { encoding: "utf8", mode: 0o600 }); core.setOutput("report-markdown", markdownPath); }
  const markdown = renderMarkdown(report);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`, { encoding: "utf8" });
  core.info(`ChangeTrace ${report.risk.recommendation}; ${report.completeness.status}; tests were not executed.`);
  const failOn = core.getInput("fail-on") || "never";
  if (!(["critical", "high", "never"] as string[]).includes(failOn)) throw new Error("fail-on must be critical, high, or never.");
  if (failOn === "critical" && report.findings.some((finding) => finding.severity === "CRITICAL")) core.setFailed("Critical ChangeTrace finding detected.");
  if (failOn === "high" && report.findings.some((finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH")) core.setFailed("High or critical ChangeTrace finding detected.");
}
async function readEvent(): Promise<{ name: string; pullRequestNumber?: number }> {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) return { name: process.env.GITHUB_EVENT_NAME ?? "" };
  try {
    const event: unknown = JSON.parse(await readFile(eventPath, "utf8"));
    const pr = event && typeof event === "object" ? (event as { pull_request?: { number?: unknown } }).pull_request : undefined;
    return { name: process.env.GITHUB_EVENT_NAME ?? "", ...(typeof pr?.number === "number" ? { pullRequestNumber: pr.number } : {}) };
  } catch { return { name: process.env.GITHUB_EVENT_NAME ?? "" }; }
}
function parseBounded(value: string, fallback: number, minimum: number, maximum: number): number { const parsed = Number(value || fallback); if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) throw new Error(`Numeric input must be between ${minimum} and ${maximum}.`); return parsed; }
run().catch((error: unknown) => core.setFailed(error instanceof Error ? error.message.replace(/[\r\n\t]/g, " ").slice(0, 500) : "ChangeTrace action failed."));
