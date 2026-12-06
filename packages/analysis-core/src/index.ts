import { AnalysisReportSchema, type AnalysisReport, type Confidence, type EvidenceRef, type FileChange, type GraphEdge, type ImpactPath, type PullRequestMeta, type RepositoryRef } from "@changetrace/contracts";
import { TREE_SITTER_GRAMMAR_VERSIONS, TREE_SITTER_RUNTIME_VERSION, type ParsedDeclaration, type ParsedSourceFile } from "@changetrace/parser-adapters";
import { buildRepositoryBoundaryGraph, buildSourceGraph, declarationNodeId } from "./source-graph.js";
import { parseDocument } from "yaml";
export { ChangeTraceConfigSchema, validateChangeTraceConfig, type ChangeTraceConfig, type ConfigValidation } from "./config.js";

const rank: Record<Confidence, number> = { CONFIRMED: 0, PROBABLE: 1, POSSIBLE: 2, UNKNOWN: 3 };
export interface TraverseOptions { maxDepth?: number; maxPathsPerSeed?: number; includePossible?: boolean; }
export interface ImpactTraversalResult { paths: ImpactPath[]; truncated: boolean; }

/** Reverse impact follows incoming dependency edges: consumer -> provider. */
export function traceReverseImpact(seedIds: readonly string[], edges: readonly GraphEdge[], options: TraverseOptions = {}): ImpactPath[] {
  return traceReverseImpactDetailed(seedIds, edges, options).paths;
}

export function traceReverseImpactDetailed(seedIds: readonly string[], edges: readonly GraphEdge[], options: TraverseOptions = {}): ImpactTraversalResult {
  const maxDepth = Math.max(1, Math.floor(options.maxDepth ?? 5));
  const maxPaths = Math.max(1, Math.floor(options.maxPathsPerSeed ?? 100));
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
  let truncated = false;
  for (const seedNodeId of [...new Set(seedIds)].sort()) {
    const queue: Array<{ nodeId: string; edgeIds: string[]; confidence: Confidence; visited: Set<string> }> = [{ nodeId: seedNodeId, edgeIds: [], confidence: "CONFIRMED", visited: new Set([seedNodeId]) }];
    let count = 0;
    while (queue.length && count < maxPaths) {
      const current = queue.shift()!;
      if (current.edgeIds.length >= maxDepth) {
        if ((incoming.get(current.nodeId) ?? []).some((edge) => !current.visited.has(edge.from))) truncated = true;
        continue;
      }
      for (const edge of incoming.get(current.nodeId) ?? []) {
        if (current.visited.has(edge.from)) continue;
        if (count >= maxPaths) { truncated = true; break; }
        const edgeIds = [...current.edgeIds, edge.id];
        const confidence = rank[edge.confidence] > rank[current.confidence] ? edge.confidence : current.confidence;
        paths.push({ id: `impact:${seedNodeId}:${edge.from}:${edgeIds.join("/")}`, seedNodeId, impactedNodeId: edge.from, edgeIds, depth: edgeIds.length, confidence });
        count++;
        queue.push({ nodeId: edge.from, edgeIds, confidence, visited: new Set([...current.visited, edge.from]) });
        if (count >= maxPaths) break;
      }
    }
    if (queue.some((current) => (incoming.get(current.nodeId) ?? []).some((edge) => !current.visited.has(edge.from)))) truncated = true;
  }
  return { paths: paths.sort((a, b) => a.depth - b.depth || a.seedNodeId.localeCompare(b.seedNodeId) || a.impactedNodeId.localeCompare(b.impactedNodeId) || a.id.localeCompare(b.id)), truncated };
}

