import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const bundle = fileURLToPath(new URL("../dist/index.js", import.meta.url));

/**
 * The shipped bundle is CommonJS. If action/package.json ever declares `"type": "module"` again,
 * Node (and therefore the GitHub runner) rejects the bundle before any ChangeTrace code runs.
 * This executes the real tracked artifact so a build/hash check alone cannot hide the regression.
 */
describe("tracked Action bundle", () => {
  it("keeps the CJS module format and a usable import.meta.url shim", () => {
    expect(existsSync(bundle)).toBe(true);
    // web-tree-sitter initializes its Emscripten runtime with createRequire(import.meta.url).
    // In a CJS bundle esbuild otherwise replaces it with `{}`, so parser initialization fails at
    // runtime and every source file is silently reported as unparsable.
    const source = readFileSync(bundle, "utf8");
    expect(source).not.toContain("import_meta.url");
    expect(source).toContain("createRequire3(__filename)");
  });

  it("loads under Node with the package's module format before validating inputs", () => {
    expect(existsSync(bundle)).toBe(true);
    const result = spawnSync(process.execPath, [bundle], {
      encoding: "utf8",
      timeout: 30_000,
      env: {
        PATH: process.env.PATH ?? "",
        GITHUB_EVENT_NAME: "workflow_dispatch",
        GITHUB_EVENT_PATH: fileURLToPath(new URL("../dist/missing-event.json", import.meta.url))
      }
    });
    const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
    expect(output).not.toMatch(/ERR_REQUIRE_ESM|require is not defined in ES module scope/);
    expect(output).toContain("A repository is required");
    expect(result.status).toBe(1);
  }, 40_000);
});
