import type { EvidenceRef, GraphEdge, GraphNode } from "@changetrace/contracts";
import type { ParsedDeclaration, ParsedSourceFile } from "@changetrace/parser-adapters";
import { parseDocument } from "yaml";
import { validateChangeTraceConfig } from "./config.js";

export interface SourceGraphResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  evidence: EvidenceRef[];
  declarationsByPath: Map<string, ParsedDeclaration[]>;
  unresolvedLocalImports: number;
}
export interface SnapshotInventory { sha: string; files: readonly { path: string; bytes: Uint8Array; sha256: string }[]; }
export interface BoundaryGraphResult { nodes: GraphNode[]; edges: GraphEdge[]; evidence: EvidenceRef[]; warnings: string[]; }
/** Explicit caller-supplied configuration (CLI/Action `--config`); overrides the snapshot copy for boundary detection. */
export interface RepositoryConfigOverride { text: string; source: string; }
export interface TsconfigPathAlias { pattern: string; targets: readonly string[]; scopeDir: string; }
export interface ResolverHints { aliases: readonly TsconfigPathAlias[]; }
interface ImportResolution { paths: string[]; aliasMatched: boolean; }
interface DeclarationCandidate { path: string; declaration: ParsedDeclaration; }

/** Builds a deterministic union graph while resolving each immutable revision against itself. */
export function buildSourceGraph(base: readonly ParsedSourceFile[], head: readonly ParsedSourceFile[], changedPaths: ReadonlySet<string>, hintsBySnapshot: ReadonlyMap<string, ResolverHints> = new Map()): SourceGraphResult {
  const nodes = new Map<string, GraphNode>(), edges = new Map<string, GraphEdge>(), evidence = new Map<string, EvidenceRef>();
  const declarationsByPath = new Map<string, ParsedDeclaration[]>();
  let unresolvedLocalImports = 0;
  for (const snapshot of [base, head]) {
    const sources = new Map(snapshot.map((source) => [source.path, source]));
    const emptyHints: ResolverHints = { aliases: [] };
    for (const source of [...sources.values()].sort((a, b) => a.path.localeCompare(b.path))) {
      const fileId = `FILE:${source.path}`;
      nodes.set(fileId, { id: fileId, type: "FILE", label: source.path.split("/").at(-1) ?? source.path, path: source.path, changed: changedPaths.has(source.path) });
      declarationsByPath.set(source.path, source.declarations);
      for (const declaration of source.declarations) {
        const nodeId = declarationNodeId(source.path, declaration);
        nodes.set(nodeId, { id: nodeId, type: declaration.kind, label: declaration.name, path: source.path, changed: changedPaths.has(source.path) });
        const item = makeEvidence(source, declaration, "AST_DECLARATION");
        evidence.set(item.evidenceId, item);
        addEdge(edges, { id: `contains:${fileId}:${nodeId}`, from: fileId, to: nodeId, type: "CONTAINS", confidence: "CONFIRMED", detector: "tree-sitter-declaration", ruleVersion: "1.0", evidence: [item] });
      }
    }
    for (const source of [...sources.values()].sort((a, b) => a.path.localeCompare(b.path))) {
      const hints = hintsBySnapshot.get(source.snapshotSha) ?? emptyHints;
      for (const item of source.imports) {
        if (item.dynamic || !item.source) continue;
        const resolution = resolveImport(source, item.source, sources, hints);
        if (resolution.paths.length !== 1) {
          if (item.source.startsWith(".")) unresolvedLocalImports++;
          if (item.source.startsWith(".") || resolution.aliasMatched) {
            recordUnresolved(nodes, edges, evidence, source, `FILE:${source.path}`, item.startLine, item.startColumn, "IMPORT", resolution.paths.length, "AST_IMPORT", resolution.aliasMatched ? `tsconfig paths alias matched "${item.source}" but ${resolution.paths.length === 0 ? "no indexed file resolved" : `${resolution.paths.length} indexed files resolved`}; the destination remains unresolved.` : undefined);
          }
          continue;
        }
        const from = `FILE:${source.path}`, to = `FILE:${resolution.paths[0]}`;
        const itemEvidence: EvidenceRef = { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${item.startLine}:${item.startColumn}:import`, snapshotSha: source.snapshotSha, path: source.path, startLine: item.startLine, startColumn: item.startColumn, endLine: item.endLine, endColumn: item.endColumn, evidenceKind: "AST_IMPORT" };
        evidence.set(itemEvidence.evidenceId, itemEvidence);
        const detector = source.language === "java" ? "tree-sitter-java-import" : resolution.aliasMatched ? "tree-sitter-tsconfig-path-import" : "tree-sitter-local-import";
        addEdge(edges, { id: `import:${from}->${to}`, from, to, type: "IMPORTS", confidence: "CONFIRMED", detector, ruleVersion: "1.0", evidence: [itemEvidence], ...(item.staticImport ? { limitations: ["Java static import resolved to the declaring type's file; the imported member itself is not resolved separately."] } : {}) });
      }
      for (const reference of source.references.filter((item) => item.kind === "EXTENDS" || item.kind === "IMPLEMENTS")) {
        const simpleName = reference.name.replace(/<.*$/, "").split(".").at(-1) ?? reference.name;
        const owner = source.declarations.find((item) => item.qualifiedName === reference.ownerQualifiedName && ["CLASS", "INTERFACE", "ENUM", "RECORD"].includes(item.kind));
        if (!owner) continue;
        const ownerId = declarationNodeId(source.path, owner);
        const candidates = new Map<string, DeclarationCandidate>();
        const classKinds = new Set(["CLASS", "INTERFACE", "ENUM", "RECORD"]);
        const fullyQualified = reference.name.replace(/<.*$/, "");
        if (fullyQualified.includes(".")) {
          for (const candidateSource of sources.values()) for (const declaration of candidateSource.declarations) if (declaration.qualifiedName === fullyQualified) candidates.set(declarationNodeId(candidateSource.path, declaration), { path: candidateSource.path, declaration });
        } else if (source.packageName) {
          for (const candidateSource of sources.values()) for (const declaration of candidateSource.declarations) if (declaration.qualifiedName === `${source.packageName}.${simpleName}`) candidates.set(declarationNodeId(candidateSource.path, declaration), { path: candidateSource.path, declaration });
        }
        for (const imported of source.imports.filter((candidate) => !candidate.dynamic && candidate.bindings.includes(simpleName))) {
          for (const targetPath of resolveImport(source, imported.source, sources, hints).paths) {
            for (const [nodeId, candidate] of collectExportedDeclarations(sources, targetPath, simpleName, classKinds, false, hints)) candidates.set(nodeId, candidate);
          }
        }
        if (candidates.size !== 1) {
          recordUnresolved(nodes, edges, evidence, source, ownerId, reference.startLine, reference.startColumn, reference.kind, candidates.size, "AST_DECLARATION");
          continue;
        }
        const target = [...candidates.values()][0]!;
        const itemEvidence: EvidenceRef = { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${reference.startLine}:${reference.startColumn}:${reference.kind.toLowerCase()}`, snapshotSha: source.snapshotSha, path: source.path, startLine: reference.startLine, startColumn: reference.startColumn, endLine: reference.endLine, endColumn: reference.endColumn, evidenceKind: "AST_DECLARATION" };
        evidence.set(itemEvidence.evidenceId, itemEvidence);
        addEdge(edges, { id: `${reference.kind.toLowerCase()}:${ownerId}->${declarationNodeId(target.path, target.declaration)}`, from: ownerId, to: declarationNodeId(target.path, target.declaration), type: reference.kind, confidence: "CONFIRMED", detector: "tree-sitter-inheritance-resolution", ruleVersion: "1.0", evidence: [itemEvidence] });
      }
      for (const reference of source.references.filter((item) => item.kind === "CALLS")) {
        const callableKinds = new Set(["METHOD", "FUNCTION", "CONSTRUCTOR"]);
        const enclosing = source.declarations.filter((item) => callableKinds.has(item.kind) && item.startLine <= reference.startLine && item.endLine >= reference.endLine && (!reference.ownerQualifiedName || item.qualifiedName === reference.ownerQualifiedName || item.qualifiedName.startsWith(`${reference.ownerQualifiedName}.`) || reference.ownerQualifiedName.startsWith(`${item.qualifiedName}.`))).sort((a, b) => (a.endLine - a.startLine) - (b.endLine - b.startLine) || a.id.localeCompare(b.id));
        const caller = enclosing[0];
        if (reference.receiver && !["this", "super"].includes(reference.receiver)) {
          // Runtime receiver type is not statically known: record an UNKNOWN candidate-set edge instead of guessing a target (LLD 8.1 "candidate sets", FR-011, CT-025).
          const sameNameCandidates = [...sources.values()].flatMap((candidateSource) => candidateSource.declarations.filter((declaration) => declaration.name === reference.name && callableKinds.has(declaration.kind)).map((declaration) => declarationNodeId(candidateSource.path, declaration)));
          const from = caller ? declarationNodeId(source.path, caller) : `FILE:${source.path}`;
          recordUnresolved(nodes, edges, evidence, source, from, reference.startLine, reference.startColumn, "CALL", sameNameCandidates.length, "AST_CALL", `Runtime receiver \`${reference.receiver}\` has no statically resolved type in the indexed snapshots; ${sameNameCandidates.length} same-name callable declaration(s) remain the candidate set and no Confirmed call target was created.`);
          continue;
        }
        if (!caller) {
          recordUnresolved(nodes, edges, evidence, source, `FILE:${source.path}`, reference.startLine, reference.startColumn, "CALL", 0, "AST_CALL");
          continue;
        }
        const parentScope = caller.qualifiedName.includes(".") ? caller.qualifiedName.slice(0, caller.qualifiedName.lastIndexOf(".")) : "";
        const imported = source.imports.filter((item) => !item.dynamic && item.bindings.includes(reference.name));
        const candidates = new Map<string, DeclarationCandidate>();
        if (imported.length) {
          const exportedOnly = source.language !== "java";
          for (const binding of imported) for (const targetPath of resolveImport(source, binding.source, sources, hints).paths) {
            for (const [nodeId, candidate] of collectExportedDeclarations(sources, targetPath, reference.name, callableKinds, exportedOnly, hints)) candidates.set(nodeId, candidate);
          }
        } else {
          for (const declaration of source.declarations) {
            if (declaration.name !== reference.name || !callableKinds.has(declaration.kind)) continue;
            const declarationScope = declaration.qualifiedName.includes(".") ? declaration.qualifiedName.slice(0, declaration.qualifiedName.lastIndexOf(".")) : "";
            if (declaration.id === caller.id || declarationScope === parentScope) candidates.set(declarationNodeId(source.path, declaration), { path: source.path, declaration });
          }
        }
        if (candidates.size !== 1) {
          recordUnresolved(nodes, edges, evidence, source, declarationNodeId(source.path, caller), reference.startLine, reference.startColumn, "CALL", candidates.size, "AST_CALL");
          continue;
        }
        const target = [...candidates.values()][0]!;
        const callerId = declarationNodeId(source.path, caller), targetId = declarationNodeId(target.path, target.declaration);
        const itemEvidence: EvidenceRef = { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${reference.startLine}:${reference.startColumn}:call`, snapshotSha: source.snapshotSha, path: source.path, startLine: reference.startLine, startColumn: reference.startColumn, endLine: reference.endLine, endColumn: reference.endColumn, evidenceKind: "AST_CALL" };
        evidence.set(itemEvidence.evidenceId, itemEvidence);
        addEdge(edges, { id: `call:${callerId}->${targetId}`, from: callerId, to: targetId, type: "CALLS", confidence: "PROBABLE", detector: "tree-sitter-unique-local-call", ruleVersion: "1.0", evidence: [itemEvidence], limitations: ["Unique lexical name match only; overload, dynamic dispatch, and runtime resolution are not established."] });
      }
    }
  }
  return { nodes: [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id)), edges: [...edges.values()].sort((a, b) => a.id.localeCompare(b.id)), evidence: [...evidence.values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)), declarationsByPath, unresolvedLocalImports };
}

export function declarationNodeId(path: string, declaration: ParsedDeclaration): string {
  const signature = declaration.signature ? `(${declaration.signature})` : "";
  return `${declaration.kind}:${path}#${declaration.qualifiedName}${signature}`;
}

/** Adds declared boundaries in LLD §8.2 precedence order: explicit config > Maven modules > Compose declarations > directory heuristics. */
export function buildRepositoryBoundaryGraph(base: SnapshotInventory, head: SnapshotInventory, changedPaths: ReadonlySet<string>, configOverride?: RepositoryConfigOverride): BoundaryGraphResult {
  const nodes = new Map<string, GraphNode>(), edges = new Map<string, GraphEdge>(), evidence = new Map<string, EvidenceRef>(), warnings = new Set<string>();
  for (const snapshot of [base, head]) {
    const files = [...snapshot.files].sort((a, b) => a.path.localeCompare(b.path));
    for (const file of files) nodes.set(`FILE:${file.path}`, { id: `FILE:${file.path}`, type: "FILE", label: file.path.split("/").at(-1) ?? file.path, path: file.path, changed: changedPaths.has(file.path) });
    const claimedServiceIds = new Set<string>(), claimedModuleIds = new Set<string>(), claimedRoots: string[] = [];

    // 1. Explicit `.changetrace.yml` service/module mapping (user-owned repository config, highest precedence).
    // An explicit CLI/Action override replaces the snapshot copy; the evidence path stays repository-relative.
    const configFile = files.find((file) => file.path === ".changetrace.yml" || file.path === ".changetrace.yaml");
    const overrideText = configOverride && configOverride.text.length <= 64 * 1024 ? configOverride.text : undefined;
    const configText = overrideText ?? (configFile && configFile.bytes.byteLength <= 64 * 1024 ? new TextDecoder("utf-8", { fatal: false }).decode(configFile.bytes) : undefined);
    if (configText !== undefined) {
      const configPath = configFile?.path ?? ".changetrace.yml";
      const validated = validateChangeTraceConfig(configText);
      if (overrideText !== undefined) warnings.add(`Service/module boundaries used the explicit ${configOverride?.source ?? "config"} override instead of the analyzed snapshot's configuration file.`);
      if (validated.config) {
        const keyLine = (key: string): number | undefined => { const match = configText.match(new RegExp(`^[ \\t]*${escapeRegExp(key)}:[ \\t]*(?:#.*)?$`, "m")); return match?.index === undefined ? undefined : configText.slice(0, match.index).split("\n").length; };
        const addDeclared = (type: "SERVICE" | "MODULE", name: string, roots: readonly string[], detector: string, claimedIds: Set<string>) => {
          for (const root of roots) {
            const id = `${type}:${root}`;
            claimedIds.add(id);
            claimedRoots.push(root);
            if (!nodes.has(id)) nodes.set(id, { id, type, label: name, path: root, confidence: "CONFIRMED", detectionMethod: "explicit-config" });
            const line = keyLine(name);
            const item: EvidenceRef = { evidenceId: `ev:${snapshot.sha.slice(0, 12)}:${configPath}:${type.toLowerCase()}:${name}:${root}`, snapshotSha: snapshot.sha, path: configPath, ...(line === undefined ? {} : { startLine: line }), evidenceKind: "MANIFEST" };
            evidence.set(item.evidenceId, item);
            let matched = 0;
            for (const file of files) {
              if (!file.path.startsWith(`${root}/`)) continue;
              matched++;
              addEdge(edges, { id: `${detector}:${id}->FILE:${file.path}`, from: id, to: `FILE:${file.path}`, type: "CONTAINS", confidence: "CONFIRMED", detector, ruleVersion: "1.0", evidence: [item] });
            }
            if (!matched) warnings.add(`Configured ${type === "SERVICE" ? "service" : "module"} root "${root}" (${name}) matched no files in the analyzed snapshot.`);
          }
        };
        for (const [name, mapping] of Object.entries(validated.config.services ?? {}).sort(([a], [b]) => a.localeCompare(b))) addDeclared("SERVICE", name, mapping.roots ?? [], "changetrace-config-services", claimedServiceIds);
        for (const [name, mapping] of Object.entries(validated.config.modules ?? {}).sort(([a], [b]) => a.localeCompare(b))) addDeclared("MODULE", name, mapping.roots ?? [], "changetrace-config-modules", claimedModuleIds);
      } else if (validated.errors.length) warnings.add(".changetrace.yml failed schema validation; explicit service/module mappings were not applied.");
    }

    // 2. Maven multi-module declarations.
    for (const file of files) {
      if (!file.path.endsWith("pom.xml") || file.bytes.byteLength > 1024 * 1024) continue;
      const text = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes);
      const parent = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : "";
      const rootId = `MODULE:${parent || "."}`;
      const moduleMatches = [...text.matchAll(/<module>\s*([^<]+?)\s*<\/module>/g)];
      if (!moduleMatches.length) continue;
      if (!nodes.has(rootId)) nodes.set(rootId, { id: rootId, type: "MODULE", label: parent.split("/").at(-1) || "root", path: parent || ".", confidence: "CONFIRMED", detectionMethod: "maven-pom-modules" });
      for (const match of moduleMatches) {
        const raw = match[1]!.trim().replaceAll("\\", "/");
        const target = normalizeRepositoryPath(parent ? `${parent}/${raw}` : raw);
        if (!target) continue;
        const targetId = `MODULE:${target}`;
        if (claimedModuleIds.has(targetId)) continue;
        if (!nodes.has(targetId)) nodes.set(targetId, { id: targetId, type: "MODULE", label: target.split("/").at(-1)!, path: target, confidence: "CONFIRMED", detectionMethod: "maven-pom-modules" });
        const offset = match.index ?? 0;
        const line = text.slice(0, offset).split("\n").length;
        const item: EvidenceRef = { evidenceId: `ev:${snapshot.sha.slice(0, 12)}:${file.path}:${line}:maven-module`, snapshotSha: snapshot.sha, path: file.path, startLine: line, evidenceKind: "MANIFEST" };
        evidence.set(item.evidenceId, item);
        addEdge(edges, { id: `module-contains:${rootId}->${targetId}`, from: rootId, to: targetId, type: "CONTAINS", confidence: "CONFIRMED", detector: "maven-pom-modules", ruleVersion: "1.0", evidence: [item] });
        for (const child of files.filter((candidate) => candidate.path.startsWith(`${target}/`))) {
          nodes.set(`FILE:${child.path}`, { id: `FILE:${child.path}`, type: "FILE", label: child.path.split("/").at(-1) ?? child.path, path: child.path, changed: changedPaths.has(child.path) });
          addEdge(edges, { id: `module-file:${targetId}->FILE:${child.path}`, from: targetId, to: `FILE:${child.path}`, type: "CONTAINS", confidence: "CONFIRMED", detector: "maven-module-root", ruleVersion: "1.0", evidence: [item] });
        }
      }
    }

    // 3. Docker Compose service declarations (bounded YAML read; no build, image or runtime inspection).
    for (const file of files) {
      const filename = file.path.split("/").at(-1) ?? "";
      if (!COMPOSE_FILENAMES.has(filename) || file.bytes.byteLength > 256 * 1024) continue;
      const composeText = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes);
      const composeDir = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : "";
      for (const service of readComposeServices(composeText).sort((a, b) => a.name.localeCompare(b.name))) {
        const contextDir = service.context ? normalizeRepositoryPath(composeDir ? `${composeDir}/${service.context}` : service.context) : undefined;
        const id = contextDir ? `SERVICE:${contextDir}` : `SERVICE:${composeDir ? `${composeDir}/${service.name}` : service.name}`;
        if (nodes.has(id)) continue;
        claimedServiceIds.add(id);
        if (contextDir) claimedRoots.push(contextDir);
        nodes.set(id, { id, type: "SERVICE", label: service.name, path: contextDir ?? (composeDir || "."), confidence: "CONFIRMED", detectionMethod: "docker-compose" });
        const line = composeKeyLine(composeText, service.name);
        const item: EvidenceRef = { evidenceId: `ev:${snapshot.sha.slice(0, 12)}:${file.path}:compose:${service.name}`, snapshotSha: snapshot.sha, path: file.path, ...(line === undefined ? {} : { startLine: line }), evidenceKind: "MANIFEST" };
        evidence.set(item.evidenceId, item);
        if (!contextDir) continue;
        for (const candidate of files) {
          if (!candidate.path.startsWith(`${contextDir}/`)) continue;
          addEdge(edges, { id: `compose-service:${id}->FILE:${candidate.path}`, from: id, to: `FILE:${candidate.path}`, type: "CONTAINS", confidence: "PROBABLE", detector: "docker-compose-services", ruleVersion: "1.0", evidence: [item], limitations: ["File containment follows the declared compose build context; no build, image or runtime inspection was performed."] });
        }
      }
    }

    // 4. Directory conventions remain visible but yield to the declarations above.
    for (const file of files) {
      const parts = file.path.split("/");
      if (!["services", "apps", "packages"].includes(parts[0] ?? "") || parts.length <= 2) continue;
      const directory = parts.slice(0, 2).join("/"), serviceId = `SERVICE:${directory}`;
      if (claimedServiceIds.has(serviceId) || claimedRoots.some((root) => file.path.startsWith(`${root}/`))) continue;
      if (!nodes.has(serviceId)) nodes.set(serviceId, { id: serviceId, type: "SERVICE", label: parts[1]!, path: directory, confidence: "PROBABLE", detectionMethod: "directory-heuristic" });
      const item = makeFileEvidence(snapshot.sha, file.path, "HEURISTIC", `service:${directory}`);
      evidence.set(item.evidenceId, item);
      addEdge(edges, { id: `service-contains:${serviceId}->FILE:${file.path}`, from: serviceId, to: `FILE:${file.path}`, type: "CONTAINS", confidence: "PROBABLE", detector: "directory-service-convention", ruleVersion: "1.0", evidence: [item], limitations: ["Directory grouping only; this is not proof of a separately deployable service."] });
    }
  }
  return { nodes: [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id)), edges: [...edges.values()].sort((a, b) => a.id.localeCompare(b.id)), evidence: [...evidence.values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)), warnings: [...warnings].sort() };
}

