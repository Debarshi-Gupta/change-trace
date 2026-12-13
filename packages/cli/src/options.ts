import { ChangeTraceInputError } from "@changetrace/github-client";

export type ReportFormat = "json" | "md";
export type FailOn = "critical" | "high" | "never";
export type CliLanguage = "java" | "typescript" | "javascript";

const BOOLEAN_FLAGS = new Set(["no-cache", "quiet", "verbose"]);
const ANALYZE_FLAGS = new Set([
  "repo", "pr", "local", "base", "head", "format", "out", "config", "ignore", "languages",
  "max-files", "max-bytes", "max-depth", "no-cache", "cache-dir", "quiet", "verbose", "fail-on"
]);

export interface CliOptions {
  mode: "public" | "local";
  repo?: string;
  pr?: string;
  local?: string;
  base?: string;
  head?: string;
  formats: ReportFormat[];
  out: string;
  configPath?: string;
  ignorePath?: string;
  languages?: CliLanguage[];
  maxFiles: number;
  maxBytes: number;
  maxDepth: number;
  failOn: FailOn;
  quiet: boolean;
  verbose: boolean;
  noCache: boolean;
  cacheDir?: string;
}

export function parseArgs(args: string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === "--no-cache" || arg === "--quiet" || arg === "--verbose") { result.set(arg.slice(2), "true"); continue; }
    if (!arg.startsWith("--")) throw new ChangeTraceInputError("INVALID_INPUT", `Unexpected argument: ${arg.slice(0, 80)}`);
    const equals = arg.indexOf("=");
    if (equals > 2) {
      const name = arg.slice(2, equals);
      const value = arg.slice(equals + 1);
      if (!value) throw new ChangeTraceInputError("INVALID_INPUT", `Missing value for --${name}.`);
      result.set(name, value);
      continue;
    }
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new ChangeTraceInputError("INVALID_INPUT", `Missing value for ${arg}.`);
    result.set(arg.slice(2), value);
    index++;
  }
  return result;
}

/** Validates the complete LLD §17.2 flag surface and derives bounded analyzer limits. */
export function parseCliOptions(raw: Map<string, string>): CliOptions {
  for (const name of raw.keys()) if (!ANALYZE_FLAGS.has(name)) throw new ChangeTraceInputError("INVALID_INPUT", `Unknown option: --${name}`);
  for (const name of BOOLEAN_FLAGS) if (raw.has(name) && raw.get(name) !== "true") throw new ChangeTraceInputError("INVALID_INPUT", `--${name} does not accept a value.`);

  const quiet = raw.has("quiet"), verbose = raw.has("verbose");
  if (quiet && verbose) throw new ChangeTraceInputError("INVALID_INPUT", "--quiet and --verbose cannot be combined.");
  const noCache = raw.has("no-cache"), cacheDir = pathOption(raw, "cache-dir");
  if (noCache && cacheDir !== undefined) throw new ChangeTraceInputError("INVALID_INPUT", "--no-cache and --cache-dir cannot be combined.");

  const local = raw.get("local"), repo = raw.get("repo"), pr = raw.get("pr"), base = raw.get("base"), head = raw.get("head");
  if (local !== undefined) {
    if (repo !== undefined || pr !== undefined) throw new ChangeTraceInputError("INVALID_INPUT", "--repo/--pr cannot be combined with --local.");
    if (!local) throw new ChangeTraceInputError("INVALID_INPUT", "--local requires a repository path.");
    if (!base) throw new ChangeTraceInputError("INVALID_INPUT", "Local analysis requires --base <revision>.");
  } else {
    if (!repo || !pr) throw new ChangeTraceInputError("INVALID_INPUT", "Public analysis requires --repo <https://github.com/owner/repo> and --pr <number>, or use --local with --base.");
    if (base !== undefined || head !== undefined) throw new ChangeTraceInputError("INVALID_INPUT", "--base/--head are only valid with --local.");
    if (!/^[1-9]\d*$/.test(pr) || !Number.isSafeInteger(Number(pr))) throw new ChangeTraceInputError("INVALID_PR_NUMBER", "Enter a positive whole-number pull request number.");
  }

  const out = raw.get("out") ?? "./changetrace-report";
  if (!out) throw new ChangeTraceInputError("INVALID_INPUT", "--out requires a non-empty path prefix.");
  const failOn = parseFailOn(raw.get("fail-on"));
  const languages = parseLanguages(raw.get("languages"));
  const configPath = pathOption(raw, "config"), ignorePath = pathOption(raw, "ignore");
  const mode = local !== undefined ? "local" : "public";
  const maxFiles = parseIntegerOption(raw.get("max-files"), mode === "local" ? 10_000 : 3_000, 1, mode === "local" ? 50_000 : 3_000);
  const maxBytes = parseIntegerOption(raw.get("max-bytes"), 250 * 1024 * 1024, 1, 1024 * 1024 * 1024);
  const maxDepth = parseIntegerOption(raw.get("max-depth"), 5, 1, 10);

  return {
    mode, formats: parseFormats(raw.get("format")), out, maxFiles, maxBytes, maxDepth, failOn, quiet, verbose, noCache,
    ...(repo === undefined ? {} : { repo }), ...(pr === undefined ? {} : { pr }), ...(local === undefined ? {} : { local }),
    ...(base === undefined ? {} : { base }), ...(head === undefined ? {} : { head }),
    ...(configPath === undefined ? {} : { configPath }), ...(ignorePath === undefined ? {} : { ignorePath }),
    ...(languages === undefined ? {} : { languages }), ...(cacheDir === undefined ? {} : { cacheDir })
  };
}

export function parseIntegerOption(value: string | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw new ChangeTraceInputError("INVALID_INPUT", "Numeric limit flags must be whole numbers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw new ChangeTraceInputError("INVALID_INPUT", `Numeric limit must be between ${min} and ${max}.`);
  return parsed;
}

export function parseFormats(value: string | undefined): ReportFormat[] {
  const formats = (value ?? "json,md").split(",").map((item) => item.trim()).filter(Boolean);
  if (!formats.length || formats.some((format) => format !== "json" && format !== "md")) throw new ChangeTraceInputError("INVALID_INPUT", "--format accepts json, md, or json,md.");
  return [...new Set(formats)] as ReportFormat[];
}

export function parseFailOn(value: string | undefined): FailOn {
  const failOn = value ?? "never";
  if (!(["critical", "high", "never"] as string[]).includes(failOn)) throw new ChangeTraceInputError("INVALID_INPUT", "--fail-on accepts critical, high, or never.");
  return failOn as FailOn;
}

export function parseLanguages(value: string | undefined): CliLanguage[] | undefined {
  if (value === undefined) return undefined;
  const languages = value.split(",").map((item) => item.trim()).filter(Boolean);
  if (!languages.length) throw new ChangeTraceInputError("INVALID_INPUT", "--languages requires java, typescript, javascript, or a comma-separated subset.");
  const invalid = languages.filter((language) => language !== "java" && language !== "typescript" && language !== "javascript");
  if (invalid.length) throw new ChangeTraceInputError("INVALID_INPUT", `Unsupported --languages value: ${invalid[0]!.slice(0, 40)}. Java, TypeScript and JavaScript are supported.`);
  return [...new Set(languages)] as CliLanguage[];
}

function pathOption(raw: Map<string, string>, name: string): string | undefined {
  const value = raw.get(name);
  if (value === undefined) return undefined;
  if (!value || value.length > 4_096 || value.includes("\0")) throw new ChangeTraceInputError("INVALID_INPUT", `--${name} requires a bounded local path.`);
  return value;
}
