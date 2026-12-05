import { ChangeTraceInputError } from "@changetrace/github-client";

export function parseArgs(args: string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === "--no-cache" || arg === "--quiet" || arg === "--verbose") { result.set(arg.slice(2), "true"); continue; }
    if (!arg.startsWith("--")) continue;
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new ChangeTraceInputError("INVALID_INPUT", `Missing value for ${arg}.`);
    result.set(arg.slice(2), value); index++;
  }
  return result;
}

export function parseIntegerOption(value: string | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw new ChangeTraceInputError("INVALID_INPUT", "Numeric limit flags must be whole numbers.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw new ChangeTraceInputError("INVALID_INPUT", `Numeric limit must be between ${min} and ${max}.`);
  return parsed;
}

export function parseFormats(value: string | undefined): ("json" | "md")[] {
  const formats = (value ?? "json,md").split(",").map((item) => item.trim()).filter(Boolean);
  if (!formats.length || formats.some((format) => format !== "json" && format !== "md")) throw new ChangeTraceInputError("INVALID_INPUT", "--format accepts json, md, or json,md.");
  return formats as ("json" | "md")[];
}
