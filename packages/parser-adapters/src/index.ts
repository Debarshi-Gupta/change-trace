import { Language, Parser, type Node as SyntaxNode } from "web-tree-sitter";

export type SourceLanguage = "java" | "typescript" | "tsx" | "javascript";
export type ParsedDeclarationKind = "PACKAGE" | "CLASS" | "INTERFACE" | "ENUM" | "RECORD" | "METHOD" | "CONSTRUCTOR" | "FUNCTION" | "TYPE_ALIAS" | "FIELD";
export interface SourceRange { startLine: number; startColumn: number; endLine: number; endColumn: number; }
export interface ParsedDeclaration extends SourceRange {
  id: string; kind: ParsedDeclarationKind; name: string; qualifiedName: string; signature: string; visibility: "public" | "protected" | "private" | "package" | "unknown"; exported: boolean; annotations: string[];
  /** Declared return/variable type when the grammar exposes it; never inferred. */
  declaredType?: string;
  /** FNV-1a hash of the trimmed callable body text, so line shifts alone are not body changes. */
  bodyHash?: string;
  /** FNV-1a hash of the declaration header (body excluded, whitespace normalized). */
  declarationHash?: string;
}
export interface ParsedImport extends SourceRange { source: string; bindings: string[]; dynamic: boolean; typeOnly: boolean; staticImport?: boolean; reExport?: boolean; }
export interface ParsedReference extends SourceRange { name: string; kind: "CALLS" | "EXTENDS" | "IMPLEMENTS"; ownerQualifiedName?: string; receiver?: string; }
export interface ParserDiagnostic extends SourceRange { code: "SYNTAX_ERROR" | "MISSING_SYNTAX" | "NODE_LIMIT"; }
export interface ParsedSourceFile {
  path: string; snapshotSha: string; language: SourceLanguage; packageName?: string;
  declarations: ParsedDeclaration[]; imports: ParsedImport[]; references: ParsedReference[]; diagnostics: ParserDiagnostic[]; nodeCount: number;
}

const DECLARATION_TYPES: Readonly<Record<string, ParsedDeclarationKind>> = {
  class_declaration: "CLASS", interface_declaration: "INTERFACE", enum_declaration: "ENUM", record_declaration: "RECORD",
  method_declaration: "METHOD", constructor_declaration: "CONSTRUCTOR", method_definition: "METHOD",
  function_declaration: "FUNCTION", generator_function_declaration: "FUNCTION", type_alias_declaration: "TYPE_ALIAS",
  field_declaration: "FIELD", lexical_declaration: "FIELD", variable_declaration: "FIELD"
};

