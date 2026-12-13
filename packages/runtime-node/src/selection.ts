import { detectLanguage } from "@changetrace/parser-adapters/node";

export type AnalysisLanguage = "java" | "typescript" | "javascript";

/** Caller-supplied narrowing applied after immutable snapshot discovery; never changes source bytes. */
export interface AnalysisSelection {
  ignorePatterns?: readonly string[];
  languages?: readonly AnalysisLanguage[];
}

export interface SelectionOutcome<T> {
  files: T[];
  skipped: { path: string; reason: string }[];
}

export function selectionFrom(options: AnalysisSelection): AnalysisSelection {
  return { ...(options.ignorePatterns?.length ? { ignorePatterns: [...options.ignorePatterns] } : {}), ...(options.languages?.length ? { languages: [...options.languages] } : {}) };
}

/** Applies additional ignore patterns and a bounded language allow-list to snapshot files. */
export function applySelection<T extends { path: string }>(files: readonly T[], selection: AnalysisSelection): SelectionOutcome<T> {
  if (!selection.ignorePatterns?.length && !selection.languages?.length) return { files: [...files], skipped: [] };
  const kept: T[] = [], skipped: { path: string; reason: string }[] = [];
  for (const file of files) {
    if (selection.ignorePatterns?.length && isIgnoredPath(file.path, selection.ignorePatterns)) { skipped.push({ path: file.path, reason: "ignored_by_cli_pattern" }); continue; }
    if (isExcludedLanguage(file.path, selection.languages)) { skipped.push({ path: file.path, reason: "excluded_by_language_selection" }); continue; }
    kept.push(file);
  }
  return { files: kept, skipped };
}

export function filterChangedFiles<T extends { filename: string }>(files: readonly T[], selection: AnalysisSelection): SelectionOutcome<T> {
  if (!selection.ignorePatterns?.length && !selection.languages?.length) return { files: [...files], skipped: [] };
  const kept: T[] = [], skipped: { path: string; reason: string }[] = [];
  for (const file of files) {
    if (selection.ignorePatterns?.length && isIgnoredPath(file.filename, selection.ignorePatterns)) { skipped.push({ path: file.filename, reason: "ignored_by_cli_pattern" }); continue; }
    if (isExcludedLanguage(file.filename, selection.languages)) { skipped.push({ path: file.filename, reason: "excluded_by_language_selection" }); continue; }
    kept.push(file);
  }
  return { files: kept, skipped };
}

/** Parses an additional ignore file: blank lines and `#` comments are ignored, `!pattern` negates. */
export function parseIgnoreFile(text: string): string[] {
  const patterns: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const negated = line.startsWith("!");
    const pattern = negated ? line.slice(1) : line;
    if (!pattern || pattern.length > 512 || pattern.includes("\0") || pattern.includes("\\") || pattern.startsWith("/") || /^[A-Za-z]:/.test(pattern) || pattern.split("/").some((segment) => segment === "..")) {
      throw Object.assign(new Error(`Ignore pattern is not a bounded repository-relative path: ${line.slice(0, 80)}`), { code: "INVALID_INPUT" });
    }
    patterns.push(negated ? `!${pattern}` : pattern);
    if (patterns.length > 1_000) throw Object.assign(new Error("Ignore file contains more than 1,000 patterns."), { code: "INVALID_INPUT" });
  }
  return patterns;
}

/** Ordered pattern evaluation matching a small gitignore subset (`*`, `**`, `?`, trailing `/`, `!`). */
export function isIgnoredPath(path: string, patterns: readonly string[]): boolean {
  let ignored = false;
  for (const raw of patterns) {
    const negated = raw.startsWith("!");
    const pattern = negated ? raw.slice(1) : raw;
    if (pattern && matches(pattern, path)) ignored = !negated;
  }
  return ignored;
}

function matches(pattern: string, path: string): boolean {
  if (pattern.endsWith("/")) {
    const directory = pattern.slice(0, -1);
    if (!directory) return true;
    if (!directory.includes("/")) return path === directory || path.startsWith(`${directory}/`) || path.includes(`/${directory}/`);
    return path === directory || path.startsWith(`${directory}/`);
  }
  const expression = globToRegExp(pattern);
  if (!pattern.includes("/")) {
    const basename = path.slice(path.lastIndexOf("/") + 1);
    return expression.test(basename) || expression.test(path);
  }
  return expression.test(path);
}

const globCache = new Map<string, RegExp>();
function globToRegExp(pattern: string): RegExp {
  const cached = globCache.get(pattern);
  if (cached) return cached;
  let source = "";
  for (let index = 0; index < pattern.length; index++) {
    const character = pattern[index]!;
    if (character === "*") {
      if (pattern[index + 1] === "*") {
        index++;
        if (pattern[index + 1] === "/") { index++; source += "(?:.*/)?"; }
        else source += ".*";
      } else source += "[^/]*";
    } else if (character === "?") source += "[^/]";
    else source += character.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  const expression = new RegExp(`^${source}$`);
  globCache.set(pattern, expression);
  return expression;
}

function isExcludedLanguage(path: string, languages: readonly AnalysisLanguage[] | undefined): boolean {
  if (!languages?.length) return false;
  const detected = detectLanguage(path);
  if (!detected) return false;
  const language: AnalysisLanguage = detected === "tsx" ? "typescript" : detected;
  return !languages.includes(language);
}
export { isExcludedLanguage as isExcludedSourcePath };