export interface RiskInputs { highBreakingContracts?: number; probableBreakingContracts?: number; confirmedConsumers?: number; probableConsumers?: number; deepPaths?: number; servicesWithoutTests?: number; servicesWithCandidates?: number; configChanges?: number; unsupportedIntersecting?: number; parserErrorsOnChanges?: number; verifiedCoverageHits?: number; insufficientEvidence?: boolean; }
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
  operation: string; operationId?: string; schema: string; evidenceIds: string[]; consumerNodeIds: string[]; consumerConfidence: Confidence; limitations: string[];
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
      const beforeResponses = asObject(beforeOperation.responses), afterResponses = asObject(afterOperation.responses);
      const responseCodes = Object.keys(beforeResponses).filter((code) => /^\d{3}$/.test(code)).sort();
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
  for (const document of [base, head]) for (const [route, rawPath] of Object.entries(asObject(document.paths))) {
    for (const [method, rawOperation] of Object.entries(asObject(rawPath))) {
      const operationId = asObject(rawOperation).operationId;
      if (HTTP_METHODS.has(method.toLowerCase()) && typeof operationId === "string" && operationId.trim()) operationIds.set(`${method.toUpperCase()} ${route}`, operationId.trim());
    }
  }
  for (const finding of unique.values()) {
    const operationId = operationIds.get(finding.operation);
    if (operationId) finding.operationId = operationId;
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
    const oldType = schemaType(oldProperty), newType = schemaType(newProperty);
    if (oldType && newType && oldType !== newType) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-PROPERTY-TYPE-NARROWED", "HIGH", "CONFIRMED", operation, `${route}.request.${property} (${oldType} → ${newType})`, path, baseSha, headSha, `request:${property}:type`));
    const oldEnum = asArray(oldProperty.enum), newEnum = asArray(newProperty.enum);
    if (oldEnum.length && newEnum.length && oldEnum.some((item) => !newEnum.some((candidate) => JSON.stringify(candidate) === JSON.stringify(item)))) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-ENUM-VALUE-REMOVED", "HIGH", "CONFIRMED", operation, `${route}.request.${property} enum`, path, baseSha, headSha, `request:${property}:enum`));
    if (isNullable(oldProperty) && !isNullable(newProperty)) findings.push(makeOpenApiFinding("OPENAPI-REQUEST-NULLABILITY-NARROWED", "HIGH", "CONFIRMED", operation, `${route}.request.${property} no longer accepts null`, path, baseSha, headSha, `request:${property}:nullable`));
  }
}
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
  return { id: `openapi:${ruleId}:${safeKey}`, ruleId, severity, confidence, operation, schema, evidenceIds: [`evidence:${baseSha}:${path}:${safeKey}:base`, `evidence:${headSha}:${path}:${safeKey}:head`], consumerNodeIds: [], consumerConfidence: "UNKNOWN", limitations: [] };
}

export interface SnapshotFileInput { path: string; bytes: Uint8Array; sha256: string; }
export interface SnapshotInput { sha: string; files: readonly SnapshotFileInput[]; skipped: readonly { path: string; reason: string }[]; stats: { compressedBytes: number; entries: number; expandedBytes: number; selectedBytes: number; selectedFiles: number }; }
export interface ChangedFileInput { filename: string; status: string; additions: number; deletions: number; changes: number; patch?: string; previous_filename?: string; }
export interface SnapshotAnalysisInput { repository: RepositoryRef; pullRequest: PullRequestMeta; changedFiles: readonly ChangedFileInput[]; base: SnapshotInput; head: SnapshotInput; parsedBase?: readonly ParsedSourceFile[]; parsedHead?: readonly ParsedSourceFile[]; generatedAt?: string; engineVersion?: string; maxImpactDepth?: number; sourceKind?: "github" | "local"; }

