import type { EvidenceRef, GraphEdge, GraphNode } from "@changetrace/contracts";
import type { ParsedDeclaration, ParsedSourceFile } from "@changetrace/parser-adapters";

export interface SourceGraphResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  evidence: EvidenceRef[];
  declarationsByPath: Map<string, ParsedDeclaration[]>;
  unresolvedLocalImports: number;
}
export interface SnapshotInventory { sha: string; files: readonly { path: string; bytes: Uint8Array; sha256: string }[]; }

/** Builds a deterministic union graph while resolving each immutable revision against itself. */
export function buildSourceGraph(base: readonly ParsedSourceFile[], head: readonly ParsedSourceFile[], changedPaths: ReadonlySet<string>): SourceGraphResult {
  const nodes = new Map<string, GraphNode>(), edges = new Map<string, GraphEdge>(), evidence = new Map<string, EvidenceRef>();
  const declarationsByPath = new Map<string, ParsedDeclaration[]>();
  let unresolvedLocalImports = 0;
  for (const snapshot of [base, head]) {
    const sources = new Map(snapshot.map((source) => [source.path, source]));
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
      for (const item of source.imports) {
        if (item.dynamic || !item.source) continue;
        const targets = resolveImport(source, item.source, sources);
        if (targets.length !== 1) {
          if (item.source.startsWith(".")) {
            unresolvedLocalImports++;
            recordUnresolved(nodes, edges, evidence, source, `FILE:${source.path}`, item.startLine, item.startColumn, "IMPORT", targets.length, "AST_IMPORT");
          }
          continue;
        }
        const from = `FILE:${source.path}`, to = `FILE:${targets[0]}`;
        const itemEvidence: EvidenceRef = { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${item.startLine}:${item.startColumn}:import`, snapshotSha: source.snapshotSha, path: source.path, startLine: item.startLine, startColumn: item.startColumn, endLine: item.endLine, endColumn: item.endColumn, evidenceKind: "AST_IMPORT" };
        evidence.set(itemEvidence.evidenceId, itemEvidence);
        addEdge(edges, { id: `import:${from}->${to}`, from, to, type: "IMPORTS", confidence: "CONFIRMED", detector: "tree-sitter-local-import", ruleVersion: "1.0", evidence: [itemEvidence] });
      }
      for (const reference of source.references.filter((item) => item.kind === "EXTENDS" || item.kind === "IMPLEMENTS")) {
        const simpleName = reference.name.replace(/<.*$/, "").split(".").at(-1) ?? reference.name;
        const owner = source.declarations.find((item) => item.qualifiedName === reference.ownerQualifiedName && ["CLASS", "INTERFACE", "ENUM", "RECORD"].includes(item.kind));
        if (!owner) continue;
        const ownerId = declarationNodeId(source.path, owner);
        const candidates = new Map<string, { path: string; declaration: ParsedDeclaration }>();
        const addCandidates = (candidateSource: ParsedSourceFile | undefined) => {
          for (const declaration of candidateSource?.declarations ?? []) {
            if (declaration.name === simpleName && ["CLASS", "INTERFACE", "ENUM", "RECORD"].includes(declaration.kind)) candidates.set(declarationNodeId(candidateSource!.path, declaration), { path: candidateSource!.path, declaration });
          }
        };
        const fullyQualified = reference.name.replace(/<.*$/, "");
        if (fullyQualified.includes(".")) {
          for (const candidateSource of sources.values()) for (const declaration of candidateSource.declarations) if (declaration.qualifiedName === fullyQualified) candidates.set(declarationNodeId(candidateSource.path, declaration), { path: candidateSource.path, declaration });
        } else if (source.packageName) {
          for (const candidateSource of sources.values()) for (const declaration of candidateSource.declarations) if (declaration.qualifiedName === `${source.packageName}.${simpleName}`) candidates.set(declarationNodeId(candidateSource.path, declaration), { path: candidateSource.path, declaration });
        }
        for (const imported of source.imports.filter((candidate) => !candidate.dynamic)) {
          if (!imported.bindings.includes(simpleName)) continue;
          for (const targetPath of resolveImport(source, imported.source, sources)) addCandidates(sources.get(targetPath));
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
        if (reference.receiver && !["this", "super"].includes(reference.receiver)) continue;
        const callableKinds = new Set(["METHOD", "FUNCTION", "CONSTRUCTOR"]);
        const enclosing = source.declarations.filter((item) => callableKinds.has(item.kind) && item.startLine <= reference.startLine && item.endLine >= reference.endLine && (!reference.ownerQualifiedName || item.qualifiedName === reference.ownerQualifiedName || item.qualifiedName.startsWith(`${reference.ownerQualifiedName}.`) || reference.ownerQualifiedName.startsWith(`${item.qualifiedName}.`))).sort((a, b) => (a.endLine - a.startLine) - (b.endLine - b.startLine) || a.id.localeCompare(b.id));
        const caller = enclosing[0];
        if (!caller) {
          recordUnresolved(nodes, edges, evidence, source, `FILE:${source.path}`, reference.startLine, reference.startColumn, "CALL", 0, "AST_CALL");
          continue;
        }
        const parentScope = caller.qualifiedName.includes(".") ? caller.qualifiedName.slice(0, caller.qualifiedName.lastIndexOf(".")) : "";
        const imported = source.language === "java" ? [] : source.imports.filter((item) => !item.dynamic && item.bindings.includes(reference.name));
        const candidates = new Map<string, { path: string; declaration: ParsedDeclaration }>();
        if (imported.length) {
          for (const binding of imported) for (const targetPath of resolveImport(source, binding.source, sources)) {
            for (const declaration of sources.get(targetPath)?.declarations ?? []) if (declaration.name === reference.name && declaration.exported && callableKinds.has(declaration.kind)) candidates.set(declarationNodeId(targetPath, declaration), { path: targetPath, declaration });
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

/** Adds explicit Maven module declarations and clearly inferred directory service groupings. */
export function buildRepositoryBoundaryGraph(base: SnapshotInventory, head: SnapshotInventory, changedPaths: ReadonlySet<string>): Pick<SourceGraphResult, "nodes" | "edges" | "evidence"> {
  const nodes = new Map<string, GraphNode>(), edges = new Map<string, GraphEdge>(), evidence = new Map<string, EvidenceRef>();
  for (const snapshot of [base, head]) {
    const files = [...snapshot.files].sort((a, b) => a.path.localeCompare(b.path));
    for (const file of files) {
      nodes.set(`FILE:${file.path}`, { id: `FILE:${file.path}`, type: "FILE", label: file.path.split("/").at(-1) ?? file.path, path: file.path, changed: changedPaths.has(file.path) });
      const parts = file.path.split("/");
      if (["services", "apps", "packages"].includes(parts[0] ?? "") && parts.length > 2) {
        const directory = parts.slice(0, 2).join("/"), serviceId = `SERVICE:${directory}`;
        nodes.set(serviceId, { id: serviceId, type: "SERVICE", label: parts[1]!, path: directory, confidence: "PROBABLE" });
        const item = makeFileEvidence(snapshot.sha, file.path, "HEURISTIC", `service:${directory}`);
        evidence.set(item.evidenceId, item);
        addEdge(edges, { id: `service-contains:${serviceId}->FILE:${file.path}`, from: serviceId, to: `FILE:${file.path}`, type: "CONTAINS", confidence: "PROBABLE", detector: "directory-service-convention", ruleVersion: "1.0", evidence: [item], limitations: ["Directory grouping only; this is not proof of a separately deployable service."] });
      }
      if (!file.path.endsWith("pom.xml") || file.bytes.byteLength > 1024 * 1024) continue;
      const text = new TextDecoder("utf-8", { fatal: false }).decode(file.bytes);
      const parent = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : "";
      const rootId = `MODULE:${parent || "."}`;
      const moduleMatches = [...text.matchAll(/<module>\s*([^<]+?)\s*<\/module>/g)];
      if (!moduleMatches.length) continue;
      nodes.set(rootId, { id: rootId, type: "MODULE", label: parent.split("/").at(-1) || "root", path: parent || ".", confidence: "CONFIRMED" });
      for (const match of moduleMatches) {
        const raw = match[1]!.trim().replaceAll("\\", "/");
        const target = normalizeRepositoryPath(parent ? `${parent}/${raw}` : raw);
        if (!target) continue;
        const targetId = `MODULE:${target}`;
        nodes.set(targetId, { id: targetId, type: "MODULE", label: target.split("/").at(-1)!, path: target, confidence: "CONFIRMED" });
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
  }
  return { nodes: [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id)), edges: [...edges.values()].sort((a, b) => a.id.localeCompare(b.id)), evidence: [...evidence.values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)) };
}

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

function recordUnresolved(nodes: Map<string, GraphNode>, edges: Map<string, GraphEdge>, evidence: Map<string, EvidenceRef>, source: ParsedSourceFile, from: string, line: number, column: number, kind: string, candidateCount: number, evidenceKind: EvidenceRef["evidenceKind"]): void {
  const key = `${source.path}:${line}:${column}:${kind.toLowerCase()}`;
  const nodeId = `UNRESOLVED:${key}`;
  const evidenceId = `ev:${source.snapshotSha.slice(0, 12)}:${key}:unresolved`;
  const item: EvidenceRef = { evidenceId, snapshotSha: source.snapshotSha, path: source.path, startLine: line, startColumn: column, evidenceKind };
  nodes.set(nodeId, { id: nodeId, type: "UNRESOLVED", label: `Unresolved ${kind.toLowerCase()}`, path: source.path, confidence: "UNKNOWN" });
  evidence.set(evidenceId, item);
  addEdge(edges, { id: `unresolved:${key}`, from, to: nodeId, type: "UNRESOLVED", confidence: "UNKNOWN", detector: "bounded-static-resolution", ruleVersion: "1.0", evidence: [item], limitations: [candidateCount === 0 ? "No unique in-snapshot target was found." : `${candidateCount} in-snapshot targets matched; destination remains unresolved.`] });
}

function resolveImport(source: ParsedSourceFile, specifier: string, sources: ReadonlyMap<string, ParsedSourceFile>): string[] {
  if (source.language === "java") {
    if (specifier.endsWith(".*")) return [];
    const matchingPaths = new Set<string>();
    for (const candidate of sources.values()) {
      if (candidate.language !== "java") continue;
      if (candidate.declarations.some((item) => item.qualifiedName === specifier || (item.kind === "CLASS" && specifier.startsWith(`${item.qualifiedName}.`)))) matchingPaths.add(candidate.path);
    }
    return [...matchingPaths].sort();
  }
  if (!specifier.startsWith(".")) return [];
  const base = source.path.split("/").slice(0, -1);
  const joined = [...base, ...specifier.replaceAll("\\", "/").split("/")];
  const normalized: string[] = [];
  for (const part of joined) {
    if (!part || part === ".") continue;
    if (part === "..") { if (!normalized.length) return []; normalized.pop(); }
    else normalized.push(part);
  }
  const stem = normalized.join("/");
  const exact = sources.has(stem) ? [stem] : [];
  if (exact.length) return exact;
  const extensions = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];
  const matches = extensions.map((extension) => `${stem}${extension}`).filter((path) => sources.has(path));
  if (matches.length) return [...new Set(matches)].sort();
  return extensions.map((extension) => `${stem}/index${extension}`).filter((path) => sources.has(path)).sort();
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
