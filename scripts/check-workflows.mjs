#!/usr/bin/env node
// Deterministic workflow/metadata invariants that complement actionlint in CI.
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const failures = [];
const fail = (message) => failures.push(message);

const workflowsDirectory = join(root, ".github", "workflows");
for (const entry of (await readdir(workflowsDirectory)).filter((name) => name.endsWith(".yml") || name.endsWith(".yaml")).sort()) {
  const path = join(workflowsDirectory, entry);
  const text = await readFile(path, "utf8");
  if (/pull_request_target/.test(text)) fail(`${entry}: pull_request_target is forbidden for untrusted pull requests.`);
  if (!/^permissions:/m.test(text)) fail(`${entry}: an explicit top-level permissions block is required.`);
  for (const permission of ["contents", "pull-requests", "checks", "actions"]) {
    if (new RegExp(`^\\s+${permission}:\\s*write\\s*$`, "m").test(text)) fail(`${entry}: ${permission}: write is not allowed by default.`);
  }
  if (entry === "deploy-pages.yml" && !/^\s+deployments:\s*write\s*$/m.test(text)) fail(`${entry}: the manual Pages workflow must declare deployments: write.`);
}

const readme = await readFile(join(root, "README.md"), "utf8");
for (const match of readme.matchAll(/^[ \t]*(?:-[ \t]*)?uses:[ \t]*([^\s#]+)/gm)) {
  const reference = match[1];
  if (reference.startsWith("actions/") && /@v\d+$/.test(reference)) continue;
  if (!/@[0-9a-f]{40}$/.test(reference)) fail(`README.md: sample workflow reference ${reference} must be pinned to a full 40-character commit SHA.`);
}

// The Action cannot declare permissions in action.yml, so the documented usage example must carry
// the least-privilege contract. A missing block is a lint failure, not documentation drift.
let readmeWorkflowSamples = 0;
for (const block of readme.matchAll(/```ya?ml\r?\n([\s\S]*?)```/g)) {
  const sample = block[1];
  if (!/^[ \t]*(?:-[ \t]*)?uses:[ \t]*\S+/m.test(sample)) continue;
  readmeWorkflowSamples += 1;
  if (/pull_request_target/.test(sample)) fail("README.md: sample workflow must not use pull_request_target.");
  const permissions = /^permissions:\s*$\n((?:[ \t]+.*\n?)+)/m.exec(sample)?.[1] ?? "";
  if (!/^\s+contents:\s*read\s*$/m.test(permissions)) fail("README.md: sample workflow must declare permissions: contents: read.");
  if (/^\s+(?:contents|pull-requests|checks|actions):\s*write\s*$/m.test(permissions)) fail("README.md: sample workflow must not request write permissions.");
}
if (readmeWorkflowSamples === 0) fail("README.md: expected at least one sample Action workflow.");

const metadata = await readFile(join(root, "action", "action.yml"), "utf8");
if (!/^\s*using:\s*node24\s*$/m.test(metadata)) fail("action/action.yml: runs.using must be node24.");
if (!/^\s*main:\s*dist\/index\.js\s*$/m.test(metadata)) fail("action/action.yml: runs.main must be dist/index.js.");
for (const input of ["repository", "pull-number", "config", "max-files", "max-bytes", "max-depth", "format", "fail-on"]) {
  if (!new RegExp(`^\\s{2}${input.replace("-", "\\-")}:`, "m").test(metadata)) fail(`action/action.yml: missing input ${input}.`);
}
for (const output of ["report-json", "report-markdown"]) {
  if (!new RegExp(`^\\s{2}${output}:`, "m").test(metadata)) fail(`action/action.yml: missing output ${output}.`);
}

if (failures.length) {
  console.error(failures.map((message) => `- ${message}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Workflow invariants passed (${(await readdir(workflowsDirectory)).length} workflow files, action metadata, README sample).`);
}
