// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import type { AnalysisReport } from "@changetrace/contracts";
import { DiffView, hunkCount, parsePatch } from "./DiffView.js";
import { findingCategory, filterFindings } from "./Findings.js";
import { projectGraph } from "./GraphView.js";
import { decodeReportReference, encodeReportReference, liveReportId } from "./report-id.js";
import { sampleScenario } from "./samples.js";

const scenario = sampleScenario("orders-contract")!;

describe("findings filters and categories", () => {
  it("maps rule families without guessing unsupported categories", () => {
    expect(findingCategory("OPENAPI-RESPONSE-PROPERTY-REMOVED")).toBe("CONTRACT");
    expect(findingCategory("ASYNCAPI_NOT_ANALYZED")).toBe("CONTRACT");
    expect(findingCategory("DATABASE_MIGRATION_CHANGED")).toBe("MIGRATION");
    expect(findingCategory("VERIFICATION_GAP")).toBe("TEST");
    expect(findingCategory("PROBABLE_DEPENDENT_CALL")).toBe("SOURCE");
    expect(findingCategory("SOMETHING_ELSE")).toBe("OTHER");
  });

  it("filters by severity, confidence, category and free text", () => {
    const findings = scenario.report.findings;
    expect(filterFindings(findings, { severity: "HIGH" })).toHaveLength(1);
    expect(filterFindings(findings, { confidence: "CONFIRMED" })).toHaveLength(1);
    expect(filterFindings(findings, { category: "CONTRACT" })).toHaveLength(1);
    expect(filterFindings(findings, { query: "customerId" })).toHaveLength(1);
    expect(filterFindings(findings, { query: "no-match-anywhere" })).toEqual([]);
  });
});

describe("bounded graph projection", () => {
  function graphReport(count: number): AnalysisReport {
    const nodes = Array.from({ length: count }, (_, index) => ({ id: `FILE:services/svc-${index % 3}/f${index}.ts`, type: "FILE", label: `f${index}.ts`, path: `services/svc-${index % 3}/f${index}.ts`, changed: index === 0 }));
    const edges = nodes.slice(1, 40).map((node, index) => ({ id: `e${index}`, from: node.id, to: nodes[0]!.id, type: "IMPORTS", confidence: "CONFIRMED" as const, detector: "test", ruleVersion: "1", evidence: [] }));
    return { ...scenario.report, graph: { nodes, edges, impactPaths: [] } };
  }

  it("aggregates above 5,000 nodes into deterministic service groups", () => {
    const projection = projectGraph(graphReport(5_001));
    expect(projection.aggregated).toBe(true);
    expect(projection.nodes.length).toBe(3);
    expect(projection.omitted).toBe(4_998);
    expect(projection.nodes.map((node) => node.id)).toEqual(["GROUP:services/svc-0", "GROUP:services/svc-1", "GROUP:services/svc-2"]);
  });

  it("caps the visible list below the aggregation threshold and discloses the omission", () => {
    const projection = projectGraph(graphReport(620), 500, 5_000);
    expect(projection.aggregated).toBe(false);
    expect(projection.nodes).toHaveLength(500);
    expect(projection.omitted).toBe(120);
    expect(projection.nodes[0]!.changed).toBe(true);
  });
});

describe("bounded patch parsing", () => {
  const patch = "@@ -1,2 +1,3 @@\n export const a = 1;\n-export const b = 2;\n+export const b = 3;\n+export const c = 4;";

  it("tracks old and new line numbers and hunk count", () => {
    const rows = parsePatch(patch);
    expect(hunkCount(patch)).toBe(1);
    expect(rows.find((row) => row.kind === "removed")).toMatchObject({ text: "export const b = 2;", oldLine: 2 });
    expect(rows.find((row) => row.kind === "added")).toMatchObject({ text: "export const b = 3;", newLine: 2 });
    expect(rows.some((row) => row.kind === "meta")).toBe(true);
  });

  it("shows the exact file-level fallback when patch text is unavailable", () => {
    const report: AnalysisReport = { ...scenario.report, changes: [{ ...scenario.report.changes[0]!, patchAvailable: false }] };
    render(<DiffView report={report} patches={{}} />);
    expect(screen.getByText(/No bounded PR patch text is available for this file/)).toBeTruthy();
  });
});

describe("deep-link report identities", () => {
  it("round-trips sample and live references without collisions", () => {
    const sample = { kind: "sample" as const, scenarioId: "orders-contract" };
    const live = { kind: "live" as const, owner: "acme", name: "orders", baseSha: "a".repeat(40), headSha: "b".repeat(40), pullNumber: 7 };
    expect(decodeReportReference(encodeReportReference(sample))).toEqual(sample);
    expect(decodeReportReference(encodeReportReference(live))).toEqual(live);
    expect(encodeReportReference(sample)).not.toBe(encodeReportReference(live));
    expect(decodeReportReference("not-a-report")).toBeUndefined();
  });

  it("derives a stable live id from the report identity", () => {
    expect(liveReportId(scenario.report)).toBe(liveReportId({ ...scenario.report }));
  });
});
