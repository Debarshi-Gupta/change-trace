import type { AnalysisReport } from "@changetrace/contracts";

const demoShaBase = "8f0d74c9f37a22eecdb54801d22b7b403110cb82";
const demoShaHead = "c1d92a3cbe90fa317d22bdc1c2d7181fda34ca81";

const ordersContract: AnalysisReport = {
  schemaVersion: "1.0", reportId: "ct-sample-orders-contract", generatedAt: "2026-12-05T08:00:00.000Z",
  engine: { version: "0.1.0", parserVersions: { "tree-sitter-java": "not-loaded", "tree-sitter-typescript": "not-loaded" }, ruleSetVersion: "1.0" },
  repository: { host: "github.com", owner: "sample-org", name: "commerce-suite", url: "https://github.com/sample-org/commerce-suite", visibility: "public" },
  pullRequest: { number: 142, title: "Remove deprecated customer identifier", url: "https://github.com/sample-org/commerce-suite/pull/142", state: "open", draft: false, merged: false, baseSha: demoShaBase, headSha: demoShaHead, baseRef: "main", headRef: "remove-customer-id" },
  completeness: { status: "PARTIAL", supportedLanguages: ["java", "typescript"], unsupportedFiles: 3, ignoredFiles: 8, parserErrors: 0, truncations: [], limitations: ["This is a synthetic precomputed sample, not a live repository analysis.", "Runtime dependency injection is not fully resolved.", "Tests were discovered but not executed."] },
  summary: { changedFiles: 4, changedSymbols: 2, impactedServices: 2, impactedNodes: 3, contractsChanged: 1, candidateTests: 2, findingsBySeverity: { HIGH: 1, MEDIUM: 1, UNKNOWN: 1 } },
  changes: [{ id: "change:orders-openapi", status: "MODIFIED", oldPath: "contracts/orders.yaml", newPath: "contracts/orders.yaml", additions: 2, deletions: 4, patchAvailable: true, isGenerated: false, category: "CONTRACT", symbolChanges: [], limitations: [] }],
  evidence: [
    { evidenceId: "ev:billing", snapshotSha: demoShaHead, path: "services/billing/OrderClient.java", startLine: 44, evidenceKind: "AST_IMPORT" },
    { evidenceId: "ev:warehouse", snapshotSha: demoShaHead, path: "services/warehouse/OrderReader.ts", startLine: 21, evidenceKind: "HEURISTIC" },
    { evidenceId: "ev:contract-base", snapshotSha: demoShaBase, path: "contracts/orders.yaml", evidenceKind: "OPENAPI" },
    { evidenceId: "ev:contract-head", snapshotSha: demoShaHead, path: "contracts/orders.yaml", evidenceKind: "OPENAPI" },
    { evidenceId: "ev:test-billing", snapshotSha: demoShaHead, path: "services/billing/OrderClientTest.java", evidenceKind: "TEST_CONVENTION" },
    { evidenceId: "ev:test-orders", snapshotSha: demoShaHead, path: "services/orders/OrderControllerTest.java", evidenceKind: "TEST_CONVENTION" }
  ],
  graph: {
    nodes: [
      { id: "API_SCHEMA:OrderResponse", type: "API_SCHEMA", label: "OrderResponse", path: "contracts/orders.yaml", changed: true },
      { id: "SERVICE:billing-client", type: "SERVICE", label: "billing-client", path: "services/billing" },
      { id: "SERVICE:warehouse-worker", type: "SERVICE", label: "warehouse-worker", path: "services/warehouse" }
    ],
    edges: [
      { id: "e:billing", from: "SERVICE:billing-client", to: "API_SCHEMA:OrderResponse", type: "CONSUMES", confidence: "PROBABLE", detector: "openapi-client-reference", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:billing", snapshotSha: demoShaHead, path: "services/billing/OrderClient.java", startLine: 44, evidenceKind: "AST_IMPORT" }] },
      { id: "e:warehouse", from: "SERVICE:warehouse-worker", to: "API_SCHEMA:OrderResponse", type: "CONSUMES", confidence: "POSSIBLE", detector: "contract-name-match", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:warehouse", snapshotSha: demoShaHead, path: "services/warehouse/OrderReader.ts", startLine: 21, evidenceKind: "HEURISTIC" }], limitations: ["Name/path heuristic only"] }
    ],
    impactPaths: [
      { id: "path:billing", seedNodeId: "API_SCHEMA:OrderResponse", impactedNodeId: "SERVICE:billing-client", edgeIds: ["e:billing"], depth: 1, confidence: "PROBABLE" },
      { id: "path:warehouse", seedNodeId: "API_SCHEMA:OrderResponse", impactedNodeId: "SERVICE:warehouse-worker", edgeIds: ["e:warehouse"], depth: 1, confidence: "POSSIBLE" }
    ]
  },
  contracts: [{ id: "contract:customerId", ruleId: "OPENAPI-RESPONSE-PROPERTY-REMOVED", severity: "HIGH", confidence: "CONFIRMED", operation: "GET /orders/{id}", schema: "OrderResponse.customerId", evidenceIds: ["ev:contract-base", "ev:contract-head"], consumerNodeIds: ["SERVICE:billing-client"], consumerConfidence: "PROBABLE", limitations: [] }],
  candidateTests: [
    { id: "test:billing", path: "services/billing/OrderClientTest.java", framework: "JUnit", association: "Package and naming convention", confidence: "PROBABLE", evidenceIds: ["ev:test-billing"] },
    { id: "test:orders", path: "services/orders/OrderControllerTest.java", framework: "JUnit", association: "Changed service convention", confidence: "POSSIBLE", evidenceIds: ["ev:test-orders"] }
  ],
  recommendedTests: [
    { id: "test:orders", path: "services/orders/OrderControllerTest.java", framework: "JUnit", association: "Changed service convention", confidence: "POSSIBLE", evidenceIds: ["ev:test-orders"], rank: 1, reason: "SERVICE_MAPPING" },
    { id: "test:billing", path: "services/billing/OrderClientTest.java", framework: "JUnit", association: "Package and naming convention", confidence: "PROBABLE", evidenceIds: ["ev:test-billing"], rank: 2, reason: "PATH_CONVENTION" }
  ],
  testsExecuted: [],
  coverageEvidence: [],
  verificationGaps: [{ id: "gap:billing", nodeId: "SERVICE:billing-client", message: "Tests were not executed; no supplied coverage evidence is available.", evidenceIds: [] }],
  findings: [{ id: "finding:openapi", ruleId: "OPENAPI-RESPONSE-PROPERTY-REMOVED", severity: "HIGH", confidence: "CONFIRMED", title: "Response property removed", explanation: "The base contract declared OrderResponse.customerId and the head contract does not. A probable consumer was identified in billing-client.", impactedNodeIds: ["SERVICE:billing-client"], changedNodeIds: ["API_SCHEMA:OrderResponse"], evidenceIds: ["ev:contract-base", "ev:contract-head", "ev:billing"], impactPathIds: ["path:billing"], relatedContractIds: ["contract:customerId"], candidateTestIds: ["test:billing"], recommendedActions: ["Review consumers of GET /orders/{id}", "Update contract tests or provide a deprecation window"], scoreContribution: 25, limitations: ["Static consumer mapping is not runtime evidence"] }],
  risk: { index: 43, recommendation: "CAUTION", factors: [{ ruleId: "OPENAPI_CONFIRMED_BREAKING", points: 25 }, { ruleId: "PROBABLE_IMPACT", points: 4 }, { ruleId: "VERIFICATION_GAP", points: 10 }, { ruleId: "CANDIDATE_WITHOUT_EXECUTION_EVIDENCE", points: 4 }], caveat: "Deterministic review heuristic; not a calibrated probability of failure or release safety." },
  diagnostics: { durationsMs: {}, counters: { changedFiles: 4 }, warnings: ["Precomputed synthetic demonstration data."] }
};

function checkoutSourceScenario(): AnalysisReport {
  const scenario = structuredClone(ordersContract);
  scenario.reportId = "ct-sample-checkout-source";
  scenario.repository = { host: "github.com", owner: "sample-org", name: "fulfillment", url: "https://github.com/sample-org/fulfillment", visibility: "public" };
  scenario.pullRequest = { ...scenario.pullRequest, number: 88, title: "Tighten order lookup and add audit coverage", url: "https://github.com/sample-org/fulfillment/pull/88", headRef: "order-lookup", baseSha: demoShaBase, headSha: demoShaHead };
  scenario.summary = { ...scenario.summary, changedFiles: 2, changedSymbols: 2, impactedServices: 1, impactedNodes: 2, contractsChanged: 0, candidateTests: 1, findingsBySeverity: { MEDIUM: 1, UNKNOWN: 1 } };
  scenario.changes = [
    { id: "change:order-service", status: "MODIFIED", oldPath: "services/orders/OrderService.java", newPath: "services/orders/OrderService.java", additions: 3, deletions: 2, patchAvailable: true, isGenerated: false, category: "SOURCE", symbolChanges: [{ id: "sym:lookup", kind: "method", name: "lookup", confidence: "CONFIRMED" }], limitations: [] },
    { id: "change:order-test", status: "MODIFIED", oldPath: "services/orders/OrderServiceTest.java", newPath: "services/orders/OrderServiceTest.java", additions: 6, deletions: 0, patchAvailable: true, isGenerated: false, category: "TEST", symbolChanges: [], limitations: [] }
  ];
  scenario.evidence = [
    { evidenceId: "ev:order-call", snapshotSha: demoShaHead, path: "services/billing/InvoiceReader.java", startLine: 18, evidenceKind: "AST_CALL" },
    { evidenceId: "ev:order-test", snapshotSha: demoShaHead, path: "services/orders/OrderServiceTest.java", evidenceKind: "TEST_CONVENTION" }
  ];
  scenario.graph = {
    nodes: [
      { id: "FILE:services/orders/OrderService.java", type: "FILE", label: "OrderService.java", path: "services/orders/OrderService.java", changed: true },
      { id: "FILE:services/billing/InvoiceReader.java", type: "FILE", label: "InvoiceReader.java", path: "services/billing/InvoiceReader.java" },
      { id: "SERVICE:orders", type: "SERVICE", label: "orders", path: "services/orders" }
    ],
    edges: [
      { id: "e:invoice-reader", from: "FILE:services/billing/InvoiceReader.java", to: "FILE:services/orders/OrderService.java", type: "CALLS", confidence: "PROBABLE", detector: "tree-sitter-unique-local-call", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:order-call", snapshotSha: demoShaHead, path: "services/billing/InvoiceReader.java", startLine: 18, evidenceKind: "AST_CALL" }], limitations: ["Unique lexical match only; runtime dispatch is not established."] }
    ],
    impactPaths: [{ id: "path:invoice", seedNodeId: "FILE:services/orders/OrderService.java", impactedNodeId: "FILE:services/billing/InvoiceReader.java", edgeIds: ["e:invoice-reader"], depth: 1, confidence: "PROBABLE" }]
  };
  scenario.contracts = [];
  scenario.candidateTests = [{ id: "test:order-service", path: "services/orders/OrderServiceTest.java", framework: "JUnit", association: "Direct package and naming convention", confidence: "PROBABLE", evidenceIds: ["ev:order-test"] }];
  scenario.recommendedTests = [{ ...scenario.candidateTests[0]!, rank: 1, reason: "PATH_CONVENTION" }];
  scenario.verificationGaps = [{ id: "gap:invoice", nodeId: "FILE:services/billing/InvoiceReader.java", message: "A probable consumer has no candidate test in the indexed snapshots.", evidenceIds: [] }];
  scenario.findings = [
    { id: "finding:order-call", ruleId: "PROBABLE_DEPENDENT_CALL", severity: "MEDIUM", confidence: "PROBABLE", title: "Probable caller of a changed method", explanation: "A unique local call from InvoiceReader.java matches the changed OrderService lookup method. Overload and runtime dispatch are not resolved.", impactedNodeIds: ["FILE:services/billing/InvoiceReader.java"], changedNodeIds: ["FILE:services/orders/OrderService.java"], evidenceIds: ["ev:order-call"], impactPathIds: ["path:invoice"], relatedContractIds: [], candidateTestIds: ["test:order-service"], recommendedActions: ["Review the caller and run its package tests in your own CI."], scoreContribution: 4, limitations: ["Static call matching is not runtime evidence."] },
    { id: "finding:coverage-gap", ruleId: "VERIFICATION_GAP", severity: "UNKNOWN", confidence: "UNKNOWN", title: "Probable consumer has no candidate test", explanation: "No candidate test was associated with the probable consumer in the indexed snapshots. This does not prove that no test exists.", impactedNodeIds: ["FILE:services/billing/InvoiceReader.java"], changedNodeIds: [], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Inspect the consumer's test suite manually."], scoreContribution: 0, limitations: ["Test discovery uses direct imports and path conventions only."] }
  ];
  scenario.risk = { index: 22, recommendation: "READY_FOR_VERIFICATION", factors: [{ ruleId: "PROBABLE_IMPACT", points: 4 }, { ruleId: "VERIFICATION_GAP", points: 10 }], caveat: "Deterministic review heuristic; not a calibrated probability of failure or release safety." };
  return scenario;
}

export interface SampleScenario { id: string; label: string; description: string; report: AnalysisReport; }

export const SAMPLE_SCENARIOS: readonly SampleScenario[] = [
  { id: "orders-contract", label: "Removed response field", description: "An OpenAPI response property is removed and two services consume the operation.", report: ordersContract },
  { id: "checkout-source", label: "Probable source caller", description: "A Java method changes and a unique local caller is identified without runtime resolution.", report: checkoutSourceScenario() }
];

export const DEFAULT_SAMPLE_ID = "orders-contract";

/** Bounded demonstration patch text for the sample diff surface; never used as a live fallback. */
export const SAMPLE_PATCHES: Readonly<Record<string, string>> = {
  "contracts/orders.yaml": "@@ -38,9 +38,7 @@ components:\n   schemas:\n     OrderResponse:\n       type: object\n       properties:\n         id:\n           type: string\n-        customerId:\n-          type: string\n-          description: Deprecated customer identifier.\n         total:\n           type: number",
  "services/orders/OrderService.java": "@@ -12,8 +12,9 @@ public class OrderService {\n-  public Order lookup(String customerId) {\n-    return repository.findByCustomer(customerId);\n+  public Order lookup(String orderId) {\n+    audit.record(orderId);\n+    return repository.findByOrder(orderId);\n   }\n }",
  "services/orders/OrderServiceTest.java": "@@ -8,3 +8,9 @@ class OrderServiceTest {\n+  @Test\n+  void lookupRecordsAudit() {\n+    service.lookup(\"order-1\");\n+    verify(audit).record(\"order-1\");\n+  }\n }"
};

export function sampleScenario(id: string): SampleScenario | undefined { return SAMPLE_SCENARIOS.find((scenario) => scenario.id === id); }
