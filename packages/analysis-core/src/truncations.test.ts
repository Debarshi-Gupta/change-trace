import { describe, expect, it } from "vitest";
import { buildTruncations } from "./index.js";

describe("machine-readable truncation codes", () => {
  it("emits each stable code prefix and preserves extra runtime codes in order", () => {
    const codes = buildTruncations({
      parseSkipped: 3,
      patchIncomplete: true,
      impactTruncated: true,
      graphTruncated: true,
      fileListIncomplete: true,
      extra: ["PATH_CAP: synthetic runtime bound."]
    });
    expect(codes.map((item) => item.split(":")[0])).toEqual(["PARSE_CAP", "PATCH_CAP", "IMPACT_DEPTH", "GRAPH_CAP", "FILE_LIST_CAP", "PATH_CAP"]);
    expect(codes[0]).toContain("3 supported source files");
  });

  it("returns no codes when no limit applies", () => {
    expect(buildTruncations({})).toEqual([]);
  });
});
