import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateChangeTraceConfig } from "./config.js";

const example = readFileSync(new URL("../../../docs/changetrace.example.yml", import.meta.url), "utf8");

describe("documented configuration example", () => {
  it("validates without errors, unknown keys, or unapplied-field warnings", () => {
    const result = validateChangeTraceConfig(example);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.config).toMatchObject({
      version: 1,
      analysis: { maxImpactDepth: 5, includePossibleEdges: false },
      apiSpecs: ["specs/billing.yaml"],
      coverage: { currentReports: ["coverage/lcov.info"] }
    });
    expect(Object.keys(result.config?.services ?? {}).sort()).toEqual(["billing-api", "orders-api"]);
  });
});