/** Parse bounded source text and extract syntax facts only; this is not compiler or runtime resolution. */
export function parseSourceFile(source: string, path: string, snapshotSha: string, language: SourceLanguage, grammar: Language, maxNodes = 100_000): ParsedSourceFile {
  if (source.length > 512 * 1024) throw new RangeError("Source file exceeds the 512 KiB parser limit.");
  const parser = new Parser();
  parser.setLanguage(grammar);
  const tree = parser.parse(source);
  if (!tree) { parser.delete(); throw new Error("Tree-sitter did not return a syntax tree."); }
  const declarations: ParsedDeclaration[] = [], imports: ParsedImport[] = [], references: ParsedReference[] = [], diagnostics: ParserDiagnostic[] = [];
  const packageNode = findFirst(tree.rootNode, new Set(["package_declaration"]));
  const packageName = packageNode ? (packageNode.namedChildren.find((child) => child.type !== "annotation")?.text ?? "").replace(/^package\s+|;$/g, "").trim() : undefined;
  let nodeCount = 0;
  // Explicit stack: hostile input can nest tens of thousands of levels, which must not exhaust the JS call stack.
  const stack: Array<{ node: SyntaxNode; parentNames: string[]; exported: boolean }> = [{ node: tree.rootNode, parentNames: [], exported: false }];
  while (stack.length) {
    const { node, parentNames, exported } = stack.pop()!;
    nodeCount++;
    if (nodeCount > maxNodes) { diagnostics.push({ code: "NODE_LIMIT", ...sourceRange(node) }); break; }
    if (node.type === "ERROR") diagnostics.push({ code: "SYNTAX_ERROR", ...sourceRange(node) });
    else if (node.isMissing) diagnostics.push({ code: "MISSING_SYNTAX", ...sourceRange(node) });
    if (node.type === "package_declaration" && !declarations.some((item) => item.kind === "PACKAGE")) {
      const nameNode = node.namedChildren.find((child) => child.type.includes("identifier") || child.type === "scoped_identifier");
      if (nameNode) declarations.push({ id: `${language}:${path}#PACKAGE:${nameNode.text}`, kind: "PACKAGE", name: nameNode.text, qualifiedName: nameNode.text, signature: "", visibility: "package", exported: false, annotations: [], ...sourceRange(node) });
    }
    const dynamicFunction = node.type === "call_expression" ? node.childForFieldName("function") : null;
    const isReExport = node.type === "export_statement" && node.childForFieldName("source") !== null;
    if (isImportNode(node.type) || isReExport || dynamicFunction?.type === "import") {
      const sourceNode = node.childForFieldName("source") ?? node.childForFieldName("arguments")?.namedChildren.find((child) => child.type === "string" || child.type === "string_literal") ?? node.namedChildren.find((child) => ["string", "string_literal", "scoped_identifier", "identifier"].includes(child.type));
      const raw = sourceNode?.text ?? "";
      const importSource = unquote(raw.replace(/^import\s+static\s+/, "").replace(/^import\s+/, "").replace(/;$/, "").trim());
      imports.push({ source: importSource, bindings: importBindings(node, sourceNode ?? undefined, importSource, language), dynamic: !importSource || node.type === "import_call" || dynamicFunction?.type === "import", typeOnly: /\bimport\s+type\b/.test(node.text), ...(language === "java" && /^\s*import\s+static\b/.test(node.text) ? { staticImport: true } : {}), ...(isReExport ? { reExport: true } : {}), ...sourceRange(node) });
    }
    for (const reference of referencesFor(node, packageName, parentNames)) references.push({ ...reference, ...sourceRange(node) });
    const declKind = DECLARATION_TYPES[node.type];
    let childScope = parentNames;
    if (declKind) {
      const nameNode = declKind === "FIELD" ? fieldNameNode(node) ?? node.childForFieldName("name") : node.childForFieldName("name") ?? firstNameNode(node);
      if (nameNode) {
        const name = nameNode.text;
        const signatureNode = node.childForFieldName("parameters") ?? node.namedChildren.find((child) => child.type === "formal_parameters" || child.type === "parameters");
        const signature = normalizeSignature(signatureNode?.text ?? "");
        const qualifiedName = [...(packageName ? [packageName] : []), ...parentNames, name].join(".");
        const modifiers = node.namedChildren.find((child) => child.type === "modifiers");
        const annotations = modifiers ? descendantNodes(modifiers).filter((child) => ["annotation", "marker_annotation", "decorator"].includes(child.type)).map((child) => child.text.slice(0, 120)) : node.namedChildren.filter((child) => ["annotation", "decorator"].includes(child.type)).map((child) => child.text.slice(0, 120));
        const typeNode = node.childForFieldName("type") ?? node.childForFieldName("return_type");
        const declaredType = typeNode?.text.replace(/\s+/g, " ").trim().slice(0, 200);
        const bodyNode = node.childForFieldName("body");
        const bodyHash = bodyNode && ["METHOD", "FUNCTION", "CONSTRUCTOR"].includes(declKind) ? hashText(normalizeWhitespaceOutsideStrings(source.slice(bodyNode.startIndex, bodyNode.endIndex))) : undefined;
        const headerSource = bodyNode ? `${source.slice(node.startIndex, bodyNode.startIndex)}${source.slice(bodyNode.endIndex, node.endIndex)}` : node.text;
        const declarationHash = hashText(normalizeWhitespaceOutsideStrings(headerSource));
        declarations.push({ id: `${language}:${path}#${declKind}:${qualifiedName}${signature ? `(${signature})` : ""}`, kind: declKind, name, qualifiedName, signature, visibility: readVisibility(node.text), exported: exported || hasExportModifier(node), annotations, ...(declaredType ? { declaredType } : {}), ...(bodyHash ? { bodyHash } : {}), declarationHash, ...sourceRange(node) });
        if (["CLASS", "INTERFACE", "ENUM", "RECORD", "FUNCTION"].includes(declKind)) childScope = [...parentNames, name];
      }
    }
    const isExported = exported || node.type === "export_statement" || hasExportModifier(node);
    for (let index = node.namedChildren.length - 1; index >= 0; index--) stack.push({ node: node.namedChildren[index]!, parentNames: childScope, exported: isExported });
  }
  try { /* traversal completed above */ }
  finally { tree.delete(); parser.delete(); }
  return { path: normalizePath(path), snapshotSha, language, ...(packageName ? { packageName } : {}), declarations: uniqueById(declarations), imports: uniqueByKey(imports, (item) => `${item.source}:${item.startLine}:${item.startColumn}`), references: uniqueByKey(references, (item) => `${item.kind}:${item.name}:${item.startLine}:${item.startColumn}`), diagnostics, nodeCount };
}

