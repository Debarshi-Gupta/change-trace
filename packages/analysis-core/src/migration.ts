export type MigrationClassification = "DESTRUCTIVE" | "UNCERTAIN" | "NONE";

export interface MigrationAssessment {
  classification: MigrationClassification;
  /** Stable rule labels for report disclosure; never source excerpts. */
  labels: string[];
}

/**
 * Bounded, syntax-aware migration statement classification.
 *
 * This deliberately does not claim SQL dialect semantics, data-loss proof, or runtime
 * compatibility. Only an unambiguous DROP/TRUNCATE is destructive; everything that could
 * be destructive depending on data or dialect remains UNCERTAIN.
 */
export function classifyMigration(text: string, limit = 128 * 1024): MigrationAssessment {
  const sql = sanitizeSql(text.slice(0, limit));
  const labels: string[] = [];
  if (/\bDROP\s+(?:TABLE|COLUMN|SCHEMA|DATABASE|INDEX|CONSTRAINT|VIEW)\b/.test(sql) || /\bTRUNCATE\s+(?:TABLE\s+)?[A-Za-z0-9_."`[\]]+/.test(sql)) labels.push("DROP_OR_TRUNCATE");
  if (labels.length) return { classification: "DESTRUCTIVE", labels: labels.sort() };
  if (/\bALTER\s+(?:TABLE\s+)?[A-Za-z0-9_."`[\]]+\s+ALTER\s+COLUMN\b[^;]{0,160}\b(?:TYPE|SET\s+NOT\s+NULL)\b/.test(sql)) labels.push("ALTER_COLUMN_TYPE_OR_NULLABILITY");
  if (/\bRENAME\s+(?:COLUMN|TABLE|CONSTRAINT)\b/.test(sql)) labels.push("RENAME");
  if (/\bADD\s+(?:COLUMN\s+)?[A-Za-z0-9_."`[\]]+[^;]{0,160}\bNOT\s+NULL\b/.test(sql) && !/\bDEFAULT\b/.test(sql)) labels.push("ADD_NOT_NULL_WITHOUT_DEFAULT");
  if (/\bDROP\s+CONSTRAINT\b/.test(sql)) labels.push("DROP_CONSTRAINT");
  if (labels.length) return { classification: "UNCERTAIN", labels: [...new Set(labels)].sort() };
  return { classification: "NONE", labels: [] };
}

/** Removes comments and quoted string bodies so classification cannot be driven by prose or literals. */
function sanitizeSql(value: string): string {
  return value
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n\r]*/g, " ")
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/"(?:[^"]|"")*"/g, '""')
    .toUpperCase();
}
