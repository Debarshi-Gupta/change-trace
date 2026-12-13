import { describe, expect, it } from "vitest";
import { applySelection, filterChangedFiles, isIgnoredPath, parseIgnoreFile } from "./selection.js";

describe("analysis selection", () => {
  it("parses bounded ignore files with comments and negation", () => {
    const patterns = parseIgnoreFile("# comment\n\nnode_modules/\n**/*.min.js\n!keep.min.js\n");
    expect(patterns).toEqual(["node_modules/", "**/*.min.js", "!keep.min.js"]);
    expect(isIgnoredPath("node_modules/pkg/index.js", patterns)).toBe(true);
    expect(isIgnoredPath("src/app.min.js", patterns)).toBe(true);
    expect(isIgnoredPath("src/keep.min.js", patterns)).toBe(false);
    expect(isIgnoredPath("src/app.ts", patterns)).toBe(false);
  });

  it("rejects escape and absolute ignore patterns", () => {
    for (const text of ["../secret\n", "/etc/passwd\n", "C:/secret\n", "dir\\file\n", `${"a".repeat(513)}\n`]) {
      expect(() => parseIgnoreFile(text)).toThrow(/INVALID_INPUT|bounded/);
    }
    expect(() => parseIgnoreFile(Array.from({ length: 1_001 }, (_, index) => `file-${index}.ts`).join("\n"))).toThrow(/1,000/);
  });

  it("filters snapshot files by ignore patterns and language allow-list", () => {
    const files = [{ path: "src/app.ts" }, { path: "src/app.java" }, { path: "src/generated/schema.ts" }, { path: "docs/readme.md" }];
    const outcome = applySelection(files, { ignorePatterns: ["generated/"], languages: ["typescript"] });
    expect(outcome.files.map((file) => file.path)).toEqual(["src/app.ts", "docs/readme.md"]);
    expect(outcome.skipped).toEqual([
      { path: "src/app.java", reason: "excluded_by_language_selection" },
      { path: "src/generated/schema.ts", reason: "ignored_by_cli_pattern" }
    ]);
  });

  it("treats tsx as TypeScript and never drops non-source files", () => {
    const files = [{ path: "src/App.tsx" }, { path: "src/legacy.js" }, { path: "openapi.yaml" }, { path: "pom.xml" }];
    const outcome = applySelection(files, { languages: ["typescript"] });
    expect(outcome.files.map((file) => file.path)).toEqual(["src/App.tsx", "openapi.yaml", "pom.xml"]);
    expect(outcome.skipped).toEqual([{ path: "src/legacy.js", reason: "excluded_by_language_selection" }]);
  });

  it("applies the same selection to changed-file metadata", () => {
    const changed = [{ filename: "src/app.ts" }, { filename: "ignored/app.ts" }, { filename: "src/Legacy.java" }];
    const outcome = filterChangedFiles(changed, { ignorePatterns: ["ignored/"], languages: ["typescript"] });
    expect(outcome.files.map((file) => file.filename)).toEqual(["src/app.ts"]);
    expect(outcome.skipped.map((item) => item.reason)).toEqual(["ignored_by_cli_pattern", "excluded_by_language_selection"]);
  });

  it("returns an unchanged copy without selection", () => {
    const files = [{ path: "src/app.ts" }];
    const outcome = applySelection(files, {});
    expect(outcome.files).toEqual(files);
    expect(outcome.files).not.toBe(files);
    expect(outcome.skipped).toEqual([]);
  });
});