/** Produces a report only from immutable snapshots and explicitly records parser and graph coverage. */
export function analyzeSnapshots(input: SnapshotAnalysisInput): AnalysisReport {
  const startedAt = performance.now();
  const parsedBase = input.parsedBase ?? [], parsedHead = input.parsedHead ?? [];
  const parsedBaseByPath = new Map(parsedBase.map((file) => [file.path, file]));
  const parsedHeadByPath = new Map(parsedHead.map((file) => [file.path, file]));
  const parsedAnyByPath = new Map([...parsedBaseByPath, ...parsedHeadByPath]);
  const baseFiles = new Map(input.base.files.map((file) => [file.path, file]));
  const headFiles = new Map(input.head.files.map((file) => [file.path, file]));
  const metadataByPath = new Map(input.changedFiles.map((file) => [file.filename, file]));
  const renamedOldPaths = new Set(input.changedFiles.filter((file) => file.status.toLowerCase() === "renamed" && file.previous_filename).map((file) => file.previous_filename!));
  const paths = new Set<string>([...metadataByPath.keys(), ...baseFiles.keys(), ...headFiles.keys()]);
  const changes: FileChange[] = [];
  const changedPaths = new Set<string>();
  for (const path of [...paths].sort()) {
    if (renamedOldPaths.has(path) && !metadataByPath.has(path)) continue;
    const before = baseFiles.get(path), after = headFiles.get(path), metadata = metadataByPath.get(path);
    if (!metadata && before?.sha256 === after?.sha256) continue;
    if (!metadata && Boolean(before) === Boolean(after) && before?.sha256 === after?.sha256) continue;
    const status = metadata?.status.toLowerCase();
    const kind: FileChange["status"] = status === "added" || (!before && after) ? "ADDED" : status === "removed" || (!after && before) ? "DELETED" : status === "renamed" ? "RENAMED" : metadata || before?.sha256 !== after?.sha256 ? "MODIFIED" : "UNSUPPORTED";
    const category = classifyChangePath(path);
    const parsed = parsedHeadByPath.get(path) ?? parsedBaseByPath.get(path);
    const limitations = category === "SOURCE" && (!parsed || parsed.diagnostics.length > 0) ? ["Syntax parsing was unavailable or incomplete for this changed source file."] : category === "CONTRACT" ? [] : category === "MIGRATION" ? ["Database migration semantics are deferred; manual compatibility review is required."] : [];
    changes.push({ id: `change:${path}`, status: kind, ...(kind === "DELETED" ? { oldPath: path } : { newPath: path }), ...(kind === "RENAMED" && metadata?.previous_filename ? { oldPath: metadata.previous_filename, newPath: path } : {}), additions: metadata?.additions ?? 0, deletions: metadata?.deletions ?? 0, patchAvailable: typeof metadata?.patch === "string", isGenerated: false, category, symbolChanges: [], limitations });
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
      continue;
    }
    const previous = beforeRequired ? beforeParsed?.declarations ?? [] : [];
    const current = afterRequired ? afterParsed?.declarations ?? [] : [];
    change.symbolChanges = compareParsedDeclarations(previous, current);
  }
  const evidence: EvidenceRef[] = [];
  const contracts: AnalysisReport["contracts"] = [];
  const contractFindings: OpenApiFinding[] = [];
  for (const path of [...changedPaths].filter((item) => classifyChangePath(item) === "CONTRACT").sort()) {
    const before = baseFiles.get(path), after = headFiles.get(path);
    if (!before || !after) continue;
    const beforeText = new TextDecoder("utf-8", { fatal: false }).decode(before.bytes), afterText = new TextDecoder("utf-8", { fatal: false }).decode(after.bytes);
    if (!/openapi\s*[:"']\s*3\.[01]/i.test(beforeText) || !/openapi\s*[:"']\s*3\.[01]/i.test(afterText)) continue;
    const compared = compareOpenApi(beforeText, afterText, path, input.base.sha, input.head.sha);
    for (const originalFinding of compared.findings) {
      const { finding, evidence: consumerEvidence } = mapContractConsumers(originalFinding, parsedHead, path, input.head.sha);
      contractFindings.push(finding);
      contracts.push({ id: finding.id, ruleId: finding.ruleId, severity: finding.severity, confidence: finding.confidence, operation: finding.operation, schema: finding.schema, evidenceIds: finding.evidenceIds, consumerNodeIds: finding.consumerNodeIds, consumerConfidence: finding.consumerConfidence, limitations: finding.limitations });
      evidence.push(...consumerEvidence);
      evidence.push({ evidenceId: finding.evidenceIds[0]!, snapshotSha: input.base.sha, path, evidenceKind: "OPENAPI" }, { evidenceId: finding.evidenceIds[1]!, snapshotSha: input.head.sha, path, evidenceKind: "OPENAPI" });
    }
  }
  const changedSourcePaths = [...changedPaths].filter((path) => classifyChangePath(path) === "SOURCE");
  const sourceGraph = buildSourceGraph(parsedBase, parsedHead, changedPaths);
  const boundaryGraph = buildRepositoryBoundaryGraph(input.base, input.head, changedPaths);
  evidence.push(...sourceGraph.evidence);
  evidence.push(...boundaryGraph.evidence);
  const contractConsumerPaths = [...new Set(contractFindings.flatMap((finding) => finding.consumerNodeIds.map(sourcePathFromNodeId).filter((path): path is string => Boolean(path))))].sort();
  const verificationScopePaths = [...new Set([...changedSourcePaths, ...contractConsumerPaths])].sort();
  const testDiscovery = discoverTests(verificationScopePaths, input.head.files, parsedHead, sourceGraph.edges, input.head.sha, evidence);
  const candidateTests = testDiscovery.candidates;
  const coverageEvidence = collectCoverageEvidence(input.head.files, input.head.sha, input.changedFiles, evidence);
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
      contractEdges.push({ id: `contract-consumer:${consumerNodeId}->${operationNodeId}`, from: consumerNodeId, to: operationNodeId, type: "CONSUMES", confidence: finding.consumerConfidence, detector: finding.consumerConfidence === "CONFIRMED" ? "openapi-operationId-client-reference" : "contract-path-name-heuristic", ruleVersion: "1.0", evidence: consumerEvidence, ...(finding.consumerConfidence === "POSSIBLE" ? { limitations: ["Name/path similarity only; API usage was not confirmed."] } : {}) });
    }
  }
  const graphNodes = [...graphNodeById.values()].sort((a, b) => a.id.localeCompare(b.id));
  // Keep baseline edges/evidence for comparison, but only current head relationships drive present-day impact paths.
  const headImpactGraph = buildSourceGraph([], parsedHead, changedPaths);
  const impactSeeds = [...changes.map((change) => `FILE:${change.newPath ?? change.oldPath}`), ...contractFindings.map(openApiOperationNodeId)];
  const impactTraversal = traceReverseImpactDetailed(impactSeeds, [...headImpactGraph.edges, ...contractEdges], { maxDepth: input.maxImpactDepth ?? 5, includePossible: true });
  const impactPaths = impactTraversal.paths;
  const graphEdges = [...sourceGraph.edges, ...boundaryGraph.edges, ...testEdges, ...contractEdges].sort((a, b) => a.id.localeCompare(b.id));
  const dependencyPaths = impactPaths.filter((path) => !path.edgeIds.some((edgeId) => graphEdges.find((edge) => edge.id === edgeId)?.type === "TESTS"));
  const impactedNodeIds = [...new Set(impactPaths.map((path) => path.impactedNodeId))].sort();
  const findings: AnalysisReport["findings"] = contractFindings.map((finding) => {
    const consumerPaths = new Set(finding.consumerNodeIds.map(sourcePathFromNodeId).filter((path): path is string => Boolean(path)));
    const linkedTests = candidateTests.filter((candidate) => (testDiscovery.targetsByTestPath.get(candidate.path) ?? []).some((path) => consumerPaths.has(path)));
    return {
      id: finding.id, ruleId: finding.ruleId, severity: finding.severity, confidence: finding.confidence,
      title: finding.ruleId.replaceAll("-", " ").toLowerCase(), explanation: `${finding.operation}: ${finding.schema} changed between the actual base and head snapshots. Consumer association confidence is ${finding.consumerConfidence.toLowerCase()}.`,
      impactedNodeIds: finding.consumerNodeIds, changedNodeIds: [`FILE:${changes.find((change) => change.category === "CONTRACT")?.newPath ?? "contract"}`, openApiOperationNodeId(finding)], evidenceIds: finding.evidenceIds,
      impactPathIds: impactPaths.filter((path) => path.seedNodeId === openApiOperationNodeId(finding) && finding.consumerNodeIds.includes(path.impactedNodeId)).map((path) => path.id), relatedContractIds: [finding.id], candidateTestIds: linkedTests.map((candidate) => candidate.id), recommendedActions: ["Review the API compatibility change and update or preserve a contract compatibility strategy."], scoreContribution: finding.severity === "HIGH" ? 25 : 8, limitations: finding.limitations
    };
  });
  for (const change of changes.filter((item) => item.category === "MIGRATION" || item.category === "CONFIG")) findings.push({
    id: `finding:${change.id}`, ruleId: change.category === "MIGRATION" ? "DATABASE_MIGRATION_CHANGED" : "CONFIGURATION_CHANGED", severity: "MEDIUM", confidence: "CONFIRMED", title: change.category === "MIGRATION" ? "Database migration changed" : "Configuration changed", explanation: `The pull request changes ${change.newPath ?? change.oldPath}. Review compatibility and deployment effects manually.`, impactedNodeIds: [], changedNodeIds: [`FILE:${change.newPath ?? change.oldPath}`], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Review the change and run the repository's normal verification in your own CI."], scoreContribution: 5, limitations: change.limitations
  });
  const unparsedChangedSources = changedSourcePaths.filter((path) => { const parsed = parsedHeadByPath.get(path) ?? parsedBaseByPath.get(path); return !parsed || parsed.diagnostics.length > 0; });
  for (const path of unparsedChangedSources) findings.push({ id: `finding:parser:${path}`, ruleId: "SOURCE_PARSER_INCOMPLETE", severity: "UNKNOWN", confidence: "UNKNOWN", title: "Changed source parsing is incomplete", explanation: `${path} is present in the immutable snapshots, but the syntax parser did not produce a clean syntax tree for this changed file.`, impactedNodeIds: [], changedNodeIds: [`FILE:${path}`], evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Review this file and its dependents manually; no unparsed syntax has been used to claim impact."], scoreContribution: 0, limitations: ["Parser diagnostics or unsupported source decoding limit coverage."] });
  if (changedSourcePaths.length && dependencyPaths.length === 0) findings.push({ id: "finding:source-impact-unknown", ruleId: "SOURCE_IMPACT_NOT_RESOLVED", severity: "UNKNOWN", confidence: "UNKNOWN", title: "No source dependents were resolved", explanation: "The indexed syntax contains no supported incoming local import path to the changed source files. This does not establish that the files have no consumers.", impactedNodeIds: [], changedNodeIds: changedSourcePaths.map((path) => `FILE:${path}`), evidenceIds: [], impactPathIds: [], relatedContractIds: [], candidateTestIds: [], recommendedActions: ["Review framework wiring, dynamic imports, generated code, and external consumers outside the supported static index."], scoreContribution: 0, limitations: ["Only unique in-repository static imports are linked in this analysis."] });
  const pathsWithCandidateTests = new Set([...testDiscovery.targetsByTestPath.values()].flatMap((paths) => paths));
  const gaps = verificationScopePaths.filter((path) => !pathsWithCandidateTests.has(path)).map((path) => ({ id: `gap:${path}`, nodeId: `FILE:${path}`, message: `No matching test found in the indexed scope for ${path}. This is not proof that no test exists outside the indexed snapshot.`, evidenceIds: [] }));
  const parserErrorCount = [...parsedBase, ...parsedHead].reduce((count, file) => count + file.diagnostics.length, 0);
  const unsupportedFiles = unparsedChangedSources.length + changes.filter((item) => item.category === "OTHER").length;
  const impactedConfirmed = new Set([...dependencyPaths.filter((path) => path.confidence === "CONFIRMED").map((path) => path.impactedNodeId), ...contractFindings.filter((finding) => finding.consumerConfidence === "CONFIRMED").flatMap((finding) => finding.consumerNodeIds)]);
  const impactedProbable = new Set([...dependencyPaths.filter((path) => path.confidence === "PROBABLE").map((path) => path.impactedNodeId), ...contractFindings.filter((finding) => finding.consumerConfidence === "POSSIBLE" || finding.consumerConfidence === "PROBABLE").flatMap((finding) => finding.consumerNodeIds)]);
  const verifiedCoverageHits = coverageEvidence.filter((report) => report.revisionStatus === "CURRENT").reduce((sum, report) => sum + report.hitLines, 0);
  const risk = calculateRisk({ highBreakingContracts: contractFindings.filter((item) => item.severity === "HIGH" && item.confidence === "CONFIRMED").length, probableBreakingContracts: contractFindings.filter((item) => item.severity === "HIGH" && item.confidence === "PROBABLE").length, confirmedConsumers: impactedConfirmed.size, probableConsumers: impactedProbable.size, deepPaths: dependencyPaths.filter((path) => path.depth > 2).length, servicesWithoutTests: new Set(gaps.map((gap) => serviceRoot(gap.nodeId.replace(/^FILE:/, ""))).values()).size, servicesWithCandidates: new Set([...testDiscovery.targetsByTestPath.values()].flat().map(serviceRoot)).size, configChanges: changes.filter((item) => item.category === "CONFIG" || item.category === "MIGRATION").length, unsupportedIntersecting: unsupportedFiles, parserErrorsOnChanges: unparsedChangedSources.length, verifiedCoverageHits, insufficientEvidence: unsupportedFiles > 0 || unparsedChangedSources.length > 0 || (changedSourcePaths.length > 0 && dependencyPaths.length === 0) || input.base.files.length === 0 || input.head.files.length === 0 });
  const supportedLanguages = [...new Set([...parsedBase, ...parsedHead].filter((file) => file.diagnostics.length === 0).map((file) => file.language === "tsx" ? "typescript" : file.language === "javascript" ? "javascript" : file.language))].sort();
  const limitations = [input.sourceKind === "local" ? "The report was derived from immutable local Git objects; uncommitted working-tree changes are excluded." : "The report was derived from the actual downloaded base/head snapshots.", "Tree-sitter extracts syntax and unique local import links; it does not resolve compiler, framework, runtime, reflection, DI, or external-package behavior.", "Candidate tests are associated by direct import or path/name convention only; associations do not establish test execution or assertions.", "AsyncAPI and database migration semantics are not analyzed."];
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const report: AnalysisReport = {
    schemaVersion: "1.0", reportId: `ct-${input.repository.owner}-${input.repository.name}-pr${input.pullRequest.number}-${input.pullRequest.headSha.slice(0, 10)}`, generatedAt,
    engine: { version: input.engineVersion ?? "0.1.0", parserVersions: { "web-tree-sitter": TREE_SITTER_RUNTIME_VERSION, ...TREE_SITTER_GRAMMAR_VERSIONS }, ruleSetVersion: "1.0" },
    repository: { host: input.repository.host, owner: input.repository.owner, name: input.repository.name, url: input.repository.canonicalUrl, visibility: input.repository.host === "local" ? "local" : "public" },
    pullRequest: { number: input.pullRequest.number, title: input.pullRequest.title, url: input.pullRequest.htmlUrl, state: input.pullRequest.state, draft: input.pullRequest.draft, merged: input.pullRequest.merged, baseSha: input.base.sha, headSha: input.head.sha, baseRef: input.pullRequest.baseRef, headRef: input.pullRequest.headRef },
    completeness: { status: risk.recommendation === "INSUFFICIENT_EVIDENCE" ? "INSUFFICIENT" : "PARTIAL", supportedLanguages, unsupportedFiles, ignoredFiles: input.base.skipped.length + input.head.skipped.length, parserErrors: parserErrorCount, truncations: impactTraversal.truncated ? ["Reverse impact paths were truncated by the configured depth or path bound."] : [], limitations: [...limitations, ...input.base.skipped.slice(0, 20).map((item) => `${item.path}: ${item.reason}`), ...input.head.skipped.slice(0, 20).map((item) => `${item.path}: ${item.reason}`)] },
    summary: { changedFiles: changes.length, changedSymbols: changes.reduce((sum, change) => sum + change.symbolChanges.length, 0), impactedServices: 0, impactedNodes: impactedNodeIds.length, contractsChanged: contracts.length, candidateTests: candidateTests.length, findingsBySeverity: tallySeverities(findings) },
    changes: changes.sort((a, b) => (a.newPath ?? a.oldPath ?? "").localeCompare(b.newPath ?? b.oldPath ?? "")), evidence: uniqueEvidence(evidence),
    graph: { nodes: graphNodes, edges: graphEdges, impactPaths }, contracts, candidateTests, coverageEvidence, verificationGaps: gaps, findings: findings.sort((a, b) => a.severity.localeCompare(b.severity) || a.id.localeCompare(b.id)), risk,
    diagnostics: { durationsMs: { analysis: Math.max(0, performance.now() - startedAt) }, counters: { baseFiles: input.base.files.length, headFiles: input.head.files.length, changedFiles: changes.length, changedSymbols: changes.reduce((sum, change) => sum + change.symbolChanges.length, 0), parsedFiles: parsedAnyByPath.size, parserErrors: parserErrorCount, graphNodes: graphNodes.length, graphEdges: graphEdges.length, impactPaths: impactPaths.length, unresolvedLocalImports: sourceGraph.unresolvedLocalImports, downloadedBytes: input.base.stats.compressedBytes + input.head.stats.compressedBytes }, warnings: [...(sourceGraph.unresolvedLocalImports ? [`${sourceGraph.unresolvedLocalImports} local imports were unresolved within the indexed files.`] : []), ...(impactTraversal.truncated ? ["Reverse impact results are incomplete because a graph traversal bound was reached."] : [])] }
  };
  return AnalysisReportSchema.parse(report);
}

function mapContractConsumers(finding: OpenApiFinding, parsedHead: readonly ParsedSourceFile[], specPath: string, sha: string): { finding: OpenApiFinding; evidence: EvidenceRef[] } {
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
    return { finding: { ...finding, consumerNodeIds, consumerConfidence: "CONFIRMED", evidenceIds: [...finding.evidenceIds, ...consumerEvidence.map((item) => item.evidenceId)], limitations: finding.limitations }, evidence: consumerEvidence };
  }
  const tokens = new Set(`${specPath} ${finding.operation}`.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length >= 4 && !["openapi", "swagger", "https", "http", "get", "post", "put", "delete", "patch", "head", "options", "trace"].includes(token)));
  const candidates = parsedHead.filter((source) => [...tokens].some((token) => source.path.toLowerCase().split(/[^a-z0-9]+/).includes(token))).map((source) => source.path).sort();
  if (!candidates.length) return { finding: { ...finding, limitations: [...finding.limitations, "No consumer was confirmed in the indexed supported scope."] }, evidence: [] };
  const consumerEvidence = candidates.map((candidate) => ({ evidenceId: `ev:${sha.slice(0, 12)}:${candidate}:contract-name-heuristic`, snapshotSha: sha, path: candidate, evidenceKind: "HEURISTIC" as const }));
  return { finding: { ...finding, consumerNodeIds: candidates.map((candidate) => `FILE:${candidate}`), consumerConfidence: "POSSIBLE", evidenceIds: [...finding.evidenceIds, ...consumerEvidence.map((item) => item.evidenceId)], limitations: [...finding.limitations, "Possible consumer candidates are based only on source/spec path-name similarity; API usage was not confirmed."] }, evidence: consumerEvidence };
}

