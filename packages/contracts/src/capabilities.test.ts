import { describe, expect, it } from "vitest";
import { CAPABILITY_MATRIX } from "./capabilities.js";

describe("shared capability matrix", () => {
  it("publishes versioned, unique supported/unsupported/limit entries", () => {
    expect(CAPABILITY_MATRIX.engineVersion).toBe("0.1.0");
    expect(CAPABILITY_MATRIX.schemaVersion).toBe("1.0");
    expect(new Set(CAPABILITY_MATRIX.supported.map((item) => item.title)).size).toBe(CAPABILITY_MATRIX.supported.length);
    expect(new Set(CAPABILITY_MATRIX.unsupported.map((item) => item.name)).size).toBe(CAPABILITY_MATRIX.unsupported.length);
    expect(new Set(CAPABILITY_MATRIX.limits.map((item) => item.name)).size).toBe(CAPABILITY_MATRIX.limits.length);
    expect(CAPABILITY_MATRIX.confidence.map((item) => item.level)).toEqual(["CONFIRMED", "PROBABLE", "POSSIBLE", "UNKNOWN"]);
    expect(CAPABILITY_MATRIX.unsupported.map((item) => item.name)).toEqual(expect.arrayContaining(["Python", "AsyncAPI"]));
    expect(CAPABILITY_MATRIX.versionTie).toContain("engine 0.1.0");
  });
});
