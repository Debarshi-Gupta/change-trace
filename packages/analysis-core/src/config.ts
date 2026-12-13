import { z } from "zod";
import { parseDocument } from "yaml";

const relativePaths = z.array(z.string().min(1).refine((value) => !value.startsWith("/") && !value.includes("\\") && !value.split("/").includes(".."), "Paths must be repository-relative and cannot traverse upward."));
const language = z.enum(["java", "typescript", "javascript", "tsx"]);
const mapping = z.object({ roots: relativePaths.optional(), language: z.array(language).optional(), apiSpecs: relativePaths.optional(), consumes: z.array(z.object({ service: z.string().min(1), operation: z.string().optional() }).strict()).optional() }).passthrough();
export const ChangeTraceConfigSchema = z.object({
  version: z.literal(1),
  services: z.record(z.string(), mapping).optional(),
  modules: z.record(z.string(), z.object({ roots: relativePaths.optional() }).passthrough()).optional(),
  ignore: z.object({ paths: relativePaths.optional() }).passthrough().optional(),
  analysis: z.object({ maxImpactDepth: z.number().int().min(1).max(10).optional(), includePossibleEdges: z.boolean().optional(), maxFiles: z.number().int().min(1).max(10_000).optional(), maxSourceBytes: z.number().int().min(1).max(500 * 1024 * 1024).optional() }).passthrough().optional(),
  languageOverrides: z.record(z.string(), language).optional(), apiSpecs: relativePaths.optional(), coverage: z.object({ currentReports: relativePaths.optional() }).passthrough().optional(), provider: z.record(z.string(), z.unknown()).optional(), consumes: z.array(z.record(z.string(), z.unknown())).optional(), tests: z.array(z.record(z.string(), z.unknown())).optional()
}).passthrough();
export type ChangeTraceConfig = z.infer<typeof ChangeTraceConfigSchema>;
export interface ConfigValidation { config?: ChangeTraceConfig; errors: string[]; warnings: string[]; }

/** Validates declarative YAML only; no expressions, hooks, remote references, or repository code are evaluated. */
export function validateChangeTraceConfig(text: string): ConfigValidation {
  const document = parseDocument(text, { uniqueKeys: true });
  const errors = document.errors.map((error) => error.message);
  if (errors.length) return { errors, warnings: [] };
  const raw: unknown = document.toJS({ maxAliasCount: 0 });
  const parsed = ChangeTraceConfigSchema.safeParse(raw);
  if (!parsed.success) return { errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "config"}: ${issue.message}`), warnings: [] };
  return { config: parsed.data, errors: [], warnings: collectUnknownKeys(raw, ChangeTraceConfigSchema, "") };
}

function collectUnknownKeys(value: unknown, schema: z.ZodType, path: string): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const shape = "shape" in schema && typeof schema.shape === "object" ? schema.shape as Record<string, z.ZodType> : undefined;
  if (!shape) return [];
  const object = value as Record<string, unknown>, warnings: string[] = [];
  for (const [key, child] of Object.entries(object)) {
    const childPath = path ? `${path}.${key}` : key;
    const childSchema = shape[key];
    if (!childSchema) warnings.push(`Unknown config key: ${childPath}`);
    else warnings.push(...collectUnknownKeys(child, unwrap(childSchema), childPath));
  }
  return warnings;
}
function unwrap(schema: z.ZodType): z.ZodType { let current = schema; while ("unwrap" in current && typeof current.unwrap === "function") current = current.unwrap() as z.ZodType; return current; }
