import { describe, expect, it } from "vitest";
import { deriveCompletenessStatus, type CompletenessEvidence } from "./completeness.js";

const clean: CompletenessEvidence = { insufficientEvidence: false, unsupportedFiles: 0, parserErrors: 0, truncationCount: 0, parseSkipped: 0, fileListIncomplete: false };

describe("derived completeness truth table", () => {
  const cases: Array<[string, Partial<CompletenessEvidence>, "COMPLETE" | "PARTIAL" | "INSUFFICIENT"]> = [
    ["clean analysis is COMPLETE", {}, "COMPLETE"],
    ["a disclosed unsupported changed file is PARTIAL", { unsupportedFiles: 1 }, "PARTIAL"],
    ["a parser error on a changed source is PARTIAL", { parserErrors: 1 }, "PARTIAL"],
    ["any truncation code is PARTIAL", { truncationCount: 1 }, "PARTIAL"],
    ["the parse budget skipping files is PARTIAL", { parseSkipped: 1 }, "PARTIAL"],
    ["a truncated changed-file list is PARTIAL", { fileListIncomplete: true }, "PARTIAL"],
    ["missing evidence is INSUFFICIENT", { insufficientEvidence: true }, "INSUFFICIENT"],
    ["INSUFFICIENT wins over a disclosed limit", { insufficientEvidence: true, truncationCount: 2, unsupportedFiles: 1 }, "INSUFFICIENT"]
  ];

  for (const [name, overrides, expected] of cases) {
    it(name, () => expect(deriveCompletenessStatus({ ...clean, ...overrides })).toBe(expected));
  }
});
