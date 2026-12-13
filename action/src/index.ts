import * as core from "@actions/core";
import { appendFile, readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { validateChangeTraceConfig } from "@changetrace/runtime-node";
import { formatSafeError, toSafeError } from "@changetrace/contracts";
import { resolveActionInputs, resolveRepositoryInput } from "./inputs.js";
import { runAction } from "./run.js";

const MAX_CONFIG_BYTES = 64 * 1024;

async function run(): Promise<void> {
  const event = await readEvent();
  const inputs = resolveActionInputs({
    repository: resolveRepositoryInput(core.getInput("repository"), event.name, process.env.GITHUB_REPOSITORY),
    "pull-number": core.getInput("pull-number"),
    config: core.getInput("config"),
    "max-files": core.getInput("max-files"),
    "max-bytes": core.getInput("max-bytes"),
    "max-depth": core.getInput("max-depth"),
    format: core.getInput("format"),
    "fail-on": core.getInput("fail-on")
  }, event);
  const configText = await readConfigOverride(inputs.config);
  const result = await runAction(inputs, { ...(configText === undefined ? {} : { configText }), onProgress: (phase) => core.info(`ChangeTrace phase: ${phase}`) });
  if (result.jsonPath) core.setOutput("report-json", result.jsonPath);
  if (result.markdownPath) core.setOutput("report-markdown", result.markdownPath);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${result.markdown}\n`, { encoding: "utf8" });
  core.info(`ChangeTrace ${result.report.risk.recommendation}; ${result.report.completeness.status}; tests were not executed.`);
  if (result.failure === "critical") core.setFailed("Critical ChangeTrace finding detected.");
  if (result.failure === "high") core.setFailed("High or critical ChangeTrace finding detected.");
}

/** Reads an optional workspace-relative config; a missing default file means the PR snapshot config is authoritative. */
async function readConfigOverride(configPath: string): Promise<string | undefined> {
  const workspace = process.env.GITHUB_WORKSPACE ?? process.cwd();
  const path = resolve(workspace, configPath);
  try {
    const info = await stat(path);
    if (!info.isFile() || info.size > MAX_CONFIG_BYTES) throw new Error(`config must be a regular file no larger than ${MAX_CONFIG_BYTES} bytes.`);
    const text = await readFile(path, "utf8");
    const validated = validateChangeTraceConfig(text);
    if (validated.errors.length) throw new Error(`Invalid ChangeTrace configuration: ${validated.errors.slice(0, 3).join("; ")}`);
    for (const warning of validated.warnings) core.warning(warning);
    return text;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && (error as NodeJS.ErrnoException).code === "ENOENT" && configPath === ".changetrace.yml") return undefined;
    throw error;
  }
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

run().catch((error: unknown) => core.setFailed(formatSafeError(toSafeError(error, "INTERNAL_ERROR"))));