function compareParsedDeclarations(before: readonly ParsedDeclaration[], after: readonly ParsedDeclaration[]): FileChange["symbolChanges"] {
  const logicalKey = (item: ParsedDeclaration) => `${item.kind}:${item.qualifiedName}`;
  const beforeGroups = groupBy(before, logicalKey), afterGroups = groupBy(after, logicalKey);
  const changes: FileChange["symbolChanges"] = [];
  for (const key of [...new Set([...beforeGroups.keys(), ...afterGroups.keys()])].sort()) {
    const oldItems = beforeGroups.get(key) ?? [], newItems = afterGroups.get(key) ?? [];
    const unmatchedNew = new Map(newItems.map((item) => [item.signature, item]));
    const unmatchedOld: ParsedDeclaration[] = [];
    for (const oldItem of oldItems) {
      if (!unmatchedNew.delete(oldItem.signature)) unmatchedOld.push(oldItem);
    }
    const remainingNew = [...unmatchedNew.values()];
    if (unmatchedOld.length === 1 && remainingNew.length === 1) {
      const item = remainingNew[0]!;
      changes.push({ id: `symbol:${key}:signature`, kind: "SIGNATURE_MODIFIED", name: item.qualifiedName, confidence: "CONFIRMED" });
      continue;
    }
    for (const item of unmatchedOld) changes.push({ id: `symbol:${key}:removed:${item.signature}`, kind: "REMOVED", name: item.qualifiedName, confidence: "CONFIRMED" });
    for (const item of remainingNew) changes.push({ id: `symbol:${key}:added:${item.signature}`, kind: "ADDED", name: item.qualifiedName, confidence: "CONFIRMED" });
  }
  return changes.sort((a, b) => a.id.localeCompare(b.id));
}
function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> { const groups = new Map<string, T[]>(); for (const item of items) { const k = key(item), group = groups.get(k) ?? []; group.push(item); groups.set(k, group); } return groups; }

