import { AnalysisReportSchema, type AnalysisReport, type Confidence, type EvidenceRef, type FileChange, type GraphEdge, type ImpactPath, type PullRequestMeta, type RepositoryRef } from "@changetrace/contracts";
import { TREE_SITTER_GRAMMAR_VERSIONS, TREE_SITTER_RUNTIME_VERSION, type ParsedDeclaration, type ParsedSourceFile } from "@changetrace/parser-adapters";
import { buildRepositoryBoundaryGraph, buildSourceGraph, declarationNodeId, readTsconfigHints, type RepositoryConfigOverride } from "./source-graph.js";
import { validateChangeTraceConfig, type ChangeTraceConfig } from "./config.js";
import { deriveCompletenessStatus } from "./completeness.js";
import { classifyMigration, type MigrationAssessment } from "./migration.js";
import { fingerprintConfig } from "./fingerprint.js";
import { parseDocument } from "yaml";
export { ChangeTraceConfigSchema, validateChangeTraceConfig, type ChangeTraceConfig, type ConfigValidation } from "./config.js";
export { canonicalJson, fingerprintConfig, sha256Hex } from "./fingerprint.js";

const rank: Record<Confidence, number> = { CONFIRMED: 0, PROBABLE: 1, POSSIBLE: 2, UNKNOWN: 3 };
export interface TraverseOptions { maxDepth?: number; maxPathsPerSeed?: number; maxTotalPaths?: number; includePossible?: boolean; }
export interface ImpactTraversalResult { paths: ImpactPath[]; truncated: boolean; }
export interface TruncationFacts {
  parseSkipped?: number | undefined;
  patchIncomplete?: boolean | undefined;
  impactTruncated?: boolean | undefined;
  graphTruncated?: boolean | undefined;
  fileListIncomplete?: boolean | undefined;
  extra?: readonly string[] | undefined;
}

/** Stable, machine-readable truncation codes with a human-readable suffix; order is deterministic. */
export function buildTruncations(facts: TruncationFacts): string[] {
  return [
    ...(facts.parseSkipped ? [`PARSE_CAP: ${facts.parseSkipped} supported source files were omitted by the parse budget; dependents in omitted files are not represented.`] : []),
    ...(facts.patchIncomplete ? ["PATCH_CAP: some local patch bodies exceeded the per-file or total patch budget; file-level change counts remain complete."] : []),
    ...(facts.impactTruncated ? ["IMPACT_DEPTH: reverse impact paths were truncated by the configured depth or path bound."] : []),
    ...(facts.graphTruncated ? [`GRAPH_CAP: the graph exceeded ${GRAPH_NODE_CAP} nodes or ${GRAPH_EDGE_CAP} edges and was truncated deterministically; impacted nodes and paths that depended on omitted entries are not represented.`] : []),
    ...(facts.fileListIncomplete ? ["FILE_LIST_CAP: the changed-file list reached the documented GitHub or configured file cap; only the listed changed files were analyzed."] : []),
    ...(facts.extra ?? [])
  ];
}
export interface GraphBoundResult {
  nodes: AnalysisReport["graph"]["nodes"];
  edges: GraphEdge[];
  paths: ImpactPath[];
  truncated: boolean;
}
export const GRAPH_NODE_CAP = 15_000;
export const GRAPH_EDGE_CAP = 60_000;

/**
 * Deterministic scale bound for the report graph. Stable input ordering decides what survives, and any
 * omission is reported so completeness and disclosure cannot silently look complete.
 */
export function boundGraph(
  nodes: AnalysisReport["graph"]["nodes"],
  edges: readonly GraphEdge[],
  paths: readonly ImpactPath[],
  nodeCap = GRAPH_NODE_CAP,
  edgeCap = GRAPH_EDGE_CAP
): GraphBoundResult {
  const nodeCapped = nodes.length > nodeCap, edgeCapped = edges.length > edgeCap;
  const boundedNodes = nodeCapped ? nodes.slice(0, nodeCap) : nodes;
  const retainedNodeIds = new Set(boundedNodes.map((node) => node.id));
  const boundedEdges = (nodeCapped || edgeCapped ? edges.filter((edge) => retainedNodeIds.has(edge.from) && retainedNodeIds.has(edge.to)) : edges).slice(0, edgeCap);
  const boundedEdgeIds = new Set(boundedEdges.map((edge) => edge.id));
  const boundedPaths = nodeCapped || edgeCapped
    ? paths.filter((path) => retainedNodeIds.has(path.seedNodeId) && retainedNodeIds.has(path.impactedNodeId) && path.edgeIds.every((edgeId) => boundedEdgeIds.has(edgeId)))
    : [...paths];
  return { nodes: boundedNodes, edges: boundedEdges, paths: boundedPaths, truncated: nodeCapped || edgeCapped || boundedEdges.length < edges.length };
}

/** Reverse impact follows incoming dependency edges: consumer -> provider. */
export function traceReverseImpact(seedIds: readonly string[], edges: readonly GraphEdge[], options: TraverseOptions = {}): ImpactPath[] {
  return traceReverseImpactDetailed(seedIds, edges, options).paths;
}

export function traceReverseImpactDetailed(seedIds: readonly string[], edges: readonly GraphEdge[], options: TraverseOptions = {}): ImpactTraversalResult {
  const maxDepth = Math.max(1, Math.floor(options.maxDepth ?? 5));
  const maxPaths = Math.max(1, Math.floor(options.maxPathsPerSeed ?? 100));
  const maxTotalPaths = Math.max(1, Math.floor(options.maxTotalPaths ?? 2_000));
  const incoming = new Map<string, GraphEdge[]>();
  for (const edge of edges) {
    if (edge.type === "CONTAINS") continue;
    if (!options.includePossible && rank[edge.confidence] > rank.PROBABLE) continue;
    const list = incoming.get(edge.to) ?? [];
    list.push(edge);
    incoming.set(edge.to, list);
  }
  for (const list of incoming.values()) list.sort((a, b) => a.from.localeCompare(b.from) || a.id.localeCompare(b.id));
  const paths: ImpactPath[] = [];
  let truncated = false, total = 0;
  for (const seedNodeId of [...new Set(seedIds)].sort()) {
    if (total >= maxTotalPaths) { truncated = true; break; }
    const queue: Array<{ nodeId: string; edgeIds: string[]; confidence: Confidence; visited: Set<string> }> = [{ nodeId: seedNodeId, edgeIds: [], confidence: "CONFIRMED", visited: new Set([seedNodeId]) }];
    let count = 0;
    while (queue.length && count < maxPaths) {
      const current = queue.shift()!;
      if (current.edgeIds.length >= maxDepth) {
        if ((incoming.get(current.nodeId) ?? []).some((edge) => !current.visited.has(edge.from))) truncated = true;
        continue;
      }
      const outgoing = incoming.get(current.nodeId) ?? [];
      for (let index = 0; index < outgoing.length; index++) {
        const edge = outgoing[index]!;
        if (current.visited.has(edge.from)) continue;
        if (count >= maxPaths || total >= maxTotalPaths) { truncated = true; break; }
        const edgeIds = [...current.edgeIds, edge.id];
        const confidence = rank[edge.confidence] > rank[current.confidence] ? edge.confidence : current.confidence;
        paths.push({ id: `impact:${seedNodeId}:${edge.from}:${edgeIds.join("/")}`, seedNodeId, impactedNodeId: edge.from, edgeIds, depth: edgeIds.length, confidence });
        count++;
        total++;
        queue.push({ nodeId: edge.from, edgeIds, confidence, visited: new Set([...current.visited, edge.from]) });
        if (count >= maxPaths || total >= maxTotalPaths) {
          if (index < outgoing.length - 1) truncated = true;
          break;
        }
      }
    }
    if (queue.some((current) => (incoming.get(current.nodeId) ?? []).some((edge) => !current.visited.has(edge.from)))) truncated = true;
  }
  return { paths: paths.sort((a, b) => a.depth - b.depth || a.seedNodeId.localeCompare(b.seedNodeId) || a.impactedNodeId.localeCompare(b.impactedNodeId) || a.id.localeCompare(b.id)), truncated };
}

export interface RiskInputs { highBreakingContracts?: number; probableBreakingContracts?: number; confirmedConsumers?: number; probableConsumers?: number; deepPaths?: number; servicesWithoutTests?: number; servicesWithCandidates?: number; configChanges?: number; destructiveMigrations?: number; uncertainMigrations?: number; unsupportedIntersecting?: number; parserErrorsOnChanges?: number; verifiedCoverageHits?: number; insufficientEvidence?: boolean; }
export interface RiskResult { index: number; recommendation: "BLOCKED_PENDING_VERIFICATION" | "CAUTION" | "READY_FOR_VERIFICATION" | "INSUFFICIENT_EVIDENCE"; factors: Array<{ ruleId: string; points: number }>; caveat: string; }
export function calculateRisk(input: RiskInputs): RiskResult {
  const factors: RiskResult["factors"] = [];
  const add = (ruleId: string, points: number) => { if (points) factors.push({ ruleId, points }); };
  add("OPENAPI_CONFIRMED_BREAKING", Math.min(40, (input.highBreakingContracts ?? 0) * 25));
  add("OPENAPI_PROBABLE_BREAKING", Math.min(25, (input.probableBreakingContracts ?? 0) * 15));
  add("CONFIRMED_IMPACT", Math.min(16, (input.confirmedConsumers ?? 0) * 4));
  add("PROBABLE_IMPACT", Math.min(8, (input.probableConsumers ?? 0) * 2));
  add("DEEP_IMPACT", (input.deepPaths ?? 0) > 0 ? 4 : 0);
  add("VERIFICATION_GAP", Math.min(20, (input.servicesWithoutTests ?? 0) * 10));
  add("CANDIDATE_WITHOUT_EXECUTION_EVIDENCE", Math.min(6, (input.servicesWithCandidates ?? 0) * 2));
  add("CONFIGURATION_CHANGE", Math.min(15, (input.configChanges ?? 0) * 5));
  add("DESTRUCTIVE_MIGRATION", Math.min(40, (input.destructiveMigrations ?? 0) * 20));
  add("UNCERTAIN_MIGRATION", Math.min(16, (input.uncertainMigrations ?? 0) * 8));
  add("UNSUPPORTED_IMPACT_AREA", Math.min(15, (input.unsupportedIntersecting ?? 0) * 8));
  add("CHANGED_FILE_PARSER_ERROR", (input.parserErrorsOnChanges ?? 0) > 0 ? 10 : 0);
  add("VERIFIED_CHANGED_LINE_COVERAGE", -Math.min(10, Math.max(0, input.verifiedCoverageHits ?? 0) * 3));
  const index = Math.max(0, Math.min(100, factors.reduce((sum, factor) => sum + factor.points, 0)));
  const recommendation = input.insufficientEvidence ? "INSUFFICIENT_EVIDENCE" : (input.highBreakingContracts ?? 0) > 0 && (input.confirmedConsumers ?? 0) > 0 && (input.servicesWithoutTests ?? 0) > 0 ? "BLOCKED_PENDING_VERIFICATION" : index >= 40 || (input.highBreakingContracts ?? 0) > 0 || (input.configChanges ?? 0) > 0 ? "CAUTION" : "READY_FOR_VERIFICATION";
  return { index, recommendation, factors: factors.sort((a, b) => b.points - a.points || a.ruleId.localeCompare(b.ruleId)), caveat: "This score is a deterministic review heuristic, not a calibrated probability of failure or release safety." };
}

export function stableSort<T>(values: readonly T[], key: (value: T) => string): T[] { return [...values].sort((a, b) => key(a).localeCompare(key(b))); }

export interface OpenApiFinding {
  id: string; ruleId: string; severity: "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN"; confidence: Confidence;
  operation: string; operationId?: string; schema: string; specPath: string; evidenceIds: string[]; consumerNodeIds: string[]; consumerConfidence: Confidence; consumerDetector?: string; limitations: string[];
}
export interface OpenApiCompareResult { findings: OpenApiFinding[]; limitations: string[]; supported: boolean; }
type JsonObject = Record<string, unknown>;
const HTTP_METHODS = new Set(["get", "put", "post", "delete", "options", "head", "patch", "trace"]);

