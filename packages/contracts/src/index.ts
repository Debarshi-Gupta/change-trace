import { z } from "zod";

export { ERROR_TAXONOMY, formatSafeError, sanitizeErrorMessage, toSafeError, type SafeError } from "./errors.js";
export { CAPABILITY_MATRIX, type CapabilityItem, type CapabilityLimit, type CapabilityMatrix, type ConfidenceMeaning, type UnsupportedItem } from "./capabilities.js";

export const ConfidenceSchema = z.enum(["CONFIRMED", "PROBABLE", "POSSIBLE", "UNKNOWN"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;
export const RepositoryRefSchema = z.object({
  host: z.enum(["github.com", "local"]), owner: z.string().min(1), name: z.string().min(1), canonicalUrl: z.string().url()
});
export type RepositoryRef = z.infer<typeof RepositoryRefSchema>;
export const PullRequestMetaSchema = z.object({
  number: z.number().int().positive(), title: z.string(), state: z.enum(["open", "closed"]), draft: z.boolean(), merged: z.boolean(),
  htmlUrl: z.string().url(), baseSha: z.string().regex(/^[0-9a-f]{40}$/i), headSha: z.string().regex(/^[0-9a-f]{40}$/i),
  baseRef: z.string(), headRef: z.string(), baseRepository: z.string(), headRepository: z.string().optional(), isFork: z.boolean(), updatedAt: z.string()
});
export type PullRequestMeta = z.infer<typeof PullRequestMetaSchema>;
export const EvidenceRefSchema = z.object({
  evidenceId: z.string(), snapshotSha: z.string().regex(/^[0-9a-f]{40}$/i), path: z.string(),
  startLine: z.number().int().positive().optional(), startColumn: z.number().int().positive().optional(),
  endLine: z.number().int().positive().optional(), endColumn: z.number().int().positive().optional(), excerptHash: z.string().optional(),
  evidenceKind: z.enum(["AST_IMPORT", "AST_DECLARATION", "AST_CALL", "MANIFEST", "ANNOTATION", "OPENAPI", "TEST_CONVENTION", "COVERAGE_FILE", "CHANGE_METADATA", "HEURISTIC"])
});
export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;
export const GraphNodeSchema = z.object({ id: z.string(), type: z.string(), label: z.string(), path: z.string().optional(), confidence: ConfidenceSchema.optional(), changed: z.boolean().optional(), detectionMethod: z.string().optional() });
export type GraphNode = z.infer<typeof GraphNodeSchema>;
export const GraphEdgeSchema = z.object({ id: z.string(), from: z.string(), to: z.string(), type: z.string(), confidence: ConfidenceSchema, detector: z.string(), ruleVersion: z.string(), evidence: z.array(EvidenceRefSchema), limitations: z.array(z.string()).optional() });
export type GraphEdge = z.infer<typeof GraphEdgeSchema>;
export const ImpactPathSchema = z.object({ id: z.string(), seedNodeId: z.string(), impactedNodeId: z.string(), edgeIds: z.array(z.string()), depth: z.number().int().nonnegative(), confidence: ConfidenceSchema });
export type ImpactPath = z.infer<typeof ImpactPathSchema>;
export const FileChangeSchema = z.object({ id: z.string(), status: z.enum(["ADDED", "MODIFIED", "DELETED", "RENAMED", "MOVED", "BINARY", "UNSUPPORTED"]), oldPath: z.string().optional(), newPath: z.string().optional(), additions: z.number().optional(), deletions: z.number().optional(), patchAvailable: z.boolean(), isGenerated: z.boolean(), category: z.enum(["SOURCE", "CONFIG", "CONTRACT", "MIGRATION", "TEST", "DOC", "BINARY", "OTHER"]), symbolChanges: z.array(z.object({ id: z.string(), kind: z.string(), name: z.string(), confidence: ConfidenceSchema })), limitations: z.array(z.string()), confidence: ConfidenceSchema.optional() });
export type FileChange = z.infer<typeof FileChangeSchema>;
export const CandidateTestSchema = z.object({ id: z.string(), path: z.string(), framework: z.string().optional(), association: z.string(), confidence: ConfidenceSchema, evidenceIds: z.array(z.string()) });
export type CandidateTest = z.infer<typeof CandidateTestSchema>;
export const RecommendedTestSchema = CandidateTestSchema.extend({ rank: z.number().int().positive(), reason: z.enum(["DIRECT_SYMBOL_REFERENCE", "SERVICE_MAPPING", "PATH_CONVENTION", "LEXICAL"]) });
export type RecommendedTest = z.infer<typeof RecommendedTestSchema>;
export const CoverageEvidenceSchema = z.object({ id: z.string(), reportPath: z.string(), reportSha256: z.string().regex(/^[0-9a-f]{64}$/i), revisionSha: z.string().regex(/^[0-9a-f]{40}$/i).optional(), revisionStatus: z.enum(["CURRENT", "STALE", "UNKNOWN"]), changedFiles: z.array(z.string()), hitLines: z.number().int().nonnegative(), evidenceIds: z.array(z.string()), limitation: z.string() });
export type CoverageEvidence = z.infer<typeof CoverageEvidenceSchema>;
export const RiskFindingSchema = z.object({ id: z.string(), ruleId: z.string(), severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"]), confidence: ConfidenceSchema, title: z.string(), explanation: z.string(), impactedNodeIds: z.array(z.string()), changedNodeIds: z.array(z.string()), evidenceIds: z.array(z.string()), impactPathIds: z.array(z.string()), relatedContractIds: z.array(z.string()), candidateTestIds: z.array(z.string()), recommendedActions: z.array(z.string()), scoreContribution: z.number(), limitations: z.array(z.string()) });
export type RiskFinding = z.infer<typeof RiskFindingSchema>;
export const AnalysisReportSchema = z.object({
  schemaVersion: z.literal("1.0"), reportId: z.string(), generatedAt: z.string().datetime(),
  engine: z.object({ version: z.string(), parserVersions: z.record(z.string()), ruleSetVersion: z.string() }),
  repository: z.object({ host: z.enum(["github.com", "local"]), owner: z.string(), name: z.string(), url: z.string().url(), visibility: z.enum(["public", "local"]) }),
  pullRequest: z.object({ number: z.number().int().positive(), title: z.string(), url: z.string().url(), state: z.string(), draft: z.boolean(), merged: z.boolean(), baseSha: z.string(), headSha: z.string(), baseRef: z.string(), headRef: z.string() }),
  completeness: z.object({ status: z.enum(["COMPLETE", "PARTIAL", "INSUFFICIENT"]), supportedLanguages: z.array(z.string()), unsupportedFiles: z.number().int().nonnegative(), ignoredFiles: z.number().int().nonnegative(), parserErrors: z.number().int().nonnegative(), truncations: z.array(z.string()), limitations: z.array(z.string()) }),
  summary: z.object({ changedFiles: z.number().int().nonnegative(), changedSymbols: z.number().int().nonnegative(), impactedServices: z.number().int().nonnegative(), impactedNodes: z.number().int().nonnegative(), contractsChanged: z.number().int().nonnegative(), candidateTests: z.number().int().nonnegative(), findingsBySeverity: z.record(z.number().int().nonnegative()) }),
  changes: z.array(FileChangeSchema), evidence: z.array(EvidenceRefSchema), graph: z.object({ nodes: z.array(GraphNodeSchema), edges: z.array(GraphEdgeSchema), impactPaths: z.array(ImpactPathSchema) }),
  contracts: z.array(z.object({ id: z.string(), ruleId: z.string(), severity: z.string(), confidence: ConfidenceSchema, operation: z.string().optional(), schema: z.string().optional(), specPath: z.string().optional(), evidenceIds: z.array(z.string()), consumerNodeIds: z.array(z.string()), consumerConfidence: ConfidenceSchema.default("UNKNOWN"), limitations: z.array(z.string()) })),
  candidateTests: z.array(CandidateTestSchema), recommendedTests: z.array(RecommendedTestSchema).default([]), testsExecuted: z.array(z.never()).default([]), coverageEvidence: z.array(CoverageEvidenceSchema).default([]), verificationGaps: z.array(z.object({ id: z.string(), nodeId: z.string(), message: z.string(), evidenceIds: z.array(z.string()) })),
  findings: z.array(RiskFindingSchema), risk: z.object({ index: z.number().int().min(0).max(100), recommendation: z.enum(["BLOCKED_PENDING_VERIFICATION", "CAUTION", "READY_FOR_VERIFICATION", "INSUFFICIENT_EVIDENCE"]), factors: z.array(z.object({ ruleId: z.string(), points: z.number() })), caveat: z.string() }),
  diagnostics: z.object({ correlationId: z.string().min(1).optional(), configFingerprint: z.string().regex(/^[0-9a-f]{64}$/).optional(), durationsMs: z.record(z.number()), counters: z.record(z.number()), warnings: z.array(z.string()) })
});
export type AnalysisReport = z.infer<typeof AnalysisReportSchema>;

/**
 * Exported JSON Schema envelope for `AnalysisReport` 1.0. It fixes the top-level member set,
 * their JSON types and the closed-envelope rule; nested members are validated structurally by
 * `AnalysisReportSchema`, which remains the single runtime source of truth.
 */
export const AnalysisReportJsonSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://changetrace.dev/schemas/analysis-report-1.0.json",
  title: "ChangeTrace analysis report",
  description: "Versioned static-analysis report. Nested diagnostics, evidence and risk values are validated by AnalysisReportSchema.",
  type: "object",
  additionalProperties: false,
  required: [
    "schemaVersion", "reportId", "generatedAt", "engine", "repository", "pullRequest", "completeness", "summary",
    "changes", "evidence", "graph", "contracts", "candidateTests", "recommendedTests", "testsExecuted",
    "coverageEvidence", "verificationGaps", "findings", "risk", "diagnostics"
  ],
  properties: {
    schemaVersion: { const: "1.0" },
    reportId: { type: "string" },
    generatedAt: { type: "string", format: "date-time" },
    engine: { type: "object" },
    repository: { type: "object" },
    pullRequest: { type: "object" },
    completeness: { type: "object" },
    summary: { type: "object" },
    changes: { type: "array" },
    evidence: { type: "array" },
    graph: { type: "object" },
    contracts: { type: "array" },
    candidateTests: { type: "array" },
    recommendedTests: { type: "array" },
    testsExecuted: { type: "array", maxItems: 0, description: "Always empty for browser, CLI and default Action static analysis." },
    coverageEvidence: { type: "array" },
    verificationGaps: { type: "array" },
    findings: { type: "array" },
    risk: { type: "object" },
    diagnostics: { type: "object" }
  }
} as const;
