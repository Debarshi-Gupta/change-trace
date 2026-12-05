import { Language, Parser } from "web-tree-sitter";
import runtimeWasmUrl from "web-tree-sitter/web-tree-sitter.wasm?url";
import javaWasmUrl from "tree-sitter-java/tree-sitter-java.wasm?url";
import typescriptWasmUrl from "tree-sitter-typescript/tree-sitter-typescript.wasm?url";
import tsxWasmUrl from "tree-sitter-typescript/tree-sitter-tsx.wasm?url";
import javascriptWasmUrl from "tree-sitter-javascript/tree-sitter-javascript.wasm?url";
import { parseSourceFile, type ParsedSourceFile, type SourceLanguage } from "./index.js";

let initPromise: Promise<void> | undefined;
const languages = new Map<SourceLanguage, Promise<Language>>();
const wasmUrls: Record<SourceLanguage, string> = { java: javaWasmUrl, typescript: typescriptWasmUrl, tsx: tsxWasmUrl, javascript: javascriptWasmUrl };

export async function parseSourceInBrowser(source: string, path: string, snapshotSha: string, language: SourceLanguage): Promise<ParsedSourceFile> {
  const grammar = await loadBrowserGrammar(language);
  return parseSourceFile(source, path, snapshotSha, language, grammar);
}

export async function parseSourcesInBrowser(files: readonly { path: string; bytes: Uint8Array }[], snapshotSha: string, maxFiles = 1_500): Promise<ParsedSourceFile[]> {
  const selected = files.filter((file) => detectLanguage(file.path)).sort((a, b) => a.path.localeCompare(b.path)).slice(0, maxFiles);
  const parsed: ParsedSourceFile[] = [];
  for (const file of selected) {
    const language = detectLanguage(file.path)!;
    try { parsed.push(await parseSourceInBrowser(new TextDecoder("utf-8", { fatal: true }).decode(file.bytes), file.path, snapshotSha, language)); }
    catch { parsed.push({ path: file.path, snapshotSha, language, declarations: [], imports: [], references: [], diagnostics: [{ code: "SYNTAX_ERROR", startLine: 1, startColumn: 1, endLine: 1, endColumn: 1 }], nodeCount: 0 }); }
  }
  return parsed;
}

export async function loadBrowserGrammar(language: SourceLanguage): Promise<Language> {
  let promise = languages.get(language);
  if (!promise) {
    promise = (async () => {
      initPromise ??= Parser.init({ locateFile: (name: string) => name.endsWith("web-tree-sitter.wasm") ? runtimeWasmUrl : name });
      await initPromise;
      return Language.load(wasmUrls[language]);
    })();
    languages.set(language, promise);
  }
  return promise;
}

function detectLanguage(path: string): SourceLanguage | undefined {
  const lower = path.toLowerCase();
  if (lower.endsWith(".java")) return "java";
  if (lower.endsWith(".tsx")) return "tsx";
  if (lower.endsWith(".ts")) return "typescript";
  if ([".js", ".jsx", ".mjs", ".cjs"].some((extension) => lower.endsWith(extension))) return "javascript";
  return undefined;
}