const COMPOSE_FILENAMES = new Set(["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"]);

/** Reads only top-level compose service names and optional build contexts; never evaluates the compose file. */
function readComposeServices(text: string): { name: string; context?: string }[] {
  const document = parseDocument(text, { uniqueKeys: true });
  if (document.errors.length) return [];
  const raw = document.toJS({ maxAliasCount: 0 }) as { services?: unknown } | null;
  const services = raw?.services;
  if (!services || typeof services !== "object" || Array.isArray(services)) return [];
  return Object.entries(services as Record<string, unknown>).map(([name, value]) => {
    const definition = value && typeof value === "object" && !Array.isArray(value) ? value as { build?: unknown } : {};
    const build = definition.build;
    const context = typeof build === "string" ? build : build && typeof build === "object" && !Array.isArray(build) && typeof (build as { context?: unknown }).context === "string" ? (build as { context: string }).context : undefined;
    return { name, ...(context ? { context } : {}) };
  });
}

function composeKeyLine(text: string, name: string): number | undefined {
  const servicesMatch = text.match(/^[ \t]*services:[ \t]*(?:#.*)?$/m);
  if (!servicesMatch || servicesMatch.index === undefined) return undefined;
  const start = servicesMatch.index;
  const match = text.slice(start).match(new RegExp(`^[ \\t]*${escapeRegExp(name)}:[ \\t]*(?:#.*)?$`, "m"));
  return match?.index === undefined ? undefined : text.slice(0, start + match.index).split("\n").length;
}

function escapeRegExp(value: string): string { return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function normalizeRepositoryPath(path: string): string | undefined {
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") { if (!parts.length) return undefined; parts.pop(); }
    else parts.push(part);
  }
  return parts.length && parts.every((part) => part !== "..") ? parts.join("/") : undefined;
}
function makeFileEvidence(sha: string, path: string, kind: EvidenceRef["evidenceKind"], key: string): EvidenceRef { return { evidenceId: `ev:${sha.slice(0, 12)}:${path}:${key}`, snapshotSha: sha, path, evidenceKind: kind }; }

function recordUnresolved(nodes: Map<string, GraphNode>, edges: Map<string, GraphEdge>, evidence: Map<string, EvidenceRef>, source: ParsedSourceFile, from: string, line: number, column: number, kind: string, candidateCount: number, evidenceKind: EvidenceRef["evidenceKind"], limitation?: string): void {
  const key = `${source.path}:${line}:${column}:${kind.toLowerCase()}`;
  const nodeId = `UNRESOLVED:${key}`;
  const evidenceId = `ev:${source.snapshotSha.slice(0, 12)}:${key}:unresolved`;
  const item: EvidenceRef = { evidenceId, snapshotSha: source.snapshotSha, path: source.path, startLine: line, startColumn: column, evidenceKind };
  nodes.set(nodeId, { id: nodeId, type: "UNRESOLVED", label: `Unresolved ${kind.toLowerCase()}`, path: source.path, confidence: "UNKNOWN" });
  evidence.set(evidenceId, item);
  addEdge(edges, { id: `unresolved:${key}`, from, to: nodeId, type: "UNRESOLVED", confidence: "UNKNOWN", detector: "bounded-static-resolution", ruleVersion: "1.0", evidence: [item], limitations: [limitation ?? (candidateCount === 0 ? "No unique in-snapshot target was found." : `${candidateCount} in-snapshot targets matched; destination remains unresolved.`)] });
}

const SOURCE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"] as const;
const TS_CONFIG_FILE = /(^|\/)tsconfig(?:\.[^/]+)?\.json$/;

/**
 * Reads bounded, declarative `compilerOptions.baseUrl`/`paths` hints from repository tsconfig files.
 * Only syntax is read; malformed or comment-heavy configurations are skipped rather than guessed.
 */
export function readTsconfigHints(files: readonly { path: string; bytes: Uint8Array }[]): ResolverHints {
  const aliases: TsconfigPathAlias[] = [];
  const configs = files
    .filter((file) => TS_CONFIG_FILE.test(file.path) && !file.path.split("/").includes("node_modules") && file.bytes.byteLength <= 64 * 1024)
    .sort((a, b) => pathDepth(a.path) - pathDepth(b.path) || a.path.localeCompare(b.path))
    .slice(0, 20);
  for (const file of configs) {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes);
    const parsed = parseJsonc(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
    const compilerOptions = (parsed as { compilerOptions?: unknown }).compilerOptions;
    if (!compilerOptions || typeof compilerOptions !== "object" || Array.isArray(compilerOptions)) continue;
    const baseUrl = typeof (compilerOptions as { baseUrl?: unknown }).baseUrl === "string" ? (compilerOptions as { baseUrl: string }).baseUrl : ".";
    const paths = (compilerOptions as { paths?: unknown }).paths;
    if (!paths || typeof paths !== "object" || Array.isArray(paths)) continue;
    const configDir = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : "";
    const baseDir = normalizePathSegments(`${configDir}/${baseUrl}`);
    for (const [pattern, targets] of Object.entries(paths as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))) {
      if (!Array.isArray(targets) || !targets.every((target) => typeof target === "string")) continue;
      aliases.push({ pattern, targets: (targets as string[]).map((target) => normalizePathSegments(`${baseDir}/${target}`)), scopeDir: configDir });
    }
  }
  return { aliases };
}

function resolveImport(source: ParsedSourceFile, specifier: string, sources: ReadonlyMap<string, ParsedSourceFile>, hints: ResolverHints): ImportResolution {
  if (source.language === "java") return { paths: resolveJavaImport(specifier, sources), aliasMatched: false };
  if (specifier.startsWith(".")) {
    const base = source.path.split("/").slice(0, -1);
    const stem = normalizePathSegments([...base, specifier.replaceAll("\\", "/")].join("/"));
    return { paths: stem ? resolveStem(stem, sources) : [], aliasMatched: false };
  }
  const alias = resolveAliasImport(source.path, specifier, sources, hints);
  return { paths: alias.paths, aliasMatched: alias.matched };
}

/** Explicit or qualified Java imports resolve to the declaring type's file; wildcard imports stay unresolved. */
function resolveJavaImport(specifier: string, sources: ReadonlyMap<string, ParsedSourceFile>): string[] {
  if (specifier.endsWith(".*")) return [];
  const matchingPaths = new Set<string>();
  for (const candidate of sources.values()) {
    if (candidate.language !== "java") continue;
    if (candidate.declarations.some((item) => item.qualifiedName === specifier || (item.kind === "CLASS" && specifier.startsWith(`${item.qualifiedName}.`)))) matchingPaths.add(candidate.path);
  }
  return [...matchingPaths].sort();
}

/** Follows re-export chains (`export { x } from`, `export * from`) within one bounded snapshot. */
function collectExportedDeclarations(sources: ReadonlyMap<string, ParsedSourceFile>, targetPath: string, name: string, kinds: ReadonlySet<string>, exportedOnly: boolean, hints: ResolverHints, visited: Set<string> = new Set()): Map<string, DeclarationCandidate> {
  const found = new Map<string, DeclarationCandidate>();
  if (visited.has(targetPath) || visited.size >= 16) return found;
  visited.add(targetPath);
  const target = sources.get(targetPath);
  if (!target) return found;
  for (const declaration of target.declarations) {
    if (declaration.name !== name || !kinds.has(declaration.kind)) continue;
    if (exportedOnly && !declaration.exported) continue;
    found.set(declarationNodeId(target.path, declaration), { path: target.path, declaration });
  }
  for (const reExport of target.imports) {
    if (reExport.dynamic || !reExport.reExport || !reExport.source) continue;
    if (reExport.bindings.length > 0 && !reExport.bindings.includes(name)) continue;
    for (const nestedPath of resolveImport(target, reExport.source, sources, hints).paths) {
      for (const [nodeId, candidate] of collectExportedDeclarations(sources, nestedPath, name, kinds, exportedOnly, hints, visited)) found.set(nodeId, candidate);
    }
  }
  return found;
}

function resolveAliasImport(sourcePath: string, specifier: string, sources: ReadonlyMap<string, ParsedSourceFile>, hints: ResolverHints): { paths: string[]; matched: boolean } {
  const applicable = hints.aliases.filter((alias) => !alias.scopeDir || sourcePath.startsWith(`${alias.scopeDir}/`));
  const scopes = [...new Set(applicable.map((alias) => alias.scopeDir))].sort((a, b) => pathDepth(b) - pathDepth(a) || a.localeCompare(b));
  for (const scope of scopes) {
    const matches = applicable
      .filter((alias) => alias.scopeDir === scope)
      .flatMap((alias) => {
        const capture = matchAlias(specifier, alias.pattern);
        if (capture === undefined) return [];
        const star = alias.pattern.indexOf("*");
        const prefix = star === -1 ? alias.pattern.length : star;
        const suffix = star === -1 ? 0 : alias.pattern.length - star - 1;
        return [{ alias, capture, prefix, suffix }];
      });
    if (!matches.length) continue;
    const bestPrefix = Math.max(...matches.map((item) => item.prefix));
    const prefixMatches = matches.filter((item) => item.prefix === bestPrefix);
    const bestSuffix = Math.max(...prefixMatches.map((item) => item.suffix));
    const paths = new Set<string>();
    for (const { alias, capture } of prefixMatches.filter((item) => item.suffix === bestSuffix)) {
      for (const target of alias.targets) {
        const stem = target.includes("*") ? target.replace("*", capture) : target;
        for (const path of resolveStem(stem, sources)) paths.add(path);
      }
    }
    return { paths: [...paths].sort(), matched: true };
  }
  return { paths: [], matched: false };
}

function matchAlias(specifier: string, pattern: string): string | undefined {
  const star = pattern.indexOf("*");
  if (star === -1) return specifier === pattern ? "" : undefined;
  const prefix = pattern.slice(0, star), suffix = pattern.slice(star + 1);
  if (!specifier.startsWith(prefix) || !specifier.endsWith(suffix) || specifier.length < prefix.length + suffix.length) return undefined;
  return specifier.slice(prefix.length, specifier.length - suffix.length);
}

function resolveStem(stem: string, sources: ReadonlyMap<string, ParsedSourceFile>): string[] {
  if (sources.has(stem)) return [stem];
  const matches = SOURCE_EXTENSIONS.map((extension) => `${stem}${extension}`).filter((path) => sources.has(path));
  if (matches.length) return [...new Set(matches)].sort();
  return SOURCE_EXTENSIONS.map((extension) => `${stem}/index${extension}`).filter((path) => sources.has(path)).sort();
}

function normalizePathSegments(value: string): string {
  const normalized: string[] = [];
  for (const part of value.replaceAll("\\", "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") { if (!normalized.length) return ""; normalized.pop(); }
    else normalized.push(part);
  }
  return normalized.join("/");
}

function pathDepth(path: string): number { return path.split("/").length - 1; }

/** Minimal JSONC reader: strips comments and trailing commas only, never evaluates or includes anything. */
function parseJsonc(text: string): unknown {
  let output = "", index = 0;
  while (index < text.length) {
    const char = text[index]!;
    if (char === '"') {
      const start = index;
      index++;
      while (index < text.length && text[index] !== '"') { if (text[index] === "\\") index++; index++; }
      index++;
      output += text.slice(start, index);
      continue;
    }
    if (char === "/" && text[index + 1] === "/") { while (index < text.length && text[index] !== "\n") index++; continue; }
    if (char === "/" && text[index + 1] === "*") { index += 2; while (index < text.length && !(text[index] === "*" && text[index + 1] === "/")) index++; index += 2; continue; }
    output += char;
    index++;
  }
  try { return JSON.parse(stripTrailingCommas(output)); } catch { return undefined; }
}

function stripTrailingCommas(text: string): string {
  let output = "";
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!;
    if (char === '"') {
      const start = index;
      index++;
      while (index < text.length && text[index] !== '"') { if (text[index] === "\\") index++; index++; }
      output += text.slice(start, index + 1);
      continue;
    }
    if (char === ",") {
      let lookahead = index + 1;
      while (lookahead < text.length && /\s/.test(text[lookahead]!)) lookahead++;
      if (text[lookahead] === "}" || text[lookahead] === "]") continue;
    }
    output += char;
  }
  return output;
}

function makeEvidence(source: ParsedSourceFile, declaration: ParsedDeclaration, kind: EvidenceRef["evidenceKind"]): EvidenceRef {
  return { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${declaration.startLine}:${declaration.startColumn}:decl`, snapshotSha: source.snapshotSha, path: source.path, startLine: declaration.startLine, startColumn: declaration.startColumn, endLine: declaration.endLine, endColumn: declaration.endColumn, evidenceKind: kind };
}
function addEdge(edges: Map<string, GraphEdge>, edge: GraphEdge): void {
  const existing = edges.get(edge.id);
  if (!existing) { edges.set(edge.id, edge); return; }
  const byId = new Map(existing.evidence.map((item) => [item.evidenceId, item]));
  for (const item of edge.evidence) byId.set(item.evidenceId, item);
  edges.set(edge.id, { ...existing, evidence: [...byId.values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)) });
}
