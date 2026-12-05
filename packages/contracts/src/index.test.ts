import { describe, expect, it } from "vitest";
import { AnalysisReportSchema, ConfidenceSchema } from "./index";

describe("domain contracts", () => {
  it("keeps UNKNOWN distinct from LOW", () => {
    expect(ConfidenceSchema.safeParse("UNKNOWN").success).toBe(true);
    expect(ConfidenceSchema.safeParse("LOW").success).toBe(false);
  });
  it("rejects reports without a versioned report shape", () => {
    expect(AnalysisReportSchema.safeParse({ schemaVersion: "2.0" }).success).toBe(false);
  });
});
