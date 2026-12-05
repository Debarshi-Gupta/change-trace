import * as core from "@actions/core";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { normalizeRepositoryInput } from "@changetrace/github-client";
import { analyzePublicPullRequest } from "@changetrace/runtime-node";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import { resolveActionInputs } from "./inputs.js";

async function run(): Promise<void> {
  const event = await readEvent();
  const inputs = resolveActionInputs({ repository: core.getInput("repository") || process.env.GITHUB_REPOSITORY || "", "pull-number": core.getInput("pull-number"), "max-files": core.getInput("max-files"), "max-bytes": core.getInput("max-bytes"), format: core.getInput("format"), "fail-on": core.getInput("fail-on") }, event);
  const repoUrl = inputs.repository.includes("://") ? inputs.repository : `https://github.com/${inputs.repository}`;
  const input = normalizeRepositoryInput(repoUrl, inputs.pullNumber);
  const { report } = await analyzePublicPullRequest(input.repository, input.number, { maxFiles: inputs.maxFiles, maxCompressedBytes: inputs.maxBytes, onProgress: (phase) => core.info(`ChangeTrace phase: ${phase}`) });
  const jsonPath = "changetrace-report.json", markdownPath = "changetrace-report.md";
  if (inputs.formats.includes("json")) { await writeFile(jsonPath, serializeReport(report), { encoding: "utf8", mode: 0o600 }); core.setOutput("report-json", jsonPath); }
  if (inputs.formats.includes("md")) { await writeFile(markdownPath, renderMarkdown(report), { encoding: "utf8", mode: 0o600 }); core.setOutput("report-markdown", markdownPath); }
  const markdown = renderMarkdown(report);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`, { encoding: "utf8" });
  core.info(`ChangeTrace ${report.risk.recommendation}; ${report.completeness.status}; tests were not executed.`);
  if (inputs.failOn === "critical" && report.findings.some((finding) => finding.severity === "CRITICAL")) core.setFailed("Critical ChangeTrace finding detected.");
  if (inputs.failOn === "high" && report.findings.some((finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH")) core.setFailed("High or critical ChangeTrace finding detected.");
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
run().catch((error: unknown) => core.setFailed(error instanceof Error ? error.message.replace(/[\r\n\t]/g, " ").slice(0, 500) : "ChangeTrace action failed."));
