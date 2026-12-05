import type { EvidenceRef, GraphEdge, GraphNode } from "@changetrace/contracts";
import type { ParsedDeclaration, ParsedSourceFile } from "@changetrace/parser-adapters";

export interface SourceGraphResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  evidence: EvidenceRef[];
  declarationsByPath: Map<string, ParsedDeclaration[]>;
  unresolvedLocalImports: number;
}

/** Builds only local, syntax-backed import and containment edges from parsed snapshots. */
export function buildSourceGraph(base: readonly ParsedSourceFile[], head: readonly ParsedSourceFile[], changedPaths: ReadonlySet<string>): SourceGraphResult {
  const sources = new Map<string, ParsedSourceFile>();
  for (const source of base) sources.set(source.path, source);
  for (const source of head) sources.set(source.path, source);
  const nodes = new Map<string, GraphNode>(), edges = new Map<string, GraphEdge>(), evidence = new Map<string, EvidenceRef>();
  const declarationsByPath = new Map<string, ParsedDeclaration[]>();
  let unresolvedLocalImports = 0;
  for (const source of [...sources.values()].sort((a, b) => a.path.localeCompare(b.path))) {
    const fileId = `FILE:${source.path}`;
    nodes.set(fileId, { id: fileId, type: "FILE", label: source.path.split("/").at(-1) ?? source.path, path: source.path, changed: changedPaths.has(source.path) });
    declarationsByPath.set(source.path, source.declarations);
    for (const declaration of source.declarations) {
      const nodeId = declarationNodeId(source.path, declaration);
      nodes.set(nodeId, { id: nodeId, type: declaration.kind, label: declaration.name, path: source.path, changed: changedPaths.has(source.path) });
      const declarationEvidence = makeEvidence(source, declaration, "AST_DECLARATION");
      evidence.set(declarationEvidence.evidenceId, declarationEvidence);
      addEdge(edges, { id: `contains:${fileId}:${nodeId}`, from: fileId, to: nodeId, type: "CONTAINS", confidence: "CONFIRMED", detector: "tree-sitter-declaration", ruleVersion: "1.0", evidence: [declarationEvidence] });
    }
  }
  for (const source of [...sources.values()].sort((a, b) => a.path.localeCompare(b.path))) {
    for (const item of source.imports) {
      if (item.dynamic || !item.source) continue;
      const targets = resolveImport(source, item.source, sources);
      if (targets.length !== 1) {
        if (item.source.startsWith(".")) unresolvedLocalImports++;
        continue;
      }
      const to = `FILE:${targets[0]}`;
      const from = `FILE:${source.path}`;
      const referenceEvidence: EvidenceRef = { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${item.startLine}:${item.startColumn}:import`, snapshotSha: source.snapshotSha, path: source.path, startLine: item.startLine, startColumn: item.startColumn, endLine: item.endLine, endColumn: item.endColumn, evidenceKind: "AST_IMPORT" };
      evidence.set(referenceEvidence.evidenceId, referenceEvidence);
      addEdge(edges, { id: `import:${from}->${to}`, from, to, type: "IMPORTS", confidence: "CONFIRMED", detector: "tree-sitter-local-import", ruleVersion: "1.0", evidence: [referenceEvidence] });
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
      for (const imported of source.imports.filter((item) => !item.dynamic)) {
        if (!imported.bindings.includes(simpleName)) continue;
        for (const targetPath of resolveImport(source, imported.source, sources)) addCandidates(sources.get(targetPath));
      }
      if (candidates.size !== 1) continue;
      const target = [...candidates.values()][0]!;
      const referenceEvidence: EvidenceRef = { evidenceId: `ev:${source.snapshotSha.slice(0, 12)}:${source.path}:${reference.startLine}:${reference.startColumn}:${reference.kind.toLowerCase()}`, snapshotSha: source.snapshotSha, path: source.path, startLine: reference.startLine, startColumn: reference.startColumn, endLine: reference.endLine, endColumn: reference.endColumn, evidenceKind: "AST_DECLARATION" };
      evidence.set(referenceEvidence.evidenceId, referenceEvidence);
      addEdge(edges, { id: `${reference.kind.toLowerCase()}:${ownerId}->${declarationNodeId(target.path, target.declaration)}`, from: ownerId, to: declarationNodeId(target.path, target.declaration), type: reference.kind, confidence: "CONFIRMED", detector: "tree-sitter-inheritance-resolution", ruleVersion: "1.0", evidence: [referenceEvidence] });
    }
  }
  return { nodes: [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id)), edges: [...edges.values()].sort((a, b) => a.id.localeCompare(b.id)), evidence: [...evidence.values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)), declarationsByPath, unresolvedLocalImports };
}

export function declarationNodeId(path: string, declaration: ParsedDeclaration): string {
  const signature = declaration.signature ? `(${declaration.signature})` : "";
  return `${declaration.kind}:${path}#${declaration.qualifiedName}${signature}`;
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