export const TREE_SITTER_RUNTIME_VERSION = "0.27.2";
export const TREE_SITTER_GRAMMAR_VERSIONS = { java: "0.23.5", typescript: "0.23.2", tsx: "0.23.2", javascript: "0.25.0" } as const;
export function treeSitterRuntimeVersion(): string { return TREE_SITTER_RUNTIME_VERSION; }

function isImportNode(type: string): boolean { return type === "import_declaration" || type === "import_statement" || type === "import_call"; }
function importBindings(node: SyntaxNode, sourceNode: SyntaxNode | undefined, source: string, language: SourceLanguage): string[] {
  if (language === "java") return source.endsWith(".*") ? [] : [source.split(".").at(-1) ?? source];
  if (node.type === "export_statement") {
    // `export { a, b as c } from "./x"` names re-exported bindings; `export * from "./x"` carries no names.
    const clause = node.namedChildren.find((child) => child.type === "export_clause");
    if (!clause) return [];
    return [...new Set(clause.namedChildren
      .filter((item) => item.type === "export_specifier")
      .map((item) => (item.childForFieldName("alias") ?? item.childForFieldName("name"))?.text)
      .filter((name): name is string => Boolean(name)))].sort();
  }
  const clause = node.namedChildren.find((child) => child.type === "import_clause");
  if (!clause) return [];
  const bindings: string[] = [];
  const visitImport = (item: SyntaxNode) => {
    if (item.type === "identifier" && !sourceNode?.text.includes(item.text)) bindings.push(item.text);
    if (item.type === "import_specifier") {
      const local = item.childForFieldName("alias") ?? item.childForFieldName("name");
      if (local) bindings.push(local.text);
      return;
    }
    for (const child of item.namedChildren) visitImport(child);
  };
  visitImport(clause);
  return [...new Set(bindings)].sort();
}
function referencesFor(node: SyntaxNode, packageName: string | undefined, parents: readonly string[]): Array<Omit<ParsedReference, keyof SourceRange>> {
  const ownerQualifiedName = [...(packageName ? [packageName] : []), ...parents].join(".") || undefined;
  if (node.type === "method_invocation") {
    const name = node.childForFieldName("name")?.text;
    if (name) return [{ kind: "CALLS", name, ...(ownerQualifiedName ? { ownerQualifiedName } : {}), ...(node.childForFieldName("object") ? { receiver: node.childForFieldName("object")!.text } : {}) }];
  }
  if (node.type === "call_expression") {
    const func = node.childForFieldName("function");
    if (func && func.type !== "import") return [{ kind: "CALLS", name: func.text.split(".").at(-1) ?? func.text, ...(ownerQualifiedName ? { ownerQualifiedName } : {}), ...(func.childForFieldName("object") ? { receiver: func.childForFieldName("object")!.text } : {}) }];
  }
  if (["superclass", "extends_clause"].includes(node.type)) {
    const id = node.namedChildren.find((child) => child.type.includes("identifier") || child.type === "generic_type");
    if (id) return [{ kind: "EXTENDS", name: id.text, ...(ownerQualifiedName ? { ownerQualifiedName } : {}) }];
  }
  if (node.type === "super_interfaces" || node.type === "implements_clause") {
    const typeList = node.namedChildren.find((child) => child.type === "type_list") ?? node;
    return typeList.namedChildren.map((item) => ({ kind: "IMPLEMENTS" as const, name: item.text, ...(ownerQualifiedName ? { ownerQualifiedName } : {}) }));
  }
  return [];
}
function findFirst(node: SyntaxNode, types: ReadonlySet<string>): SyntaxNode | undefined {
  const stack: SyntaxNode[] = [node];
  while (stack.length) {
    const current = stack.pop()!;
    if (types.has(current.type)) return current;
    for (let index = current.namedChildren.length - 1; index >= 0; index--) stack.push(current.namedChildren[index]!);
  }
  return undefined;
}
function descendantNodes(node: SyntaxNode): SyntaxNode[] {
  const result: SyntaxNode[] = [];
  const stack = [...node.namedChildren].reverse();
  while (stack.length) {
    const current = stack.pop()!;
    result.push(current);
    for (let index = current.namedChildren.length - 1; index >= 0; index--) stack.push(current.namedChildren[index]!);
  }
  return result;
}
function firstNameNode(node: SyntaxNode): SyntaxNode | undefined { return node.namedChildren.find((child) => ["identifier", "type_identifier", "property_identifier", "field_identifier"].includes(child.type)); }
function fieldNameNode(node: SyntaxNode): SyntaxNode | undefined {
  for (const child of node.namedChildren) {
    if (child.type === "variable_declarator") return child.childForFieldName("name") ?? firstNameNode(child);
  }
  return undefined;
}
function sourceRange(node: SyntaxNode): SourceRange { return { startLine: node.startPosition.row + 1, startColumn: node.startPosition.column + 1, endLine: node.endPosition.row + 1, endColumn: node.endPosition.column + 1 }; }
function unquote(value: string): string { return value.replace(/^['"`]/, "").replace(/['"`]$/, ""); }
function normalizeSignature(value: string): string { return value.replace(/\s+/g, " ").trim().slice(0, 400); }
function readVisibility(text: string): ParsedDeclaration["visibility"] { return /\bpublic\b/.test(text) ? "public" : /\bprotected\b/.test(text) ? "protected" : /\bprivate\b/.test(text) ? "private" : /\b(?:class|interface|enum|record|fun|function|const|let|var)\b/.test(text) ? "unknown" : "package"; }
function hasExportModifier(node: SyntaxNode): boolean { return node.type.startsWith("export") || node.namedChildren.some((child) => child.type === "export" || child.text === "export"); }
function normalizePath(path: string): string { return path.replaceAll("\\", "/").replace(/^\.\//, ""); }
/** Collapses formatting whitespace outside string literals so line shifts are not semantic body changes. */
function normalizeWhitespaceOutsideStrings(value: string): string {
  let output = "", quote: string | undefined;
  for (let index = 0; index < value.length; index++) {
    const char = value[index]!;
    if (quote) {
      output += char;
      if (char === "\\") { index++; if (index < value.length) output += value[index]!; continue; }
      if (char === quote) quote = undefined;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") { quote = char; output += char; continue; }
    if (/\s/.test(char)) { if (!output.endsWith(" ")) output += " "; continue; }
    output += char;
  }
  return output.trim();
}
function hashText(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
function uniqueById<T extends { id: string }>(items: T[]): T[] { return [...new Map(items.map((item) => [item.id, item])).values()].sort((a, b) => a.id.localeCompare(b.id)); }
function uniqueByKey<T>(items: T[], key: (item: T) => string): T[] { return [...new Map(items.map((item) => [key(item), item])).values()]; }