/** Compare a deliberately bounded OpenAPI 3.0/3.1 subset using local references only. */
export function compareOpenApi(baseText: string, headText: string, path: string, baseSha: string, headSha: string): OpenApiCompareResult {
  const limitations: string[] = [];
  const base = parseOpenApi(baseText), head = parseOpenApi(headText);
  if (!base || !head) return { findings: [], limitations: ["OpenAPI document could not be parsed or did not declare OpenAPI 3.0/3.1."], supported: false };
  const findings: OpenApiFinding[] = [];
  const basePaths = asObject(base.paths), headPaths = asObject(head.paths);
  for (const route of Object.keys(basePaths).sort()) {
    const beforePath = asObject(basePaths[route]), afterPath = asObject(headPaths[route]);
    for (const method of Object.keys(beforePath).filter((key) => HTTP_METHODS.has(key.toLowerCase())).sort()) {
      const operationKey = method.toLowerCase(), operationName = `${method.toUpperCase()} ${route}`;
      const beforeOperation = asObject(beforePath[method]);
      const afterOperation = asObject(afterPath[method]);
      if (!headPaths[route] || !(method in afterPath)) {
      findings.push(makeOpenApiFinding("OPENAPI-OPERATION-REMOVED", "HIGH", "CONFIRMED", operationName, route, path, baseSha, headSha, "operation"));
        continue;
      }
      if (hasTighterSecurity(base, head, beforeOperation, afterOperation)) {
        findings.push(makeOpenApiFinding("OPENAPI-SECURITY-REQUIREMENT-TIGHTENED", "HIGH", "CONFIRMED", operationName, "security requirements", path, baseSha, headSha, `${operationKey}:security`));
      }
      const beforeRequest = requestSchema(beforeOperation);
      const afterRequest = requestSchema(afterOperation);
      compareRequiredRequest(route, operationName, beforeRequest, afterRequest, path, base, head, baseSha, headSha, findings, limitations);
      compareRequestParameters(route, operationName, beforeOperation, afterOperation, path, base, head, baseSha, headSha, findings, limitations);
      compareRequestMediaTypes(route, operationName, beforeOperation, afterOperation, path, baseSha, headSha, findings);
      const beforeResponses = asObject(beforeOperation.responses), afterResponses = asObject(afterOperation.responses);
      const responseCodes = Object.keys(beforeResponses).filter((code) => /^\d{3}$/.test(code)).sort();
      for (const code of Object.keys(afterResponses).filter((candidate) => /^\d{3}$/.test(candidate) && !(candidate in beforeResponses)).sort()) {
        findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-STATUS-ADDED", "LOW", "POSSIBLE", operationName, `response status ${code}`, path, baseSha, headSha, `response-status-added:${code}`));
      }
      for (const code of responseCodes) {
        if (!(code in afterResponses)) {
          findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-STATUS-REMOVED", "MEDIUM", "PROBABLE", operationName, `response status ${code}`, path, baseSha, headSha, `response-status:${code}`));
          continue;
        }
        if (!/^2\d\d$/.test(code)) continue;
        const beforeSchema = mediaSchema(beforeResponses[code]);
        const afterSchema = mediaSchema(afterResponses[code]);
        if (!beforeSchema) continue;
        if (!afterSchema) {
          findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-REMOVED", "HIGH", "CONFIRMED", operationName, `response ${code}`, path, baseSha, headSha, `response:${code}`));
          continue;
        }
        compareResponseSchema(beforeSchema, afterSchema, operationName, `response ${code}`, path, base, head, baseSha, headSha, findings, limitations, new Set());
      }
      if (operationKey === "trace") continue;
    }
  }
  const externalRef = hasExternalRef(base) || hasExternalRef(head);
  if (externalRef) limitations.push("External OpenAPI references are not resolved; affected schema comparisons may be incomplete.");
  const unique = new Map(findings.map((finding) => [finding.id, finding]));
  const operationIds = new Map<string, string>();
  const duplicateIds = new Set<string>();
  for (const document of [base, head]) {
    const documentIds = new Map<string, number>();
    for (const [route, rawPath] of Object.entries(asObject(document.paths))) {
      for (const [method, rawOperation] of Object.entries(asObject(rawPath))) {
        const operationId = asObject(rawOperation).operationId;
        if (!HTTP_METHODS.has(method.toLowerCase()) || typeof operationId !== "string" || !operationId.trim()) continue;
        const normalized = operationId.trim();
        operationIds.set(`${method.toUpperCase()} ${route}`, normalized);
        documentIds.set(normalized, (documentIds.get(normalized) ?? 0) + 1);
      }
    }
    for (const [operationId, count] of documentIds) if (count > 1) duplicateIds.add(operationId);
  }
  for (const operationId of duplicateIds) limitations.push(`Duplicate operationId "${operationId}" is ambiguous; generated-client consumer mapping was not applied for it.`);
  for (const finding of unique.values()) {
    const operationId = operationIds.get(finding.operation);
    if (operationId && !duplicateIds.has(operationId)) finding.operationId = operationId;
  }
  return { findings: [...unique.values()].sort((a, b) => a.severity.localeCompare(b.severity) || a.ruleId.localeCompare(b.ruleId) || a.operation.localeCompare(b.operation) || a.schema.localeCompare(b.schema)), limitations: [...new Set(limitations)].sort(), supported: true };
}

