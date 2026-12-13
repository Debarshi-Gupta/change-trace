#!/usr/bin/env node
// Rebuilds the Action bundle into a temporary directory and compares it byte-for-byte with the
// tracked action/dist output. Never mutates action/dist, so a stale bundle fails instead of being
// silently repaired. Enforces the deterministic-rebuild requirement for the shipped action.
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const root = resolve(import.meta.dirname, "..");
const actionDirectory = join(root, "action");
const distDirectory = join(actionDirectory, "dist");
const esbuild = createRequire(join(actionDirectory, "package.json")).resolve("esbuild/bin/esbuild");

// The shipped bundle is CommonJS (`--format=cjs`). A `"type": "module"` package scope would make
// Node run dist/index.js as ESM and crash before the action starts, so refuse that combination.
const manifest = JSON.parse(await readFile(join(actionDirectory, "package.json"), "utf8"));
if (manifest.type === "module") {
  console.error('action/package.json sets "type": "module" but dist/index.js is a CommonJS bundle; remove the field or rebuild as ESM.');
  process.exit(1);
}

async function hashes(directory) {
  const result = new Map();
  for (const name of (await readdir(directory)).sort()) {
    const bytes = await readFile(join(directory, name));
    result.set(name, createHash("sha256").update(bytes).digest("hex"));
  }
  return result;
}

function run(command, args, options) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: false, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const temporary = await mkdtemp(join(tmpdir(), "changetrace-action-"));
try {
  run(process.execPath, [esbuild, "src/index.ts", "--bundle", "--platform=node", "--target=node24", "--format=cjs", "--define:import.meta.url=__filename", "--log-level=error", `--outfile=${join(temporary, "index.js")}`], { cwd: actionDirectory });
  run(process.execPath, [join(root, "packages", "parser-adapters", "scripts", "copy-wasm.mjs"), temporary], { cwd: root });

  const expected = await hashes(temporary);
  const actual = await hashes(distDirectory);
  const failures = [];
  for (const [name, hash] of expected) {
    if (!actual.has(name)) failures.push(`action/dist/${name} is missing; run pnpm build:action.`);
    else if (actual.get(name) !== hash) failures.push(`action/dist/${name} does not match a fresh build; run pnpm build:action.`);
  }
  for (const name of actual.keys()) if (!expected.has(name)) failures.push(`action/dist/${name} is not produced by the build.`);

  if (failures.length) {
    console.error(failures.map((message) => `- ${message}`).join("\n"));
    process.exitCode = 1;
  } else {
    console.log(`Action dist matches a fresh build (${expected.size} files, sha256 verified).`);
  }
} finally {
  await rm(temporary, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
