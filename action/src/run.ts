import { writeFile as writeFileDefault } from "node:fs/promises";
import { resolve } from "node:path";
import { normalizeRepositoryInput } from "@changetrace/github-client";
import { analyzePublicPullRequest, type PublicAnalysisOptions } from "@changetrace/runtime-node";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import type { ActionInputs } from "./inputs.js";

type AnalysisReport = Awaited<ReturnType<typeof analyzePublicPullRequest>>["report"];
type AnalyzeReport = (repository: Parameters<typeof analyzePublicPullRequest>[0], number: number, options: PublicAnalysisOptions) => Promise<{ report: AnalysisReport }>;

export interface ActionRunOptions {
  analyze?: AnalyzeReport;
  configText?: string;
  cwd?: string;
  writeFile?: (path: string, data: string) => Promise<void>;
  onProgress?: (phase: string) => void;
}
export interface ActionRunResult {
  report: AnalysisReport;
  markdown: string;
  jsonPath?: string;
  markdownPath?: string;
  failure?: "critical" | "high";
}

/** Runs the shared engine and writes artifacts; no repository code is checked out or executed. */
export async function runAction(inputs: ActionInputs, options: ActionRunOptions = {}): Promise<ActionRunResult> {
  const repoUrl = inputs.repository.includes("://") ? inputs.repository : `https://github.com/${inputs.repository}`;
  const input = normalizeRepositoryInput(repoUrl, inputs.pullNumber);
  const analyze = options.analyze ?? analyzePublicPullRequest;
  const { report } = await analyze(input.repository, input.number, {
    maxFiles: inputs.maxFiles,
    maxCompressedBytes: inputs.maxBytes,
    maxImpactDepth: inputs.maxDepth,
    ...(options.configText === undefined ? {} : { configText: options.configText, configSource: "--config" }),
    ...(options.onProgress === undefined ? {} : { onProgress: options.onProgress })
  });
  const write = options.writeFile ?? ((path: string, data: string) => writeFileDefault(path, data, { encoding: "utf8", mode: 0o600 }));
  const basePath = options.cwd === undefined ? (name: string) => name : (name: string) => resolve(options.cwd!, name);
  const result: ActionRunResult = { report, markdown: renderMarkdown(report) };
  if (inputs.formats.includes("json")) {
    result.jsonPath = "changetrace-report.json";
    await write(basePath(result.jsonPath), serializeReport(report));
  }
  if (inputs.formats.includes("md")) {
    result.markdownPath = "changetrace-report.md";
    await write(basePath(result.markdownPath), result.markdown);
  }
  if (inputs.failOn === "critical" && report.findings.some((finding) => finding.severity === "CRITICAL")) result.failure = "critical";
  if (inputs.failOn === "high" && report.findings.some((finding) => finding.severity === "CRITICAL" || finding.severity === "HIGH")) result.failure = "high";
  return result;
}