function classifyChangePath(path: string): FileChange["category"] {
  if (/\.(?:ya?ml|json)$/i.test(path) && (/(?:openapi|swagger|api[-.]?spec)/i.test(path) || /(?:openapi|swagger)/i.test(path))) return "CONTRACT";
  if (/(?:^|\/)(?:db\/migration|migrations?\/)|(?:^|\/)V\d+[^/]*__[^/]*\.sql$/i.test(path) || /\.sql$/i.test(path)) return "MIGRATION";
  if (/(?:^|\/)(?:src\/test|__tests__\/)|\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(path)) return "TEST";
  if (/\.(?:java|ts|tsx|js|jsx|mjs|cjs)$/i.test(path)) return "SOURCE";
  if (/(?:pom\.xml|gradle|package\.json|pnpm-workspace\.yaml|docker-compose|\.changetrace\.ya?ml|CODEOWNERS|\.github\/workflows)/i.test(path)) return "CONFIG";
  if (/\.(?:md|rst|txt)$/i.test(path)) return "DOC";
  return "OTHER";
}
function fileStem(path: string): string { return path.split("/").at(-1)?.replace(/\.(?:test|spec)\.[^.]+$|\.[^.]+$/i, "") ?? path; }
function serviceRoot(path: string): string { const parts = path.split("/"); return ["services", "apps", "packages"].includes(parts[0] ?? "") ? parts.slice(0, 2).join("/") : parts.slice(0, -1).join("/"); }
function sourcePathFromNodeId(nodeId: string): string | undefined { const colon = nodeId.indexOf(":"); const hash = nodeId.indexOf("#", colon + 1); return colon >= 0 && hash > colon ? nodeId.slice(colon + 1, hash) : nodeId.startsWith("FILE:") ? nodeId.slice("FILE:".length) : undefined; }
function openApiOperationNodeId(finding: OpenApiFinding): string { return `API_OPERATION:${finding.operation}`; }
function discoverTests(changedPaths: readonly string[], headFiles: readonly SnapshotFileInput[], parsedHead: readonly ParsedSourceFile[], graphEdges: readonly GraphEdge[], sha: string, evidence: EvidenceRef[]): { candidates: AnalysisReport["candidateTests"]; targetsByTestPath: Map<string, string[]> } {
  const testFiles = headFiles.filter((file) => /(?:Test|Tests|IT)\.java$|(?:Test|Tests|IT)\.[jt]sx?$|\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\//i.test(file.path));
  const candidates = new Map<string, AnalysisReport["candidateTests"][number]>();
  const parsedByPath = new Map(parsedHead.map((source) => [source.path, source]));
  const changed = new Set(changedPaths);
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

/** Reads only bounded LCOV/JaCoCo artifacts from the immutable head snapshot. Runtime hits count only for an exact head-SHA match. */
function collectCoverageEvidence(headFiles: readonly SnapshotFileInput[], headSha: string, changedFiles: readonly ChangedFileInput[], evidence: EvidenceRef[]): AnalysisReport["coverageEvidence"] {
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
    const revisionStatus: "CURRENT" | "STALE" | "UNKNOWN" = !revisionSha ? "UNKNOWN" : revisionSha === headSha.toLowerCase() ? "CURRENT" : "STALE";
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
    reports.push({ id: `coverage:${file.path}`, reportPath: file.path, reportSha256: file.sha256, ...(revisionSha ? { revisionSha } : {}), revisionStatus, changedFiles: changedPaths, hitLines, evidenceIds: [evidenceId], limitation: revisionStatus === "STALE" ? "Coverage revision does not match the analyzed head SHA and was excluded from risk evidence." : revisionStatus === "UNKNOWN" ? "Coverage report does not declare a recognizable repository revision; line hits were not treated as current evidence." : "Matching report revision; line hits identify changed executable lines only and do not establish assertion quality or test success." });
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