function parseOpenApi(source: string): JsonObject | undefined {
  try {
    const doc = parseDocument(source, { uniqueKeys: true });
    if (doc.errors.length) return undefined;
    const value = asObject(doc.toJS({ maxAliasCount: 100 }));
    const version = value.openapi;
    return typeof version === "string" && /^3\.[01](?:\.\d+)?$/.test(version) ? value : undefined;
  } catch { return undefined; }
}
function asObject(value: unknown): JsonObject { return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : {}; }
function requestSchema(operation: JsonObject): unknown { return mediaSchema(operation.requestBody); }
function mediaSchema(value: unknown): unknown {
  const content = asObject(asObject(value).content);
  const media = content["application/json"] ?? Object.values(content)[0];
  return asObject(media).schema;
}
function compareRequiredRequest(route: string, operation: string, before: unknown, after: unknown, path: string, baseRoot: JsonObject, headRoot: JsonObject, baseSha: string, headSha: string, findings: OpenApiFinding[], limitations: string[]): void {
  if (!before || !after) return;
  const beforeProps = schemaProperties(before, baseRoot), afterProps = schemaProperties(after, headRoot);
  if (beforeProps.problem || afterProps.problem) { limitations.push(`Unresolved request schema reference in ${operation}: ${beforeProps.problem ?? afterProps.problem}.`); return; }
  const oldSchema = asObject(beforeProps.schema), newSchema = asObject(afterProps.schema);
  const oldProperties = asObject(oldSchema.properties), newProperties = asObject(newSchema.properties);
  const oldRequired = new Set(asArray(oldSchema.required).filter(isString));
  const newRequired = new Set(asArray(newSchema.required).filter(isString));
  for (const property of [...newRequired].filter((name) => !oldRequired.has(name)).sort()) {
    findings.push(makeOpenApiFinding("OPENAPI-REQUEST-PROPERTY-REQUIRED", "HIGH", "CONFIRMED", operation, `${route}.request.${property}`, path, baseSha, headSha, `request:${property}`));
  }
  for (const property of Object.keys(oldProperties).filter((name) => name in newProperties).sort()) {
    const oldProperty = asObject(oldProperties[property]), newProperty = asObject(newProperties[property]);
    pushRequestConstraintFindings(operation, `${route}.request.${property}`, oldProperty, newProperty, path, baseSha, headSha, findings, `request:${property}`);
    if (oldRequired.has(property) && !newRequired.has(property)) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-REQUIRED-REMOVED", "LOW", "CONFIRMED", operation, `${route}.request.${property} is no longer required`, path, baseSha, headSha, `request:${property}:required-removed`));
  }
  for (const property of Object.keys(newProperties).filter((name) => !(name in oldProperties)).sort()) {
    if (!newRequired.has(property)) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-PROPERTY-ADDED", "LOW", "PROBABLE", operation, `${route}.request.${property} added`, path, baseSha, headSha, `request:${property}:added`));
  }
}
function compareRequestParameters(route: string, operation: string, beforeOperation: JsonObject, afterOperation: JsonObject, path: string, baseRoot: JsonObject, headRoot: JsonObject, baseSha: string, headSha: string, findings: OpenApiFinding[], limitations: string[]): void {
  const beforeParameters = parameterMap(beforeOperation, baseRoot, operation, limitations);
  const afterParameters = parameterMap(afterOperation, headRoot, operation, limitations);
  for (const key of [...new Set([...beforeParameters.keys(), ...afterParameters.keys()])].sort()) {
    const before = beforeParameters.get(key), after = afterParameters.get(key);
    if (!after) {
      findings.push(makeOpenApiFinding("OPENAPI-PARAMETER-REMOVED", "LOW", "POSSIBLE", operation, `${route}.parameter.${key}`, path, baseSha, headSha, `parameter-removed:${key}`));
      continue;
    }
    if (!before) {
      if (before === undefined && after.required === true) findings.push(makeOpenApiFinding("OPENAPI-PARAMETER-REQUIRED-ADDED", "HIGH", "CONFIRMED", operation, `${route}.parameter.${key} is required`, path, baseSha, headSha, `parameter-required-added:${key}`));
      continue;
    }
    if (before.required !== true && after.required === true) findings.push(makeOpenApiFinding("OPENAPI-PARAMETER-MADE-REQUIRED", "HIGH", "CONFIRMED", operation, `${route}.parameter.${key} is now required`, path, baseSha, headSha, `parameter-required:${key}`));
    if (before.style !== after.style || before.explode !== after.explode) findings.push(makeOpenApiFinding("OPENAPI-PARAMETER-SERIALIZATION-CHANGED", "MEDIUM", "CONFIRMED", operation, `${route}.parameter.${key} style/explode changed`, path, baseSha, headSha, `parameter-serialization:${key}`));
    pushRequestConstraintFindings(operation, `${route}.parameter.${key}`, before.schema, after.schema, path, baseSha, headSha, findings, `parameter:${key}`, "parameter");
  }
}
function parameterMap(operation: JsonObject, root: JsonObject, operationName: string, limitations: string[]): Map<string, JsonObject> {
  const map = new Map<string, JsonObject>();
  for (const raw of asArray(operation.parameters)) {
    const resolved = resolveLocalReference(raw, root);
    if (resolved.problem) { limitations.push(`Unresolved request parameter reference in ${operationName}: ${resolved.problem}.`); continue; }
    const parameter = asObject(resolved.schema);
    const name = typeof parameter.name === "string" ? parameter.name : undefined, location = typeof parameter.in === "string" ? parameter.in : undefined;
    if (!name || !location) continue;
    map.set(`${location}:${name}`, parameter);
  }
  return map;
}
function compareRequestMediaTypes(route: string, operation: string, beforeOperation: JsonObject, afterOperation: JsonObject, path: string, baseSha: string, headSha: string, findings: OpenApiFinding[]): void {
  const beforeContent = asObject(asObject(beforeOperation.requestBody).content), afterContent = asObject(asObject(afterOperation.requestBody).content);
  const beforeTypes = Object.keys(beforeContent).sort(), afterTypes = Object.keys(afterContent);
  if (!beforeTypes.length || !afterTypes.length) return;
  const removed = beforeTypes.filter((type) => !afterTypes.includes(type));
  if (removed.length) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-MEDIA-TYPE-NARROWED", "HIGH", "CONFIRMED", operation, `${route}.request media type ${removed.join(", ")} removed`, path, baseSha, headSha, `request-media:${removed.join(",")}`));
  if (asObject(beforeOperation.requestBody).required !== true && asObject(afterOperation.requestBody).required === true) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-BODY-MADE-REQUIRED", "HIGH", "CONFIRMED", operation, `${route}.request body is now required`, path, baseSha, headSha, "request-body-required"));
}
function pushRequestConstraintFindings(operation: string, label: string, before: unknown, after: unknown, path: string, baseSha: string, headSha: string, findings: OpenApiFinding[], str_key: string, scope: "property" | "parameter" = "property"): void {
  const oldSchema = asObject(before), newSchema = asObject(after);
  const rule = (propertyRule: string, parameterRule: string): string => scope === "parameter" ? parameterRule : propertyRule;
  const oldType = schemaType(oldSchema), newType = schemaType(newSchema);
  if (oldType && newType && oldType !== newType) findings.push(makeOpenApiFinding(rule("OPENAPI-REQUEST-PROPERTY-TYPE-NARROWED", "OPENAPI-PARAMETER-TYPE-CHANGED"), "HIGH", "CONFIRMED", operation, `${label} (${oldType} → ${newType})`, path, baseSha, headSha, `${str_key}:type`));
  const oldFormat = typeof oldSchema.format === "string" ? oldSchema.format : undefined, newFormat = typeof newSchema.format === "string" ? newSchema.format : undefined;
  if (newFormat && oldFormat !== newFormat) findings.push(makeOpenApiFinding(rule("OPENAPI-REQUEST-FORMAT-NARROWED", "OPENAPI-PARAMETER-FORMAT-CHANGED"), "HIGH", "CONFIRMED", operation, `${label} format ${newFormat}`, path, baseSha, headSha, `${str_key}:format`));
  if (constraintNarrowed(oldSchema, newSchema)) findings.push(makeOpenApiFinding(rule("OPENAPI-REQUEST-RANGE-NARROWED", "OPENAPI-PARAMETER-CONSTRAINT-NARROWED"), "HIGH", "CONFIRMED", operation, `${label} numeric/length constraint narrowed`, path, baseSha, headSha, `${str_key}:range`));
  const oldPattern = typeof oldSchema.pattern === "string" ? oldSchema.pattern : undefined, newPattern = typeof newSchema.pattern === "string" ? newSchema.pattern : undefined;
  if (newPattern && oldPattern !== newPattern) findings.push(makeOpenApiFinding(rule("OPENAPI-REQUEST-PATTERN-NARROWED", "OPENAPI-PARAMETER-PATTERN-NARROWED"), "HIGH", "CONFIRMED", operation, `${label} pattern constrains accepted values`, path, baseSha, headSha, `${str_key}:pattern`));
  const oldEnum = asArray(oldSchema.enum), newEnum = asArray(newSchema.enum);
  if (oldEnum.length && newEnum.length && oldEnum.some((item) => !newEnum.some((candidate) => JSON.stringify(candidate) === JSON.stringify(item)))) findings.push(makeOpenApiFinding(rule("OPENAPI-REQUEST-ENUM-VALUE-REMOVED", "OPENAPI-PARAMETER-ENUM-VALUE-REMOVED"), "HIGH", "CONFIRMED", operation, `${label} enum`, path, baseSha, headSha, `${str_key}:enum`));
  if (isNullable(oldSchema) && !isNullable(newSchema)) findings.push(makeOpenApiFinding(rule("OPENAPI-REQUEST-NULLABILITY-NARROWED", "OPENAPI-PARAMETER-NULLABILITY-NARROWED"), "HIGH", "CONFIRMED", operation, `${label} no longer accepts null`, path, baseSha, headSha, `${str_key}:nullable`));
}
function constraintNarrowed(before: JsonObject, after: JsonObject): boolean {
  const higher = (key: string): boolean => { const oldValue = numberValue(before[key]), newValue = numberValue(after[key]); return oldValue !== undefined && newValue !== undefined && newValue > oldValue; };
  const lower = (key: string): boolean => { const oldValue = numberValue(before[key]), newValue = numberValue(after[key]); return oldValue !== undefined && newValue !== undefined && newValue < oldValue; };
  return higher("minimum") || lower("maximum") || higher("minLength") || lower("maxLength") || higher("minItems") || lower("maxItems") || higher("minProperties") || lower("maxProperties");
}
function numberValue(value: unknown): number | undefined { return typeof value === "number" && Number.isFinite(value) ? value : undefined; }
function compareResponseSchema(before: unknown, after: unknown, operation: string, prefix: string, path: string, baseRoot: JsonObject, headRoot: JsonObject, baseSha: string, headSha: string, findings: OpenApiFinding[], limitations: string[], visited: Set<string>): void {
  const beforeResult = schemaProperties(before, baseRoot), afterResult = schemaProperties(after, headRoot);
  if (beforeResult.problem || afterResult.problem) { limitations.push(`Unresolved response schema reference in ${operation} (${prefix}): ${beforeResult.problem ?? afterResult.problem}.`); return; }
  const beforeSchema = asObject(beforeResult.schema), afterSchema = asObject(afterResult.schema);
  const beforeProperties = asObject(beforeSchema.properties), afterProperties = asObject(afterSchema.properties);
  const requiredBefore = new Set(asArray(beforeSchema.required).filter(isString));
  const requiredAfter = new Set(asArray(afterSchema.required).filter(isString));
  for (const name of Object.keys(beforeProperties).sort()) {
    if (!(name in afterProperties)) {
      findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-PROPERTY-REMOVED", "HIGH", "CONFIRMED", operation, `${prefix}.${name}`, path, baseSha, headSha, `${prefix}:${name}`));
      continue;
    }
    if (!requiredBefore.has(name) && requiredAfter.has(name)) {
      findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-PROPERTY-MADE-REQUIRED", "MEDIUM", "PROBABLE", operation, `${prefix}.${name} is now required`, path, baseSha, headSha, `${prefix}:${name}:required`));
    }
    const oldResult = resolveLocalReference(beforeProperties[name], baseRoot), newResult = resolveLocalReference(afterProperties[name], headRoot);
    if (oldResult.problem || newResult.problem) { limitations.push(`Unresolved response property reference in ${operation} (${prefix}.${name}): ${oldResult.problem ?? newResult.problem}.`); continue; }
    const oldProperty = oldResult.schema, newProperty = newResult.schema;
    const oldType = schemaType(oldProperty), newType = schemaType(newProperty);
    if (oldType && newType && oldType !== newType) findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-PROPERTY-TYPE-CHANGED", "HIGH", "CONFIRMED", operation, `${prefix}.${name} (${oldType} → ${newType})`, path, baseSha, headSha, `${prefix}:${name}:type`));
    if (typeof asObject(oldProperty).format === "string" && typeof asObject(newProperty).format === "string" && asObject(oldProperty).format !== asObject(newProperty).format) findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-PROPERTY-FORMAT-CHANGED", "HIGH", "CONFIRMED", operation, `${prefix}.${name} format changed`, path, baseSha, headSha, `${prefix}:${name}:format`));
    if (isNullable(oldProperty) && !isNullable(newProperty)) findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-NULLABILITY-NARROWED", "HIGH", "CONFIRMED", operation, `${prefix}.${name} no longer allows null`, path, baseSha, headSha, `${prefix}:${name}:nullable`));
    if (!isNullable(oldProperty) && isNullable(newProperty)) findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-NULLABILITY-WIDENED", "MEDIUM", "CONFIRMED", operation, `${prefix}.${name} may now return null`, path, baseSha, headSha, `${prefix}:${name}:nullable`));
    const oldEnum = asArray(asObject(oldProperty).enum), newEnum = asArray(asObject(newProperty).enum);
    if (oldEnum.length && newEnum.length && oldEnum.some((item) => !newEnum.some((candidate) => JSON.stringify(candidate) === JSON.stringify(item)))) findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-ENUM-VALUE-REMOVED", "HIGH", "CONFIRMED", operation, `${prefix}.${name} enum`, path, baseSha, headSha, `${prefix}:${name}:enum`));
    if (newEnum.some((item) => !oldEnum.some((candidate) => JSON.stringify(candidate) === JSON.stringify(item)))) {
      findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-ENUM-VALUE-ADDED", "MEDIUM", "POSSIBLE", operation, `${prefix}.${name} enum adds values`, path, baseSha, headSha, `${prefix}:${name}:enum-added`));
    }
  }
  for (const name of Object.keys(afterProperties).filter((property) => !(property in beforeProperties)).sort()) {
    if (requiredAfter.has(name)) {
      findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-PROPERTY-MADE-REQUIRED", "MEDIUM", "PROBABLE", operation, `${prefix}.${name} is now required`, path, baseSha, headSha, `${prefix}:${name}:required`));
    } else {
      findings.push(makeOpenApiFinding("OPENAPI-RESPONSE-PROPERTY-ADDED", "LOW", "PROBABLE", operation, `${prefix}.${name}`, path, baseSha, headSha, `${prefix}:${name}:added`));
    }
  }
  const beforeItems = asObject(beforeSchema.items), afterItems = asObject(afterSchema.items);
  if (Object.keys(beforeItems).length && Object.keys(afterItems).length) {
    const pair = `${JSON.stringify(beforeItems)}:${JSON.stringify(afterItems)}`;
    if (!visited.has(pair)) { visited.add(pair); compareResponseSchema(beforeItems, afterItems, operation, `${prefix}[]`, path, baseRoot, headRoot, baseSha, headSha, findings, limitations, visited); }
  }
}
function hasTighterSecurity(base: JsonObject, head: JsonObject, beforeOperation: JsonObject, afterOperation: JsonObject): boolean {
  const before = effectiveSecurity(base, beforeOperation), after = effectiveSecurity(head, afterOperation);
  if (after.length === 0 || JSON.stringify(normalizeSecurity(before)) === JSON.stringify(normalizeSecurity(after))) return false;
  if (normalizeSecurity(after).some((requirement) => Object.keys(requirement).length === 0)) return false;
  if (before.length === 0) return true;
  const oldAlternatives = normalizeSecurity(before), newAlternatives = normalizeSecurity(after);
  return newAlternatives.every((next) => oldAlternatives.some((previous) => securityRequirementSubset(previous, next)));
}
function effectiveSecurity(root: JsonObject, operation: JsonObject): unknown[] {
  return Array.isArray(operation.security) ? operation.security : asArray(root.security);
}
function normalizeSecurity(value: unknown[]): Array<Record<string, string[]>> {
  return value.map((entry) => Object.fromEntries(Object.entries(asObject(entry)).sort(([a], [b]) => a.localeCompare(b)).map(([scheme, scopes]) => [scheme, asArray(scopes).filter(isString).sort()])))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
function securityRequirementSubset(previous: Record<string, string[]>, next: Record<string, string[]>): boolean {
  return Object.entries(previous).every(([scheme, scopes]) => scheme in next && scopes.every((scope) => next[scheme]!.includes(scope)));
}
function schemaProperties(value: unknown, root: JsonObject): { schema: unknown; problem?: string } { return resolveLocalReference(value, root); }
function resolveLocalReference(value: unknown, root: JsonObject): { schema: unknown; problem?: string } {
  let schema: unknown = value;
  const seen = new Set<string>();
  for (let depth = 0; depth < 32; depth++) {
    const ref = asObject(schema).$ref;
    if (typeof ref !== "string") return { schema };
    if (!ref.startsWith("#")) return { schema: undefined, problem: "external references are blocked" };
    if (seen.has(ref)) return { schema: undefined, problem: "cyclic local reference" };
    seen.add(ref);
    const target = resolvePointer(root, ref);
    if (!target.found) return { schema: undefined, problem: "invalid or missing JSON Pointer" };
    schema = target.value;
  }
  return { schema: undefined, problem: "local reference depth limit exceeded" };
}
function resolvePointer(root: JsonObject, ref: string): { found: boolean; value?: unknown } {
  if (ref === "#") return { found: true, value: root };
  if (!ref.startsWith("#/")) return { found: false };
  let current: unknown = root;
  const segments = ref.slice(2).split("/");
  if (segments.some((segment) => /~(?![01])/.test(segment))) return { found: false };
  for (const part of segments.map((segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~"))) {
    if (!current || typeof current !== "object" || !(part in current)) return { found: false };
    current = (current as JsonObject)[part];
  }
  return { found: true, value: current };
}
function schemaType(value: unknown): string | undefined { const type = asObject(value).type; if (typeof type === "string") return type; if (Array.isArray(type)) { const nonNullTypes = type.filter((item): item is string => typeof item === "string" && item !== "null"); return nonNullTypes.length === 1 ? nonNullTypes[0] : undefined; } return undefined; }
function isNullable(value: unknown): boolean { const schema = asObject(value); return schema.nullable === true || (Array.isArray(schema.type) && schema.type.includes("null")); }
function asArray(value: unknown): unknown[] { return Array.isArray(value) ? value : []; }
function isString(value: unknown): value is string { return typeof value === "string"; }
function hasExternalRef(value: unknown): boolean { if (Array.isArray(value)) return value.some(hasExternalRef); if (!value || typeof value !== "object") return false; const object = value as JsonObject; if (typeof object.$ref === "string" && !object.$ref.startsWith("#/")) return true; return Object.values(object).some(hasExternalRef); }
function makeOpenApiFinding(ruleId: string, severity: OpenApiFinding["severity"], confidence: Confidence, operation: string, schema: string, path: string, baseSha: string, headSha: string, key: string): OpenApiFinding {
  const safeKey = key.replace(/[^A-Za-z0-9_.:-]/g, "_");
  const safePath = path.replace(/[^A-Za-z0-9_.:-]/g, "_");
  return { id: `openapi:${ruleId}:${safePath}:${safeKey}`, ruleId, severity, confidence, operation, schema, specPath: path, evidenceIds: [`evidence:${baseSha}:${path}:${safeKey}:base`, `evidence:${headSha}:${path}:${safeKey}:head`], consumerNodeIds: [], consumerConfidence: "UNKNOWN", limitations: [] };
}

export interface SnapshotFileInput { path: string; bytes: Uint8Array; sha256: string; }
export interface SnapshotInput { sha: string; files: readonly SnapshotFileInput[]; skipped: readonly { path: string; reason: string }[]; stats: { compressedBytes: number; entries: number; expandedBytes: number; selectedBytes: number; selectedFiles: number }; }
export interface ChangedFileInput { filename: string; status: string; additions: number; deletions: number; changes: number; patch?: string; previous_filename?: string; }
export interface SnapshotAnalysisInput { repository: RepositoryRef; pullRequest: PullRequestMeta; changedFiles: readonly ChangedFileInput[]; base: SnapshotInput; head: SnapshotInput; parsedBase?: readonly ParsedSourceFile[]; parsedHead?: readonly ParsedSourceFile[]; generatedAt?: string; engineVersion?: string; maxImpactDepth?: number; sourceKind?: "github" | "local"; fileListIncomplete?: boolean; parseSkipped?: number; parseCandidates?: number; patchIncomplete?: boolean; inputTruncations?: readonly string[]; correlationId?: string; configOverride?: RepositoryConfigOverride; durationsMs?: Readonly<Record<string, number>>; }

/** Produces a report only from immutable snapshots and explicitly records parser and graph coverage. */
export function analyzeSnapshots(input: SnapshotAnalysisInput): AnalysisReport {
  const startedAt = performance.now();
  const parsedBase = input.parsedBase ?? [], parsedHead = input.parsedHead ?? [];
  const parsedBaseByPath = new Map(parsedBase.map((file) => [file.path, file]));
  const parsedHeadByPath = new Map(parsedHead.map((file) => [file.path, file]));
  const parsedAnyByPath = new Map([...parsedBaseByPath, ...parsedHeadByPath]);
  const baseFiles = new Map(input.base.files.map((file) => [file.path, file]));
  const headFiles = new Map(input.head.files.map((file) => [file.path, file]));
  const configWarnings: string[] = [];
  const configFile = headFiles.get(".changetrace.yml") ?? headFiles.get(".changetrace.yaml") ?? baseFiles.get(".changetrace.yml") ?? baseFiles.get(".changetrace.yaml");
  const configLabel = input.configOverride?.source ?? ".changetrace.yml";
  const overrideConfig = input.configOverride && input.configOverride.text.length <= 64 * 1024 ? input.configOverride.text : undefined;
  if (input.configOverride && overrideConfig === undefined) configWarnings.push(`${configLabel}: configuration override exceeded the 64 KiB bound and was ignored.`);
  const configText = overrideConfig ?? (configFile ? new TextDecoder("utf-8", { fatal: false }).decode(configFile.bytes) : undefined);
  let repositoryConfig: ChangeTraceConfig | undefined;
  if (configText !== undefined) {
    if (overrideConfig !== undefined) configWarnings.push(`Configuration was supplied by ${configLabel}; the analyzed snapshot's .changetrace.yml was not authoritative.`);
    const validated = validateChangeTraceConfig(configText);
    repositoryConfig = validated.config;
    configWarnings.push(...validated.errors.map((error) => `${configLabel}: ${error}`), ...validated.warnings.map((warning) => `${configLabel}: ${warning}`));
    if (repositoryConfig) configWarnings.push(...unappliedConfigWarnings(repositoryConfig, configLabel));
  }
  const declaredCurrentCoverage = new Set(repositoryConfig?.coverage?.currentReports ?? []);
  for (const path of declaredCurrentCoverage) if (!headFiles.has(path)) configWarnings.push(`${configLabel} coverage.currentReports: "${path}" was not found in the head snapshot; no coverage evidence was credited.`);
  const specDiscovery = discoverOpenApiSpecPaths(baseFiles, headFiles, configuredOpenApiSpecPaths(repositoryConfig));
  configWarnings.push(...specDiscovery.warnings);
  const metadataByPath = new Map(input.changedFiles.map((file) => [file.filename, file]));
  const baseSkipped = new Map(input.base.skipped.map((item) => [item.path, item.reason]));
  const headSkipped = new Map(input.head.skipped.map((item) => [item.path, item.reason]));
  const migrationAssessments = new Map<string, MigrationAssessment>();
  const asyncApiPaths: string[] = [];
  const renamedOldPaths = new Set(input.changedFiles.filter((file) => file.status.toLowerCase() === "renamed" && file.previous_filename).map((file) => file.previous_filename!));
  const changedFilesAuthoritative = input.sourceKind === "github" || input.sourceKind === "local";
  const snapshotOnlyDiffs = [...new Set([...baseFiles.keys(), ...headFiles.keys()])]
    .filter((path) => !metadataByPath.has(path) && !renamedOldPaths.has(path) && baseFiles.get(path)?.sha256 !== headFiles.get(path)?.sha256)
    .sort();
  const paths = new Set<string>(metadataByPath.keys());
  if (!changedFilesAuthoritative) for (const path of [...baseFiles.keys(), ...headFiles.keys()]) paths.add(path);
  for (const path of renamedOldPaths) paths.add(path);
  const changes: FileChange[] = [];
  const changedPaths = new Set<string>();
  for (const path of [...paths].sort()) {
    if (renamedOldPaths.has(path) && !metadataByPath.has(path)) continue;
    const metadata = metadataByPath.get(path);
    const status = metadata?.status.toLowerCase();
    const renameSource = status === "renamed" ? metadata?.previous_filename : undefined;
    const before = baseFiles.get(renameSource ?? path), after = headFiles.get(path);
    if (!metadata && before?.sha256 === after?.sha256) continue;
    const exactRename = status === "renamed" && before !== undefined && after !== undefined && before.sha256 === after.sha256;
    const kind: FileChange["status"] = status === "renamed" ? (exactRename ? "RENAMED" : renameSource ? "MOVED" : "RENAMED")
      : status === "added" ? "ADDED"
      : status === "removed" ? (headSkipped.has(path) ? "MODIFIED" : "DELETED")
      : status === "modified" ? "MODIFIED"
      : !before && after ? "ADDED" : !after && before ? "DELETED" : "MODIFIED";
    const confidence: FileChange["confidence"] = status === "renamed" ? (exactRename ? "CONFIRMED" : "POSSIBLE") : undefined;
    const category = classifyChangePath(path);
    const parsed = parsedHeadByPath.get(path) ?? parsedBaseByPath.get(path);
    const unavailable = !after ? headSkipped.get(path) : !before ? baseSkipped.get(path) : undefined;
    if (ASYNCAPI_PATH.test(path)) asyncApiPaths.push(path);
    const limitations = [
      ...(category === "SOURCE" && (!parsed || parsed.diagnostics.length > 0) ? ["Syntax parsing was unavailable or incomplete for this changed source file."] : []),
      ...(ASYNCAPI_PATH.test(path) ? ["AsyncAPI event contracts are not analyzed in this engine version. Producer/consumer compatibility is unknown; review the event document manually and see the Capabilities screen."] : []),
      ...(unavailable ? [`This file was present but not analyzed in one revision (${unavailable}); symbol mapping is withheld instead of assuming removal.`] : []),
      ...(category === "CONTRACT" ? [] : category === "MIGRATION" ? ["Database migration semantics are deferred; manual compatibility review is required."] : [])
    ];
    if (category === "MIGRATION") {
      const file = after ?? before;
      const assessment = file ? classifyMigration(decodeBounded(file, 128 * 1024)) : { classification: "NONE" as const, labels: [] };
      migrationAssessments.set(path, assessment);
      if (assessment.labels.length) limitations.push(`Migration classification: ${assessment.classification} (${assessment.labels.join(", ")}). No SQL dialect semantics or data-loss proof is claimed.`);
    }
    changes.push({ id: `change:${path}`, status: kind, ...(kind === "DELETED" ? { oldPath: path } : { newPath: path }), ...((kind === "RENAMED" || kind === "MOVED") && renameSource ? { oldPath: renameSource, newPath: path } : {}), ...(confidence ? { confidence } : {}), additions: metadata?.additions ?? 0, deletions: metadata?.deletions ?? 0, patchAvailable: typeof metadata?.patch === "string", isGenerated: false, category, symbolChanges: [], limitations });
    changedPaths.add(path);
  }
  for (const change of changes) {
    const path = change.newPath ?? change.oldPath;
    if (!path || classifyChangePath(path) !== "SOURCE") continue;
    const beforeParsed = parsedBaseByPath.get(change.oldPath ?? path);
    const afterParsed = parsedHeadByPath.get(change.newPath ?? path);
    const beforeRequired = change.status !== "ADDED", afterRequired = change.status !== "DELETED";
    if ((beforeRequired && (!beforeParsed || beforeParsed.diagnostics.length > 0)) || (afterRequired && (!afterParsed || afterParsed.diagnostics.length > 0))) {
      change.limitations = [...change.limitations, "Symbol mapping was withheld because a required base/head parse was missing or incomplete."];
      change.symbolChanges = [{ id: `symbol:${path}:mapping-unresolved`, kind: "SYMBOL_MAPPING_UNRESOLVED", name: path, confidence: "UNKNOWN" }];
      continue;
    }
    const previous = beforeRequired ? beforeParsed?.declarations ?? [] : [];
    const current = afterRequired ? afterParsed?.declarations ?? [] : [];
    change.symbolChanges = compareParsedDeclarations(previous, current);
  }
  const evidence: EvidenceRef[] = [];
  const contracts: AnalysisReport["contracts"] = [];
  const contractFindings: OpenApiFinding[] = [];
  for (const path of specDiscovery.paths) {
    const before = baseFiles.get(path), after = headFiles.get(path);
    if (!before || !after) continue;
    const beforeText = new TextDecoder("utf-8", { fatal: false }).decode(before.bytes), afterText = new TextDecoder("utf-8", { fatal: false }).decode(after.bytes);
    if (!/openapi\s*[:"']\s*3\.[01]/i.test(beforeText) || !/openapi\s*[:"']\s*3\.[01]/i.test(afterText)) continue;
    const compared = compareOpenApi(beforeText, afterText, path, input.base.sha, input.head.sha);
    configWarnings.push(...compared.limitations.map((limitation) => `${path}: ${limitation}`));
    for (const originalFinding of compared.findings) {
      const { finding, evidence: consumerEvidence } = mapContractConsumers(originalFinding, parsedHead, path, input.head.sha, repositoryConfig, headFiles, configWarnings);
      contractFindings.push(finding);
      contracts.push({ id: finding.id, ruleId: finding.ruleId, severity: finding.severity, confidence: finding.confidence, operation: finding.operation, schema: finding.schema, specPath: finding.specPath, evidenceIds: finding.evidenceIds, consumerNodeIds: finding.consumerNodeIds, consumerConfidence: finding.consumerConfidence, limitations: finding.limitations });
      evidence.push(...consumerEvidence);
      evidence.push({ evidenceId: finding.evidenceIds[0]!, snapshotSha: input.base.sha, path, evidenceKind: "OPENAPI" }, { evidenceId: finding.evidenceIds[1]!, snapshotSha: input.head.sha, path, evidenceKind: "OPENAPI" });
    }
  }
  const changedSourcePaths = [...changedPaths].filter((path) => classifyChangePath(path) === "SOURCE");
  const skippedChangedSources = changedSourcePaths.filter((path) => headSkipped.has(path) || baseSkipped.has(path));
  const hintsBySnapshot = new Map([
    [input.base.sha, readTsconfigHints(input.base.files)],
    [input.head.sha, readTsconfigHints(input.head.files)]
  ]);
  const sourceGraph = buildSourceGraph(parsedBase, parsedHead, changedPaths, hintsBySnapshot);
  const boundaryGraph = buildRepositoryBoundaryGraph(input.base, input.head, changedPaths, input.configOverride);
  evidence.push(...sourceGraph.evidence);
  evidence.push(...boundaryGraph.evidence);
  const contractConsumerPaths = [...new Set(contractFindings.flatMap((finding) => finding.consumerNodeIds.map(sourcePathFromNodeId).filter((path): path is string => Boolean(path))))].sort();
  const verificationScopePaths = [...new Set([...changedSourcePaths, ...contractConsumerPaths])].sort();
  const changedTestPaths = changes.filter((change) => change.category === "TEST").map((change) => change.newPath ?? change.oldPath).filter((path): path is string => Boolean(path));
  const testDiscovery = discoverTests(verificationScopePaths, changedTestPaths, input.head.files, parsedHead, sourceGraph.edges, input.head.sha, evidence);
  const candidateTests = testDiscovery.candidates;
  const coverageEvidence = collectCoverageEvidence(input.head.files, input.head.sha, input.changedFiles, evidence, declaredCurrentCoverage);
  const graphNodeById = new Map([...sourceGraph.nodes, ...boundaryGraph.nodes].map((node) => [node.id, node]));
  const testEdges: GraphEdge[] = [];
  for (const candidate of candidateTests) {
    const testNodeId = `TEST:${candidate.path}`;
    graphNodeById.set(testNodeId, { id: testNodeId, type: "TEST", label: candidate.path.split("/").at(-1) ?? candidate.path, path: candidate.path, confidence: candidate.confidence });
    for (const sourcePath of testDiscovery.targetsByTestPath.get(candidate.path) ?? []) {
      const candidateEvidence = evidence.filter((item) => candidate.evidenceIds.includes(item.evidenceId));
      testEdges.push({ id: `tests:${testNodeId}->FILE:${sourcePath}`, from: testNodeId, to: `FILE:${sourcePath}`, type: "TESTS", confidence: candidate.confidence, detector: candidate.confidence === "CONFIRMED" ? "tree-sitter-test-import" : "test-path-and-name-convention", ruleVersion: "1.0", evidence: candidateEvidence });
    }
  }
  for (const change of changes) {
    const path = change.newPath ?? change.oldPath;
    if (!path) continue;
    const nodeId = `FILE:${path}`;
    graphNodeById.set(nodeId, { id: nodeId, type: "FILE", label: path.split("/").at(-1) ?? path, path, changed: true });
  }
  const contractEdges: GraphEdge[] = [];
  for (const finding of contractFindings) {
    const operationNodeId = openApiOperationNodeId(finding);
    const contractEvidence = evidence.find((item) => finding.evidenceIds.includes(item.evidenceId) && item.evidenceKind === "OPENAPI");
    graphNodeById.set(operationNodeId, { id: operationNodeId, type: "API_OPERATION", label: finding.operation, ...(contractEvidence ? { path: contractEvidence.path } : {}), changed: true, confidence: finding.confidence });
    const consumerEvidence = evidence.filter((item) => finding.evidenceIds.includes(item.evidenceId) && item.evidenceKind !== "OPENAPI");
    for (const consumerNodeId of finding.consumerNodeIds) {
      if (!graphNodeById.has(consumerNodeId)) continue;
      const edgeDetector = finding.consumerDetector === "explicit-config-consumer-mapping" ? "config-declared-consumer"
        : finding.consumerConfidence === "CONFIRMED" ? "openapi-operationId-client-reference"
        : finding.consumerDetector === "endpoint-constant-literal" ? "contract-endpoint-literal"
        : finding.consumerDetector === "dependency-declaration-token" ? "contract-dependency-declaration"
        : "contract-path-name-heuristic";
      contractEdges.push({ id: `contract-consumer:${consumerNodeId}->${operationNodeId}`, from: consumerNodeId, to: operationNodeId, type: "CONSUMES", confidence: finding.consumerConfidence, detector: edgeDetector, ruleVersion: "1.0", evidence: consumerEvidence, ...(finding.consumerConfidence === "POSSIBLE" ? { limitations: ["Name/path similarity only; API usage was not confirmed."] } : {}) });
    }
  }
  const allGraphNodes = [...graphNodeById.values()].sort((a, b) => a.id.localeCompare(b.id));
  // Head relationships drive present-day impact; removed or renamed symbols are additionally seeded against the
  // baseline graph so their dependents stay visible with base-revision evidence instead of disappearing with the head.
  const headImpactGraph = buildSourceGraph([], parsedHead, changedPaths, hintsBySnapshot);
  const headSeeds = changes.map((change) => `FILE:${change.newPath ?? change.oldPath}`);
  const baselineSeeds = new Set<string>();
  for (const change of changes) {
    const oldPath = change.oldPath;
    if (change.newPath) {
      // Added and re-signatured symbols live in head, where their callers are resolved.
      const headNames = new Set(change.symbolChanges.filter((item) => item.kind === "SYMBOL_ADDED" || item.kind === "SIGNATURE_CHANGED").map((item) => item.name));
      for (const declaration of parsedHeadByPath.get(change.newPath)?.declarations ?? []) if (headNames.has(declaration.qualifiedName)) headSeeds.push(declarationNodeId(change.newPath, declaration));
    }
    if (!oldPath) {
      if (change.status === "MODIFIED") {
        // Removed symbols still exist only in base, so their callers must be traced against the baseline graph.
        const removedNames = new Set(change.symbolChanges.filter((item) => item.kind === "SYMBOL_REMOVED").map((item) => item.name));
        for (const declaration of parsedBaseByPath.get(change.newPath ?? "")?.declarations ?? []) if (removedNames.has(declaration.qualifiedName)) baselineSeeds.add(declarationNodeId(change.newPath!, declaration));
      }
      continue;
    }
    baselineSeeds.add(`FILE:${oldPath}`);
    for (const declaration of parsedBaseByPath.get(oldPath)?.declarations ?? []) baselineSeeds.add(declarationNodeId(oldPath, declaration));
  }
  const impactSeeds = [...headSeeds, ...contractFindings.map(openApiOperationNodeId)];
  const effectiveMaxDepth = input.maxImpactDepth ?? repositoryConfig?.analysis?.maxImpactDepth ?? 5;
  const includePossible = repositoryConfig?.analysis?.includePossibleEdges ?? true;
  const headTraversal = traceReverseImpactDetailed(impactSeeds, [...headImpactGraph.edges, ...contractEdges], { maxDepth: effectiveMaxDepth, includePossible });
  const baseImpactGraph = baselineSeeds.size ? buildSourceGraph(parsedBase, [], changedPaths, hintsBySnapshot) : undefined;
  const baselineTraversal = baseImpactGraph ? traceReverseImpactDetailed([...baselineSeeds].sort(), baseImpactGraph.edges, { maxDepth: effectiveMaxDepth, includePossible }) : { paths: [], truncated: false };
  const allImpactPaths = [...new Map([...headTraversal.paths, ...baselineTraversal.paths].map((path) => [path.id, path])).values()].sort((a, b) => a.depth - b.depth || a.seedNodeId.localeCompare(b.seedNodeId) || a.impactedNodeId.localeCompare(b.impactedNodeId) || a.id.localeCompare(b.id));
  const impactTraversal = { truncated: headTraversal.truncated || baselineTraversal.truncated };
  const allGraphEdges = [...sourceGraph.edges, ...boundaryGraph.edges, ...testEdges, ...contractEdges].sort((a, b) => a.id.localeCompare(b.id));
  // Deterministic scale bounds: stable sort order decides what survives; any omission downgrades completeness.
  const boundedGraph = boundGraph(allGraphNodes, allGraphEdges, allImpactPaths);
  const graphNodes = boundedGraph.nodes, graphEdges = boundedGraph.edges, impactPaths = boundedGraph.paths, graphCapped = boundedGraph.truncated;
  const dependencyPaths = impactPaths.filter((path) => !path.edgeIds.some((edgeId) => graphEdges.find((edge) => edge.id === edgeId)?.type === "TESTS"));
  const impactedNodeIds = [...new Set(impactPaths.map((path) => path.impactedNodeId))].sort();
  const findings: AnalysisReport["findings"] = contractFindings.map((finding) => {
    const consumerPaths = new Set(finding.consumerNodeIds.map(sourcePathFromNodeId).filter((path): path is string => Boolean(path)));
    const linkedTests = candidateTests.filter((candidate) => (testDiscovery.targetsByTestPath.get(candidate.path) ?? []).some((path) => consumerPaths.has(path)));
    return {
      id: finding.id, ruleId: finding.ruleId, severity: finding.severity, confidence: finding.confidence,
      title: finding.ruleId.replaceAll("-", " ").toLowerCase(), explanation: `${finding.operation}: ${finding.schema} changed between the actual base and head snapshots. Consumer association confidence is ${finding.consumerConfidence.toLowerCase()}.`,
      impactedNodeIds: finding.consumerNodeIds, changedNodeIds: [`FILE:${finding.specPath}`, openApiOperationNodeId(finding)], evidenceIds: finding.evidenceIds,
      impactPathIds: impactPaths.filter((path) => path.seedNodeId === openApiOperationNodeId(finding) && finding.consumerNodeIds.includes(path.impactedNodeId)).map((path) => path.id), relatedContractIds: [finding.id], candidateTestIds: linkedTests.map((candidate) => candidate.id), recommendedActions: ["Review the API compatibility change and update or preserve a contract compatibility strategy."], scoreContribution: finding.severity === "HIGH" ? 25 : 8, limitations: finding.limitations
    };
  });
  for (const change of changes.filter((item) => item.category === "MIGRATION" || item.category === "CONFIG")) findings.push({
    id: `finding:${change.id}`, ruleId: change.category === "MIGRATION" ? "DATABASE_MIGRATION_CHANGED" : "CONFIGURATION_CHANGED",
    severity: change.category === "MIGRATION" && migrationAssessments.get(change.newPath ?? change.oldPath ?? "")?.classification === "DESTRUCTIVE" ? "HIGH" : "MEDIUM",
    confidence: change.category === "MIGRATION" ? (migrationAssessments.get(change.newPath ?? change.oldPath ?? "")?.classification === "DESTRUCTIVE" ? "CONFIRMED" : migrationAssessments.get(change.newPath ?? change.oldPath ?? "")?.classification === "UNCERTAIN" ? "PROBABLE" : "CONFIRMED") : "CONFIRMED",
    title: change.category === "MIGRATION" ? "Database migration changed" : "Configuration changed", explanation: `The pull request changes ${change.newPath ?? change.oldPath}. Review compatibility and deployment effects manually.`, impactedNodeIds: [], changedNodeIds: [`FILE:${change.newPath ?? change.oldPath}`], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: change.category === "MIGRATION" ? ["Review the database schema migration manually for forward and backward compatibility; ChangeTrace makes no semantic compatibility claim.", "Run the repository's normal verification in your own CI."] : ["Review the change and run the repository's normal verification in your own CI."], scoreContribution: change.category === "MIGRATION" ? (migrationAssessments.get(change.newPath ?? change.oldPath ?? "")?.classification === "DESTRUCTIVE" ? 20 : migrationAssessments.get(change.newPath ?? change.oldPath ?? "")?.classification === "UNCERTAIN" ? 8 : 5) : 5, limitations: change.limitations
  });
  const unparsedChangedSources = changedSourcePaths.filter((path) => { const parsed = parsedHeadByPath.get(path) ?? parsedBaseByPath.get(path); return !parsed || parsed.diagnostics.length > 0; });
  for (const path of unparsedChangedSources) findings.push({ id: `finding:parser:${path}`, ruleId: "SOURCE_PARSER_INCOMPLETE", severity: "UNKNOWN", confidence: "UNKNOWN", title: "Changed source parsing is incomplete", explanation: `${path} is present in the immutable snapshots, but the syntax parser did not produce a clean syntax tree for this changed file.`, impactedNodeIds: [], changedNodeIds: [`FILE:${path}`], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Review this file and its dependents manually; no unparsed syntax has been used to claim impact."], scoreContribution: 0, limitations: ["Parser diagnostics or unsupported source decoding limit coverage."] });
  for (const path of asyncApiPaths) findings.push({ id: `finding:asyncapi:${path}`, ruleId: "ASYNCAPI_NOT_ANALYZED", severity: "UNKNOWN", confidence: "UNKNOWN", title: "AsyncAPI event contract changed but was not analyzed", explanation: `${path} is an AsyncAPI document. This engine version detects the change and discloses the gap, but does not parse or compare event channels, messages, or producer/consumer compatibility. No compatibility result is claimed.`, impactedNodeIds: [], changedNodeIds: [`FILE:${path}`], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Review the event contract and its producer/consumer changes manually.", "Use a dedicated AsyncAPI compatibility check in your own CI; ChangeTrace does not run repository commands."], scoreContribution: 0, limitations: ["AsyncAPI analysis is unsupported in this engine version; UNKNOWN confidence is not LOW confidence."] });
  if (changedSourcePaths.length && dependencyPaths.length === 0) findings.push({ id: "finding:source-impact-unknown", ruleId: "SOURCE_IMPACT_NOT_RESOLVED", severity: "UNKNOWN", confidence: "UNKNOWN", title: "No source dependents were resolved", explanation: "The indexed syntax contains no supported incoming local import path to the changed source files. This does not establish that the files have no consumers.", impactedNodeIds: [], changedNodeIds: changedSourcePaths.map((path) => `FILE:${path}`), evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Review framework wiring, dynamic imports, generated code, and external consumers outside the supported static index."], scoreContribution: 0, limitations: ["Only unique in-repository static imports are linked in this analysis."] });
  const pathsWithCandidateTests = new Set([...testDiscovery.targetsByTestPath.values()].flatMap((paths) => paths));
  const gaps = verificationScopePaths.filter((path) => !pathsWithCandidateTests.has(path)).map((path) => ({ id: `gap:${path}`, nodeId: `FILE:${path}`, message: `No matching test found in the indexed scope for ${path}. This is not proof that no test exists outside the indexed snapshot.`, evidenceIds: [] }));
  const parserErrorCount = [...parsedBase, ...parsedHead].reduce((count, file) => count + file.diagnostics.length, 0);
  const binaryChanges = changes.filter((item) => item.category === "BINARY").length;
  const unsupportedFiles = unparsedChangedSources.length + asyncApiPaths.length + changes.filter((item) => item.category === "OTHER" || item.category === "BINARY").length + skippedChangedSources.filter((path) => !unparsedChangedSources.includes(path)).length;
  const impactedConfirmed = new Set([...dependencyPaths.filter((path) => path.confidence === "CONFIRMED").map((path) => path.impactedNodeId), ...contractFindings.filter((finding) => finding.consumerConfidence === "CONFIRMED").flatMap((finding) => finding.consumerNodeIds)]);
  const impactedProbable = new Set([...dependencyPaths.filter((path) => path.confidence === "PROBABLE").map((path) => path.impactedNodeId), ...contractFindings.filter((finding) => finding.consumerConfidence === "POSSIBLE" || finding.consumerConfidence === "PROBABLE").flatMap((finding) => finding.consumerNodeIds)]);
  const verifiedCoverageHits = coverageEvidence.filter((report) => report.revisionStatus === "CURRENT").reduce((sum, report) => sum + report.hitLines, 0);
  const destructiveMigrations = [...migrationAssessments.values()].filter((item) => item.classification === "DESTRUCTIVE").length;
  const uncertainMigrations = [...migrationAssessments.values()].filter((item) => item.classification === "UNCERTAIN").length;
  const risk = calculateRisk({ highBreakingContracts: contractFindings.filter((item) => item.severity === "HIGH" && item.confidence === "CONFIRMED").length, probableBreakingContracts: contractFindings.filter((item) => item.severity === "HIGH" && item.confidence === "PROBABLE").length, confirmedConsumers: impactedConfirmed.size, probableConsumers: impactedProbable.size, deepPaths: dependencyPaths.filter((path) => path.depth > 2).length, servicesWithoutTests: new Set(gaps.map((gap) => serviceRoot(gap.nodeId.replace(/^FILE:/, ""))).values()).size, servicesWithCandidates: new Set([...testDiscovery.targetsByTestPath.values()].flat().map(serviceRoot)).size, configChanges: changes.filter((item) => item.category === "CONFIG").length, destructiveMigrations, uncertainMigrations, unsupportedIntersecting: unsupportedFiles, parserErrorsOnChanges: unparsedChangedSources.length, verifiedCoverageHits, insufficientEvidence: unsupportedFiles > 0 || skippedChangedSources.length > 0 || unparsedChangedSources.length > 0 || (changedSourcePaths.length > 0 && dependencyPaths.length === 0) || input.base.files.length === 0 || input.head.files.length === 0 });
  const impactedServices = countImpactedServices(graphNodes, graphEdges, impactedNodeIds, changes);
  const parserCapped = input.parseSkipped ?? 0;
  const skippedUnique = new Map([...input.base.skipped, ...input.head.skipped].map((item) => [`${item.path}\0${item.reason}`, `${item.path}: ${item.reason}`]));
  const skippedLimitations = [...skippedUnique.values()].sort();
  const truncations = buildTruncations({ parseSkipped: parserCapped, patchIncomplete: input.patchIncomplete, impactTruncated: impactTraversal.truncated, graphTruncated: graphCapped, fileListIncomplete: input.fileListIncomplete, extra: input.inputTruncations });
  const completenessStatus = deriveCompletenessStatus({ insufficientEvidence: risk.recommendation === "INSUFFICIENT_EVIDENCE", unsupportedFiles, parserErrors: parserErrorCount, truncationCount: truncations.length, parseSkipped: parserCapped, fileListIncomplete: input.fileListIncomplete === true });
  const supportedLanguages = [...new Set([...parsedBase, ...parsedHead].filter((file) => file.diagnostics.length === 0).map((file) => file.language === "tsx" ? "typescript" : file.language === "javascript" ? "javascript" : file.language))].sort();
  const limitations = [input.sourceKind === "local" ? "The report was derived from immutable local Git objects; uncommitted working-tree changes are excluded." : "The report was derived from the actual downloaded base/head snapshots.", "Tree-sitter extracts syntax and unique local import links; it does not resolve compiler, framework, runtime, reflection, DI, or external-package behavior.", "Candidate tests are associated by direct import or path/name convention only; associations do not establish test execution or assertions.", "AsyncAPI and database migration semantics are not analyzed."];
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const report: AnalysisReport = {
    schemaVersion: "1.0", reportId: `ct-${input.repository.owner}-${input.repository.name}-pr${input.pullRequest.number}-${input.pullRequest.headSha.slice(0, 10)}`, generatedAt,
    engine: { version: input.engineVersion ?? "0.1.0", parserVersions: { "web-tree-sitter": TREE_SITTER_RUNTIME_VERSION, ...TREE_SITTER_GRAMMAR_VERSIONS }, ruleSetVersion: "1.0" },
    repository: { host: input.repository.host, owner: input.repository.owner, name: input.repository.name, url: input.repository.canonicalUrl, visibility: input.repository.host === "local" ? "local" : "public" },
    pullRequest: { number: input.pullRequest.number, title: input.pullRequest.title, url: input.pullRequest.htmlUrl, state: input.pullRequest.state, draft: input.pullRequest.draft, merged: input.pullRequest.merged, baseSha: input.base.sha, headSha: input.head.sha, baseRef: input.pullRequest.baseRef, headRef: input.pullRequest.headRef },
    completeness: { status: completenessStatus, supportedLanguages, unsupportedFiles, ignoredFiles: skippedUnique.size, parserErrors: parserErrorCount, truncations, limitations: [...limitations, ...skippedLimitations.slice(0, 20), ...(skippedLimitations.length > 20 ? [`${skippedLimitations.length - 20} additional skipped files are recorded in snapshot diagnostics and were not listed here.`] : [])] },
    summary: { changedFiles: changes.length, changedSymbols: changes.reduce((sum, change) => sum + change.symbolChanges.length, 0), impactedServices, impactedNodes: impactedNodeIds.length, contractsChanged: contracts.length, candidateTests: candidateTests.length, findingsBySeverity: tallySeverities(findings) },
    changes: changes.sort((a, b) => (a.newPath ?? a.oldPath ?? "").localeCompare(b.newPath ?? b.oldPath ?? "")), evidence: uniqueEvidence(evidence),
    graph: { nodes: graphNodes, edges: graphEdges, impactPaths }, contracts, candidateTests, recommendedTests: rankRecommendedTests(candidateTests), testsExecuted: [], coverageEvidence, verificationGaps: gaps, findings: findings.sort((a, b) => a.severity.localeCompare(b.severity) || a.id.localeCompare(b.id)), risk,
    diagnostics: { correlationId: input.correlationId ?? globalThis.crypto.randomUUID(), configFingerprint: fingerprintConfig(repositoryConfig ?? null), durationsMs: { ...(input.durationsMs ?? {}), analysis: Math.max(0, performance.now() - startedAt) }, counters: { baseFiles: input.base.files.length, headFiles: input.head.files.length, changedFiles: changes.length, snapshotOnlyDiffs: changedFilesAuthoritative ? snapshotOnlyDiffs.length : 0, binaryFiles: binaryChanges, changedSymbols: changes.reduce((sum, change) => sum + change.symbolChanges.length, 0), parsedFiles: parsedAnyByPath.size, parseCandidates: input.parseCandidates ?? parsedAnyByPath.size, skippedByCap: parserCapped, parserErrors: parserErrorCount, graphNodes: graphNodes.length, graphEdges: graphEdges.length, impactPaths: impactPaths.length, unresolvedLocalImports: sourceGraph.unresolvedLocalImports, downloadedBytes: input.base.stats.compressedBytes + input.head.stats.compressedBytes }, warnings: [...(sourceGraph.unresolvedLocalImports ? [`${sourceGraph.unresolvedLocalImports} local imports were unresolved within the indexed files.`] : []), ...(changedFilesAuthoritative && snapshotOnlyDiffs.length ? [`The supplied base/head snapshots differ on ${snapshotOnlyDiffs.length} paths outside the authoritative pull-request changed-file list; those paths are not counted as PR changes. The branch may have diverged from the current base.`] : []), ...(impactTraversal.truncated ? ["Reverse impact results are incomplete because a graph traversal bound was reached."] : []), ...(graphCapped ? [`The graph was truncated at ${GRAPH_NODE_CAP} nodes / ${GRAPH_EDGE_CAP} edges; impacted results are incomplete.`] : []), ...boundaryGraph.warnings, ...configWarnings] }
  };
  return AnalysisReportSchema.parse(report);
}

/** Removes the only nondeterministic report members before semantic comparison (NFR-006). */
export function normalizeReportForComparison(report: AnalysisReport): AnalysisReport {
  const { correlationId: _correlationId, durationsMs: _durationsMs, ...diagnostics } = report.diagnostics;
  return { ...report, generatedAt: "1970-01-01T00:00:00.000Z", diagnostics: { ...diagnostics, durationsMs: {} } };
}

const BUILD_CONFIG_NAMES = new Set(["pom.xml", "build.gradle", "build.gradle.kts", "package.json", "makefile", "Makefile"]);

/** Declares every validated field that this engine does not apply, instead of silently ignoring it. */
function unappliedConfigWarnings(config: ChangeTraceConfig, label: string): string[] {
  const warnings: string[] = [];
  if (config.ignore?.paths?.length) warnings.push(`${label}: ignore.paths is not applied by this engine version; use the runtime ignore option or an ignore file, or remove the field.`);
  if (config.analysis?.maxFiles !== undefined) warnings.push(`${label}: analysis.maxFiles is not applied by this engine version; use the runtime file limit.`);
  if (config.analysis?.maxSourceBytes !== undefined) warnings.push(`${label}: analysis.maxSourceBytes is not applied by this engine version; use the runtime byte limit.`);
  if (config.languageOverrides && Object.keys(config.languageOverrides).length) warnings.push(`${label}: languageOverrides is not applied by this engine version; file extensions determine the parser.`);
  if (config.provider && Object.keys(config.provider).length) warnings.push(`${label}: provider is declarative metadata only and is not executed or applied by this engine version.`);
  if (config.tests?.length) warnings.push(`${label}: tests overrides are not applied by this engine version; test discovery uses its built-in conventions.`);
  return warnings;
}

function configuredOpenApiSpecPaths(config: ChangeTraceConfig | undefined): string[] {
  if (!config) return [];
  const paths = new Set(config.apiSpecs ?? []);
  for (const service of Object.values(config.services ?? {})) for (const path of service.apiSpecs ?? []) paths.add(path);
  return [...paths].sort();
}
function discoverOpenApiSpecPaths(baseFiles: ReadonlyMap<string, SnapshotFileInput>, headFiles: ReadonlyMap<string, SnapshotFileInput>, configuredPaths: readonly string[]): { paths: string[]; warnings: string[] } {
  const known = new Map([...baseFiles, ...headFiles]);
  const candidates = new Set<string>(), warnings = new Set<string>();
  for (const path of known.keys()) if (isStandardOpenApiPath(path) && looksLikeOpenApi(known.get(path)!)) candidates.add(path);
  for (const path of known.keys()) if (isStandardOpenApiPath(path) && !looksLikeOpenApi(known.get(path)!)) warnings.add(`OpenAPI spec "${path}" at a standard path is not a supported OpenAPI 3.0/3.1 document; its contract coverage was not analyzed.`);
  for (const [path, file] of known) {
    if (!BUILD_CONFIG_NAMES.has(path.split("/").at(-1) ?? "")) continue;
    const text = decodeBounded(file, 256 * 1024);
    for (const match of text.matchAll(/[A-Za-z0-9_./-]+\.(?:ya?ml|json)/g)) {
      const candidate = match[0].replace(/^\.\//, "");
      const candidateFile = known.get(candidate);
      if (candidateFile && candidate !== path && looksLikeOpenApi(candidateFile)) candidates.add(candidate);
    }
  }
  for (const path of configuredPaths) {
    const file = known.get(path);
    if (!file) { warnings.add(`Configured OpenAPI spec "${path}" was not found in the indexed snapshots.`); continue; }
    if (!looksLikeOpenApi(file)) { warnings.add(`Configured OpenAPI spec "${path}" is not an OpenAPI 3.0/3.1 document.`); continue; }
    candidates.add(path);
  }
  return { paths: [...candidates].sort(), warnings: [...warnings].sort() };
}
function isStandardOpenApiPath(path: string): boolean {
  const lower = path.toLowerCase(), base = lower.split("/").at(-1) ?? "";
  if (/^(openapi|swagger)([._-][^/]*)?\.(ya?ml|json)$/.test(base)) return true;
  return /^(?:.*\/)?(openapi|swagger)\/[^/]+\.(ya?ml|json)$/.test(lower);
}
function looksLikeOpenApi(file: SnapshotFileInput): boolean { return /openapi\s*[:"']\s*3\.[01]/i.test(decodeBounded(file, 4096)); }
function decodeBounded(file: SnapshotFileInput, limit: number): string { return new TextDecoder("utf-8", { fatal: false }).decode(file.bytes.subarray(0, Math.min(file.bytes.length, limit))); }
function mapContractConsumers(finding: OpenApiFinding, parsedHead: readonly ParsedSourceFile[], specPath: string, sha: string, config: ChangeTraceConfig | undefined, headFiles: ReadonlyMap<string, SnapshotFileInput>, warnings: string[]): { finding: OpenApiFinding; evidence: EvidenceRef[] } {
  const explicit = explicitConfigConsumers(finding, parsedHead, sha, config, warnings);
  if (explicit.nodes.length) return { finding: { ...finding, consumerNodeIds: explicit.nodes, consumerConfidence: "CONFIRMED", consumerDetector: "explicit-config-consumer-mapping", evidenceIds: [...finding.evidenceIds, ...explicit.evidence.map((item) => item.evidenceId)], limitations: finding.limitations }, evidence: explicit.evidence };
  const exact: Array<{ nodeId: string; evidence: EvidenceRef }> = [];
  if (finding.operationId) for (const source of parsedHead) for (const reference of source.references) {
    if (reference.kind !== "CALLS" || reference.name !== finding.operationId || !reference.ownerQualifiedName) continue;
    const clientImport = source.imports.find((item) => item.bindings.includes(finding.operationId!));
    if (!clientImport) continue;
    const owner = source.declarations.find((item) => item.qualifiedName === reference.ownerQualifiedName);
    if (!owner) continue;
    exact.push({ nodeId: declarationNodeId(source.path, owner), evidence: { evidenceId: `ev:${sha.slice(0, 12)}:${source.path}:${reference.startLine}:${reference.startColumn}:openapi-operation`, snapshotSha: sha, path: source.path, startLine: reference.startLine, startColumn: reference.startColumn, endLine: reference.endLine, endColumn: reference.endColumn, evidenceKind: "AST_CALL" } });
    const importEvidence: EvidenceRef = { evidenceId: `ev:${sha.slice(0, 12)}:${source.path}:${clientImport.startLine}:${clientImport.startColumn}:openapi-client-import`, snapshotSha: sha, path: source.path, startLine: clientImport.startLine, startColumn: clientImport.startColumn, endLine: clientImport.endLine, endColumn: clientImport.endColumn, evidenceKind: "AST_IMPORT" };
    exact.push({ nodeId: declarationNodeId(source.path, owner), evidence: importEvidence });
  }
  if (exact.length) {
    const consumerNodeIds = [...new Set(exact.map((item) => item.nodeId))].sort();
    const consumerEvidence = [...new Map(exact.map((item) => [item.evidence.evidenceId, item.evidence])).values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId));
    return { finding: { ...finding, consumerNodeIds, consumerConfidence: "CONFIRMED", consumerDetector: "generated-client-operationId-reference", evidenceIds: [...finding.evidenceIds, ...consumerEvidence.map((item) => item.evidenceId)], limitations: finding.limitations }, evidence: consumerEvidence };
  }
  const endpoint = endpointConstantConsumers(finding, parsedHead, headFiles, sha);
  if (endpoint.nodes.length) return { finding: { ...finding, consumerNodeIds: endpoint.nodes, consumerConfidence: "PROBABLE", consumerDetector: "endpoint-constant-literal", evidenceIds: [...finding.evidenceIds, ...endpoint.evidence.map((item) => item.evidenceId)], limitations: [...finding.limitations, "A route string literal was found, but a specific API call was not confirmed."] }, evidence: endpoint.evidence };
  const tokens = new Set(`${specPath} ${finding.operation}`.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length >= 4 && !["openapi", "swagger", "https", "http", "get", "post", "put", "delete", "patch", "head", "options", "trace"].includes(token)));
  const dependency = parsedHead.filter((source) => source.imports.some((item) => [...tokens].some((token) => item.source.toLowerCase().includes(token) || item.bindings.some((binding) => binding.toLowerCase() === token)))).map((source) => source.path).sort();
  if (dependency.length) {
    const dependencyEvidence = dependency.map((candidate) => ({ evidenceId: `ev:${sha.slice(0, 12)}:${candidate}:contract-dependency-declaration`, snapshotSha: sha, path: candidate, startLine: 1, evidenceKind: "HEURISTIC" as const }));
    return { finding: { ...finding, consumerNodeIds: dependency.map((candidate) => `FILE:${candidate}`), consumerConfidence: "PROBABLE", consumerDetector: "dependency-declaration-token", evidenceIds: [...finding.evidenceIds, ...dependencyEvidence.map((item) => item.evidenceId)], limitations: [...finding.limitations, "Dependency/import name matches the provider token; API usage was not confirmed."] }, evidence: dependencyEvidence };
  }
  const candidates = parsedHead.filter((source) => [...tokens].some((token) => source.path.toLowerCase().split(/[^a-z0-9]+/).includes(token))).map((source) => source.path).sort();
  if (!candidates.length) return { finding: { ...finding, limitations: [...finding.limitations, "No consumer found in the indexed supported scope."] }, evidence: [] };
  const consumerEvidence = candidates.map((candidate) => ({ evidenceId: `ev:${sha.slice(0, 12)}:${candidate}:contract-name-heuristic`, snapshotSha: sha, path: candidate, startLine: 1, evidenceKind: "HEURISTIC" as const }));
  return { finding: { ...finding, consumerNodeIds: candidates.map((candidate) => `FILE:${candidate}`), consumerConfidence: "POSSIBLE", consumerDetector: "route-name-heuristic", evidenceIds: [...finding.evidenceIds, ...consumerEvidence.map((item) => item.evidenceId)], limitations: [...finding.limitations, "Possible consumer candidates are based only on source/spec path-name similarity; API usage was not confirmed."] }, evidence: consumerEvidence };
}
function explicitConfigConsumers(finding: OpenApiFinding, parsedHead: readonly ParsedSourceFile[], sha: string, config: ChangeTraceConfig | undefined, warnings: string[]): { nodes: string[]; evidence: EvidenceRef[] } {
  if (!config) return { nodes: [], evidence: [] };
  const declarations: Array<{ service: string; operation?: string }> = [];
  for (const raw of config.consumes ?? []) {
    const entry = asObject(raw);
    if (typeof entry.service !== "string") continue;
    declarations.push(typeof entry.operation === "string" ? { service: entry.service, operation: entry.operation } : { service: entry.service });
  }
  for (const mapping of Object.values(config.services ?? {})) for (const entry of mapping.consumes ?? []) declarations.push(typeof entry.operation === "string" ? { service: entry.service, operation: entry.operation } : { service: entry.service });
  const nodes = new Set<string>(), evidence: EvidenceRef[] = [];
  for (const declaration of declarations) {
    if (!consumerOperationMatches(declaration.operation, finding)) continue;
    const roots = config.services?.[declaration.service]?.roots ?? [];
    if (!roots.length) { warnings.push(`Configured consumer service "${declaration.service}" has no declared roots; its consumer mapping was not applied.`); continue; }
    const files = parsedHead.filter((source) => roots.some((root) => source.path === root || source.path.startsWith(`${root.replace(/\/$/, "")}/`))).map((source) => source.path).sort();
    if (!files.length) { warnings.push(`Configured consumer service "${declaration.service}" matched no indexed source files.`); continue; }
    for (const path of files) {
      nodes.add(`FILE:${path}`);
      evidence.push({ evidenceId: `ev:${sha.slice(0, 12)}:${path}:config-consumer:${declaration.service}`, snapshotSha: sha, path, startLine: 1, evidenceKind: "MANIFEST" });
    }
  }
  return { nodes: [...nodes].sort(), evidence: [...new Map(evidence.map((item) => [item.evidenceId, item])).values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)) };
}
function consumerOperationMatches(configured: string | undefined, finding: OpenApiFinding): boolean {
  if (!configured) return true;
  const route = finding.operation.replace(/^[A-Z]+ /, "");
  return configured === finding.operationId || configured === finding.operation || configured === route || finding.operation.includes(configured);
}
function endpointConstantConsumers(finding: OpenApiFinding, parsedHead: readonly ParsedSourceFile[], headFiles: ReadonlyMap<string, SnapshotFileInput>, sha: string): { nodes: string[]; evidence: EvidenceRef[] } {
  const route = finding.operation.replace(/^[A-Z]+ /, "");
  if (!route.startsWith("/")) return { nodes: [], evidence: [] };
  const pattern = new RegExp(`["'\`]${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`);
  const nodes = new Set<string>(), evidence: EvidenceRef[] = [];
  for (const source of parsedHead) {
    const file = headFiles.get(source.path);
    if (!file) continue;
    const text = decodeBounded(file, 64 * 1024), index = text.search(pattern);
    if (index < 0) continue;
    const startLine = text.slice(0, index).split("\n").length;
    nodes.add(`FILE:${source.path}`);
    evidence.push({ evidenceId: `ev:${sha.slice(0, 12)}:${source.path}:${startLine}:contract-endpoint-literal`, snapshotSha: sha, path: source.path, startLine, evidenceKind: "HEURISTIC" });
  }
  return { nodes: [...nodes].sort(), evidence: evidence.sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)) };
}

/**
 * Classifies base/head declarations using LLD §9.3 statuses. The stable key is kind + qualified parent/name;
 * parameter signatures pair overloads, and every reported change is derived from parser facts, never inferred.
 */
export function compareParsedDeclarations(before: readonly ParsedDeclaration[], after: readonly ParsedDeclaration[]): FileChange["symbolChanges"] {
  const logicalKey = (item: ParsedDeclaration) => `${item.kind}:${item.qualifiedName}`;
  const beforeGroups = groupBy(before, logicalKey), afterGroups = groupBy(after, logicalKey);
  const changes: FileChange["symbolChanges"] = [];
  const pushMatchedChanges = (oldItem: ParsedDeclaration, newItem: ParsedDeclaration, key: string, signatureChanged: boolean): void => {
    const signatureId = `${key}:${newItem.signature}`;
    if (signatureChanged) changes.push({ id: `symbol:${key}:signature`, kind: "SIGNATURE_CHANGED", name: newItem.qualifiedName, confidence: "CONFIRMED" });
    if (oldItem.visibility !== newItem.visibility) changes.push({ id: `symbol:${signatureId}:visibility`, kind: "VISIBILITY_CHANGED", name: newItem.qualifiedName, confidence: "CONFIRMED" });
    const sameType = (oldItem.declaredType ?? "") === (newItem.declaredType ?? "");
    if (!sameType) changes.push({ id: `symbol:${signatureId}:type`, kind: "TYPE_CHANGED", name: newItem.qualifiedName, confidence: "CONFIRMED" });
    const sameAnnotations = annotationKey(oldItem) === annotationKey(newItem);
    if (!sameAnnotations) changes.push({ id: `symbol:${signatureId}:annotation`, kind: "ANNOTATION_CHANGED", name: newItem.qualifiedName, confidence: "CONFIRMED" });
    if (signatureChanged) return;
    const sameBody = oldItem.bodyHash === newItem.bodyHash;
    if (!sameBody) { changes.push({ id: `symbol:${signatureId}:body`, kind: "BODY_CHANGED", name: newItem.qualifiedName, confidence: "CONFIRMED" }); return; }
    if (oldItem.visibility === newItem.visibility && sameType && sameAnnotations && oldItem.declarationHash !== newItem.declarationHash) {
      changes.push({ id: `symbol:${signatureId}:declaration`, kind: "DECLARATION_CHANGED", name: newItem.qualifiedName, confidence: "CONFIRMED" });
    }
  };
  for (const key of [...new Set([...beforeGroups.keys(), ...afterGroups.keys()])].sort()) {
    const oldItems = beforeGroups.get(key) ?? [], newItems = afterGroups.get(key) ?? [];
    const unmatchedNew = new Map<string, ParsedDeclaration[]>();
    for (const item of newItems) {
      const list = unmatchedNew.get(item.signature) ?? [];
      list.push(item);
      unmatchedNew.set(item.signature, list);
    }
    const unmatchedOld: ParsedDeclaration[] = [];
    for (const oldItem of oldItems) {
      const list = unmatchedNew.get(oldItem.signature);
      const newItem = list?.shift();
      if (!newItem) { unmatchedOld.push(oldItem); continue; }
      if (list!.length === 0) unmatchedNew.delete(oldItem.signature);
      pushMatchedChanges(oldItem, newItem, key, false);
    }
    const remainingNew = [...unmatchedNew.values()].flat().sort((a, b) => a.signature.localeCompare(b.signature));
    if (unmatchedOld.length === 1 && remainingNew.length === 1) {
      pushMatchedChanges(unmatchedOld[0]!, remainingNew[0]!, key, true);
      continue;
    }
    if (unmatchedOld.length > 0 && remainingNew.length > 0) {
      // The same stable key has several unmatched overloads; pairing them would fabricate identity.
      changes.push({ id: `symbol:${key}:unknown-diff`, kind: "UNKNOWN_SYMBOL_DIFF", name: remainingNew[0]!.qualifiedName, confidence: "UNKNOWN" });
    }
    for (const item of unmatchedOld) changes.push({ id: `symbol:${key}:removed:${item.signature}`, kind: "SYMBOL_REMOVED", name: item.qualifiedName, confidence: "CONFIRMED" });
    for (const item of remainingNew) changes.push({ id: `symbol:${key}:added:${item.signature}`, kind: "SYMBOL_ADDED", name: item.qualifiedName, confidence: "CONFIRMED" });
  }
  return changes.sort((a, b) => a.id.localeCompare(b.id));
}
function annotationKey(item: ParsedDeclaration): string { return [...item.annotations].sort().join("|"); }
function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> { const groups = new Map<string, T[]>(); for (const item of items) { const k = key(item), group = groups.get(k) ?? []; group.push(item); groups.set(k, group); } return groups; }

/** Deterministic extension inventory for files that can never be source-analyzed as text. */
const BINARY_EXTENSION = /\.(?:png|jpe?g|gif|bmp|webp|avif|ico|tiff?|pdf|docx?|xlsx?|pptx?|zip|tar|gz|tgz|7z|rar|jar|war|ear|class|wasm|pyc|pyo|db|sqlite3?|woff2?|ttf|otf|eot|mp3|mp4|m4a|mov|avi|wav|ogg|webm|heic)$/i;

/** AsyncAPI documents are event contracts; this engine version discloses them but does not compare them. */
const ASYNCAPI_PATH = /(?:^|\/)asyncapi[^/]*\.(?:ya?ml|json)$/i;

function classifyChangePath(path: string): FileChange["category"] {
  if (BINARY_EXTENSION.test(path)) return "BINARY";
  if (ASYNCAPI_PATH.test(path)) return "CONTRACT";
  if (/\.(?:ya?ml|json)$/i.test(path) && (/(?:openapi|swagger|api[-.]?spec)/i.test(path) || /(?:openapi|swagger)/i.test(path))) return "CONTRACT";
  if (/(?:^|\/)(?:db\/migration|migrations?\/)|(?:^|\/)V\d+[^/]*__[^/]*\.sql$/i.test(path) || /\.sql$/i.test(path)) return "MIGRATION";
  if (/(?:^|\/)(?:src\/test|__tests__\/)|(?:^|\/)(?:test|tests|spec|specs)\.[cm]?[jt]sx?$|\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(path)) return "TEST";
  if (/\.(?:java|ts|tsx|js|jsx|mjs|cjs)$/i.test(path)) return "SOURCE";
  if (/(?:pom\.xml|gradle|package\.json|pnpm-workspace\.yaml|docker-compose|\.changetrace\.ya?ml|CODEOWNERS|\.github\/workflows)/i.test(path)) return "CONFIG";
  if (/\.(?:md|rst|txt)$/i.test(path)) return "DOC";
  return "OTHER";
}
function fileStem(path: string): string { return path.split("/").at(-1)?.replace(/\.(?:test|spec)\.[^.]+$|\.[^.]+$/i, "") ?? path; }
function serviceRoot(path: string): string { const parts = path.split("/"); return ["services", "apps", "packages"].includes(parts[0] ?? "") ? parts.slice(0, 2).join("/") : parts.slice(0, -1).join("/"); }

/**
 * Counts services containing a changed source file or an impacted file/declaration.
 * Boundary `SERVICE` nodes and their `CONTAINS` edges are authoritative; the directory
 * heuristic is used only when the boundary graph declares no service at all.
 */
function countImpactedServices(nodes: readonly { id: string; type: string; path?: string | undefined }[], edges: readonly { from: string; to: string; type: string }[], impactedNodeIds: readonly string[], changes: readonly FileChange[]): number {
  const impactedFiles = new Set<string>();
  for (const change of changes) {
    const path = change.newPath ?? change.oldPath;
    if (path && change.category === "SOURCE") impactedFiles.add(`FILE:${path}`);
  }
  const fileParent = new Map(edges.filter((edge) => edge.type === "CONTAINS" && edge.to.startsWith("FILE:")).map((edge) => [edge.to, edge.from]));
  const declarationParent = new Map(edges.filter((edge) => edge.type === "CONTAINS").map((edge) => [edge.to, edge.from]));
  for (const id of impactedNodeIds) {
    if (id.startsWith("FILE:")) { impactedFiles.add(id); continue; }
    const parent = declarationParent.get(id);
    if (parent?.startsWith("FILE:")) impactedFiles.add(parent);
    else if (parent) { const grandparent = fileParent.get(parent); if (grandparent) impactedFiles.add(grandparent); }
  }
  const services = nodes.filter((node) => node.type === "SERVICE");
  if (services.length) {
    const counted = new Set(services.filter((service) => edges.some((edge) => edge.from === service.id && edge.type === "CONTAINS" && impactedFiles.has(edge.to))).map((service) => service.id));
    if (counted.size) return counted.size;
  }
  const roots = new Set<string>();
  for (const fileId of impactedFiles) roots.add(serviceRoot(fileId.replace(/^FILE:/, "")));
  return roots.size;
}
function sourcePathFromNodeId(nodeId: string): string | undefined { const colon = nodeId.indexOf(":"); const hash = nodeId.indexOf("#", colon + 1); return colon >= 0 && hash > colon ? nodeId.slice(colon + 1, hash) : nodeId.startsWith("FILE:") ? nodeId.slice("FILE:".length) : undefined; }
function openApiOperationNodeId(finding: OpenApiFinding): string { return `API_OPERATION:${finding.specPath}:${finding.operation}`; }
function discoverTests(changedPaths: readonly string[], changedTestPaths: readonly string[], headFiles: readonly SnapshotFileInput[], parsedHead: readonly ParsedSourceFile[], graphEdges: readonly GraphEdge[], sha: string, evidence: EvidenceRef[]): { candidates: AnalysisReport["candidateTests"]; targetsByTestPath: Map<string, string[]> } {
  // Keep `Test`/`IT` suffixes case-sensitive: a case-insensitive suffix check
  // incorrectly classifies ordinary names such as `Visit.java` and `Visit.ts`.
  const testFiles = headFiles.filter((file) => /(?:Test|Tests|IT)\.(?:java|[jt]sx?)$/.test(file.path) || /(?:^|\/)(?:test|tests|spec|specs)\.[cm]?[jt]sx?$|\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\//i.test(file.path));
  const candidates = new Map<string, AnalysisReport["candidateTests"][number]>();
  const parsedByPath = new Map(parsedHead.map((source) => [source.path, source]));
  const changed = new Set(changedPaths);
  const changedTests = new Set(changedTestPaths);
  const targetsByTestPath = new Map<string, string[]>();
  for (const test of [...testFiles].sort((a, b) => a.path.localeCompare(b.path))) {
    const directEdges = graphEdges.filter((edge) => edge.type === "IMPORTS" && edge.from === `FILE:${test.path}` && changed.has(edge.to.slice("FILE:".length)) && edge.evidence.some((item) => item.snapshotSha === sha));
    const directTargets = [...new Set(directEdges.map((edge) => edge.to.slice("FILE:".length)))].sort();
    if (directTargets.length) {
      const importEvidence = directEdges.flatMap((edge) => edge.evidence.filter((item) => item.snapshotSha === sha));
      const evidenceIds = [...new Set(importEvidence.map((item) => item.evidenceId))].sort();
      candidates.set(test.path, { id: `candidate:${test.path}`, path: test.path, framework: detectTestFramework(test.path, parsedByPath.get(test.path)), association: "Direct static import of changed source; this confirms the import only, not test execution or assertions.", confidence: "CONFIRMED", evidenceIds });
      targetsByTestPath.set(test.path, directTargets);
      continue;
    }
    if (changedTests.has(test.path)) {
      const evidenceId = `evidence:changed-test:${sha}:${test.path}`;
      evidence.push({ evidenceId, snapshotSha: sha, path: test.path, evidenceKind: "CHANGE_METADATA" });
      candidates.set(test.path, { id: `candidate:${test.path}`, path: test.path, framework: detectTestFramework(test.path, parsedByPath.get(test.path)), association: "Test-named file changed in this pull request; assertions and execution are not verified.", confidence: "PROBABLE", evidenceIds: [evidenceId] });
      targetsByTestPath.set(test.path, []);
      continue;
    }
    const heuristics = changedPaths.filter((source) => fileStem(source).toLowerCase() === fileStem(test.path).toLowerCase() || serviceRoot(source) === serviceRoot(test.path));
    if (!heuristics.length) continue;
    const sameStem = heuristics.some((source) => fileStem(source).toLowerCase() === fileStem(test.path).toLowerCase());
    const evidenceId = `evidence:test-convention:${sha}:${test.path}`;
    evidence.push({ evidenceId, snapshotSha: sha, path: test.path, evidenceKind: "TEST_CONVENTION" });
    candidates.set(test.path, { id: `candidate:${test.path}`, path: test.path, framework: detectTestFramework(test.path, parsedByPath.get(test.path)), association: sameStem ? "Matching source/test file name convention" : "Same top-level directory convention", confidence: sameStem ? "PROBABLE" : "POSSIBLE", evidenceIds: [evidenceId] });
    targetsByTestPath.set(test.path, [...heuristics].sort());
  }
  return { candidates: [...candidates.values()].sort((a, b) => a.path.localeCompare(b.path)), targetsByTestPath };
}

type RecommendedTestReason = AnalysisReport["recommendedTests"][number]["reason"];

/** Ranks candidate tests by LLD 12.3 signal order: direct symbol reference, service mapping, path convention, lexical fallback. */
function rankRecommendedTests(candidates: AnalysisReport["candidateTests"]): AnalysisReport["recommendedTests"] {
  const reasonFor = (candidate: AnalysisReport["candidateTests"][number]): RecommendedTestReason => {
    if (candidate.confidence === "CONFIRMED" && candidate.association.startsWith("Direct static import")) return "DIRECT_SYMBOL_REFERENCE";
    if (candidate.association.startsWith("Same top-level directory")) return "SERVICE_MAPPING";
    if (candidate.association.startsWith("Matching source/test file name") || candidate.association.startsWith("Test-named file changed")) return "PATH_CONVENTION";
    return "LEXICAL";
  };
  const tier: Record<RecommendedTestReason, number> = { DIRECT_SYMBOL_REFERENCE: 0, SERVICE_MAPPING: 1, PATH_CONVENTION: 2, LEXICAL: 3 };
  return candidates
    .map((candidate) => ({ candidate, reason: reasonFor(candidate) }))
    .sort((a, b) => tier[a.reason] - tier[b.reason] || a.candidate.path.localeCompare(b.candidate.path))
    .map(({ candidate, reason }, index) => ({ ...candidate, rank: index + 1, reason }));
}

/** Reads only bounded LCOV/JaCoCo artifacts from the immutable head snapshot. Runtime hits count only for an exact head-SHA match. */
function collectCoverageEvidence(headFiles: readonly SnapshotFileInput[], headSha: string, changedFiles: readonly ChangedFileInput[], evidence: EvidenceRef[], declaredCurrentReports: ReadonlySet<string> = new Set()): AnalysisReport["coverageEvidence"] {
  const changedLines = new Map<string, Set<number>>();
  for (const file of changedFiles) {
    if (classifyChangePath(file.filename) !== "SOURCE") continue;
    const lines = new Set<number>();
    let currentLine = 0;
    for (const line of (file.patch ?? "").split(/\r?\n/)) {
      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (hunk) { currentLine = Number(hunk[1]); continue; }
      if (line.startsWith("\\")) continue;
      if (line.startsWith("+") && !line.startsWith("+++")) { lines.add(currentLine); currentLine++; }
      else if (line.startsWith(" ")) currentLine++;
    }
    if (lines.size) changedLines.set(normalizeCoveragePath(file.filename), lines);
  }
  const reports: AnalysisReport["coverageEvidence"] = [];
  for (const file of [...headFiles].filter((item) => /(?:^|\/)(?:lcov\.info|jacoco(?:-report)?\.xml)$/i.test(item.path)).sort((a, b) => a.path.localeCompare(b.path))) {
    if (file.bytes.byteLength > 5 * 1024 * 1024) continue;
    const text = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes);
    const revisionMatch = /(?:changetrace[-_ ]?)?(?:head|commit|revision)(?:[-_ ]?sha)?\s*[:=]\s*([a-f0-9]{40})\b/i.exec(text);
    const revisionSha = revisionMatch?.[1]?.toLowerCase();
    const declaredCurrent = declaredCurrentReports.has(file.path) || declaredCurrentReports.has(normalizeCoveragePath(file.path));
    const revisionStatus: "CURRENT" | "STALE" | "UNKNOWN" = declaredCurrent ? "CURRENT" : !revisionSha ? "UNKNOWN" : revisionSha === headSha.toLowerCase() ? "CURRENT" : "STALE";
    const hits = new Map<string, Set<number>>();
    if (revisionStatus === "CURRENT") {
      if (/^SF:/m.test(text)) {
        let sourcePath = "";
        for (const line of text.split(/\r?\n/).slice(0, 1_000_000)) {
          if (line.startsWith("SF:")) sourcePath = normalizeCoveragePath(line.slice(3));
          else if (line.startsWith("DA:")) {
            const [lineText, countText] = line.slice(3).split(",");
            const lineNumber = Number(lineText), count = Number(countText);
            const modified = resolveChangedLines(changedLines, sourcePath);
            if (modified?.has(lineNumber) && Number.isFinite(count) && count > 0) {
              const set = hits.get(sourcePath) ?? new Set<number>(); set.add(lineNumber); hits.set(sourcePath, set);
            }
          }
        }
      } else if (/<sourcefile\b/.test(text)) {
        let packagePath = "";
        let sourceFile = "";
        const tags = /<package\s+name="([^"]+)"[^>]*>|<\/package>|<sourcefile\s+name="([^"]+)"[^>]*>|<\/sourcefile>|<line\s+nr="(\d+)"[^>]*mi="(\d+)"[^>]*ci="(\d+)"[^>]*\/>/g;
        for (const match of text.matchAll(tags)) {
          if (match[1]) packagePath = match[1].replaceAll(".", "/");
          else if (match[0] === "</package>") packagePath = "";
          else if (match[2]) sourceFile = normalizeCoveragePath(`${packagePath}/${match[2]}`);
          else if (match[0] === "</sourcefile>") sourceFile = "";
          else if (Number(match[5]) > 0) {
            const modified = resolveChangedLines(changedLines, sourceFile);
            const lineNumber = Number(match[3]);
            if (modified?.has(lineNumber)) { const set = hits.get(sourceFile) ?? new Set<number>(); set.add(lineNumber); hits.set(sourceFile, set); }
          }
        }
      }
    }
    const changedPaths = [...hits.keys()].sort();
    const hitLines = [...hits.values()].reduce((sum, lines) => sum + lines.size, 0);
    const evidenceId = `ev:coverage:${headSha.slice(0, 12)}:${file.path}`;
    evidence.push({ evidenceId, snapshotSha: headSha, path: file.path, evidenceKind: "COVERAGE_FILE" });
    reports.push({ id: `coverage:${file.path}`, reportPath: file.path, reportSha256: file.sha256, ...(revisionSha ? { revisionSha } : {}), revisionStatus, changedFiles: changedPaths, hitLines, evidenceIds: [evidenceId], limitation: declaredCurrent ? revisionSha && revisionSha !== headSha.toLowerCase() ? "Coverage report is declared current by .changetrace.yml even though it declares a different revision; line hits identify changed executable lines only and do not establish assertion quality or test success." : "Coverage report is declared current by .changetrace.yml; line hits identify changed executable lines only and do not establish assertion quality or test success." : revisionStatus === "STALE" ? "Coverage revision does not match the analyzed head SHA and was excluded from risk evidence." : revisionStatus === "UNKNOWN" ? "Coverage report does not declare a recognizable repository revision; line hits were not treated as current evidence." : "Matching report revision; line hits identify changed executable lines only and do not establish assertion quality or test success." });
  }
  return reports;
}

function normalizeCoveragePath(path: string): string {
  const normalized = path.replaceAll("\\", "/").replace(/^\.\//, "").replace(/^\/+/, "");
  const parts = normalized.split("/");
  if (parts.includes("..")) return "";
  const sourceIndex = parts.findIndex((part) => part === "src" || part === "source");
  return sourceIndex >= 0 ? parts.slice(sourceIndex).join("/") : parts.slice(-4).join("/");
}

function resolveChangedLines(changedLines: ReadonlyMap<string, Set<number>>, reportPath: string): Set<number> | undefined {
  if (!reportPath) return undefined;
  const matches = [...changedLines].filter(([path]) => path === reportPath || path.endsWith(`/${reportPath}`) || reportPath.endsWith(`/${path}`));
  return matches.length === 1 ? matches[0]![1] : undefined;
}
function detectTestFramework(path: string, parsed?: ParsedSourceFile): string | undefined {
  const imports = parsed?.imports.map((item) => item.source.toLowerCase()) ?? [];
  if (path.endsWith(".java")) return imports.some((item) => item.includes("junit")) ? "JUnit" : "Java test (framework not identified)";
  if (imports.some((item) => item === "vitest" || item.startsWith("vitest/"))) return "Vitest";
  if (imports.some((item) => item === "jest" || item.startsWith("@jest/"))) return "Jest";
  return "JavaScript/TypeScript test (framework not identified)";
}
function uniqueEvidence(items: EvidenceRef[]): EvidenceRef[] { return [...new Map(items.map((item) => [item.evidenceId, item])).values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)); }
function tallySeverities(findings: AnalysisReport["findings"]): Record<string, number> { return findings.reduce<Record<string, number>>((counts, finding) => { counts[finding.severity] = (counts[finding.severity] ?? 0) + 1; return counts; }, {}); }
