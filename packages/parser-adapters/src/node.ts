import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { Language, Parser } from "web-tree-sitter";
import { parseSourceFile, type ParsedSourceFile, type SourceLanguage } from "./index.js";

let initPromise: Promise<void> | undefined;
const languages = new Map<SourceLanguage, Promise<Language>>();
const require = createRequire(resolve(process.cwd(), "package.json"));
const WASM_FILES: Record<SourceLanguage, string> = {
  java: "tree-sitter-java/tree-sitter-java.wasm",
  typescript: "tree-sitter-typescript/tree-sitter-typescript.wasm",
  tsx: "tree-sitter-typescript/tree-sitter-tsx.wasm",
  javascript: "tree-sitter-javascript/tree-sitter-javascript.wasm"
};

export async function parseSourceInNode(source: string, path: string, snapshotSha: string, language: SourceLanguage): Promise<ParsedSourceFile> {
  const grammar = await loadNodeGrammar(language);
  return parseSourceFile(source, path, snapshotSha, language, grammar);
}

export interface ParseSourcesResult { parsed: ParsedSourceFile[]; candidates: number; skippedByCap: number; }

/** Parses supported source files and reports any budget-driven omission instead of truncating silently. */
export async function parseSourcesInNodeWithStats(files: readonly { path: string; bytes: Uint8Array }[], snapshotSha: string, maxFiles = 1_500, signal?: AbortSignal, priorityPaths: readonly string[] = []): Promise<ParseSourcesResult> {
  const candidates = files.filter((file) => detectLanguage(file.path));
  const priority = new Set(priorityPaths);
  const selected = candidates
    .sort((a, b) => Number(priority.has(b.path)) - Number(priority.has(a.path)) || a.path.localeCompare(b.path))
    .slice(0, maxFiles);
  const parsed: ParsedSourceFile[] = [];
  for (const file of selected) {
    if (signal?.aborted) throw Object.assign(new Error("Analysis was cancelled."), { code: "CANCELLED" });
    const language = detectLanguage(file.path)!;
    try { parsed.push(await parseSourceInNode(new TextDecoder("utf-8", { fatal: true }).decode(file.bytes), file.path, snapshotSha, language)); }
    catch { parsed.push(unreadableSource(file.path, snapshotSha, language)); }
  }
  return { parsed, candidates: candidates.length, skippedByCap: Math.max(0, candidates.length - selected.length) };
}

export async function parseSourcesInNode(files: readonly { path: string; bytes: Uint8Array }[], snapshotSha: string, maxFiles = 1_500, signal?: AbortSignal, priorityPaths: readonly string[] = []): Promise<ParsedSourceFile[]> {
  return (await parseSourcesInNodeWithStats(files, snapshotSha, maxFiles, signal, priorityPaths)).parsed;
}

export function detectLanguage(path: string): SourceLanguage | undefined {
  const lower = path.toLowerCase();
  if (lower.endsWith(".java")) return "java";
  if (lower.endsWith(".tsx")) return "tsx";
  if (lower.endsWith(".ts")) return "typescript";
  if ([".js", ".jsx", ".mjs", ".cjs"].some((extension) => lower.endsWith(extension))) return "javascript";
  return undefined;
}

export async function loadNodeGrammar(language: SourceLanguage): Promise<Language> {
  let promise = languages.get(language);
  if (!promise) {
    promise = (async () => {
      initPromise ??= Parser.init({ locateFile: (name: string) => name.endsWith("web-tree-sitter.wasm") ? resolveWasm("web-tree-sitter/web-tree-sitter.wasm", "web-tree-sitter.wasm") : name });
      await initPromise;
      return Language.load(resolveWasm(WASM_FILES[language], WASM_FILES[language].split("/").at(-1)!));
    })();
    languages.set(language, promise);
  }
  return promise;
}

function resolveWasm(packagePath: string, assetName: string): string {
  try { return require.resolve(packagePath); } catch { /* bundled CLI/Action assets are adjacent to their entrypoint */ }
  const runtimeEntry = process.argv[1] ? resolve(process.argv[1]) : process.cwd();
  const adjacent = resolve(dirname(runtimeEntry), assetName);
  if (existsSync(adjacent)) return adjacent;
  throw new Error(`Tree-sitter runtime asset ${assetName} is missing from the package and its adjacent asset directory.`);
}

function unreadableSource(path: string, snapshotSha: string, language: SourceLanguage): ParsedSourceFile {
  return { path, snapshotSha, language, declarations: [], imports: [], references: [], diagnostics: [{ code: "SYNTAX_ERROR", startLine: 1, startColumn: 1, endLine: 1, endColumn: 1 }], nodeCount: 0 };
}
