/**
 * Single capability matrix consumed by the CLI `capabilities` command and the web Capabilities screen.
 * Keep this declarative and runtime-neutral: it is a disclosure surface, not a feature switch.
 */

export interface CapabilityItem { readonly title: string; readonly detail: string; }
export interface UnsupportedItem { readonly name: string; readonly detail: string; }
export interface CapabilityLimit { readonly name: string; readonly value: string; }
export interface ConfidenceMeaning { readonly level: "CONFIRMED" | "PROBABLE" | "POSSIBLE" | "UNKNOWN"; readonly meaning: string; }

export interface CapabilityMatrix {
  readonly engineVersion: string;
  readonly schemaVersion: string;
  readonly supported: readonly CapabilityItem[];
  readonly unsupported: readonly UnsupportedItem[];
  readonly limits: readonly CapabilityLimit[];
  readonly confidence: readonly ConfidenceMeaning[];
  readonly retention: string;
  readonly versionTie: string;
}

export const CAPABILITY_MATRIX: CapabilityMatrix = {
  engineVersion: "0.1.0",
  schemaVersion: "1.0",
  supported: [
    { title: "GitHub.com public repositories", detail: "Public repository and pull request metadata with immutable base/head SHAs." },
    { title: "Java, TypeScript, TSX and JavaScript syntax", detail: "Parsed with versioned Tree-sitter WASM grammars; syntax-aware and bounded, not a compiler." },
    { title: "Local immutable Git comparison", detail: "CLI and Action bundle analyze base/head commits without checkout or repository commands." },
    { title: "OpenAPI 3.0/3.1 subset", detail: "Bounded same-document comparison with local references only." },
    { title: "Evidence-bearing impact graph", detail: "Unique local imports, selected inheritance/call links, candidate tests, bounded migration classification and a deterministic risk heuristic." }
  ],
  unsupported: [
    { name: "Python", detail: "no grammar is bundled; changed Python files are unsupported and disclosed, never guessed." },
    { name: "AsyncAPI", detail: "event documents are detected as event contracts but channels, messages and producer/consumer compatibility are not analyzed. UNKNOWN is not LOW." },
    { name: "Runtime and framework resolution", detail: "no DI, reflection, dynamic imports, compiler classpaths, type checking or runtime behavior." },
    { name: "Test execution and coverage claims", detail: "candidate tests are not run; supplied reports are revision-matched or marked stale." },
    { name: "Semantic database compatibility", detail: "DROP/TRUNCATE and uncertain DDL are classified, but dialect semantics and data loss are not proven." },
    { name: "Release approval", detail: "the risk index is a review heuristic, not a safety or failure probability." }
  ],
  limits: [
    { name: "Public GitHub only", value: "Owner/repository and pull request number; no private repositories or tokens in public mode." },
    { name: "Changed files", value: "Browser 100; CLI/Action up to GitHub's 3,000-file cap with explicit truncation." },
    { name: "Archive", value: "15 MiB compressed, 20,000 entries, 1,500 selected files, 20 MiB extracted text, 512 KiB per file." },
    { name: "Parsing", value: "Syntax only, bounded nodes per file; at most 10,000 parsed files in the Node runtime with PARSE_CAP disclosure." },
    { name: "Graph", value: "15,000 nodes / 60,000 edges, stable truncation order; reverse impact is also bounded." },
    { name: "Time", value: "Fixture target <= 2 s; live target <= 90 s and hard stop at 150 s in the browser." }
  ],
  confidence: [
    { level: "CONFIRMED", meaning: "Direct syntax or document evidence in the indexed snapshot." },
    { level: "PROBABLE", meaning: "A unique local match or convention, with a named alternative explanation." },
    { level: "POSSIBLE", meaning: "A heuristic name/path match that may be unrelated." },
    { level: "UNKNOWN", meaning: "Evidence is missing or the area is unsupported. UNKNOWN is not LOW." }
  ],
  retention: "Reports contain paths, line ranges, snapshot SHAs and evidence kinds, never source excerpts. The optional browser cache stores report metadata only, keyed by repository, pull request, immutable SHAs, default configuration, schema, engine and grammar versions. It expires after seven days, retains at most ten reports or 100 MiB, and can be disabled or cleared. No account, token or server-side source storage is used.",
  versionTie: "Capabilities, reports and the browser cache key are tied to engine 0.1.0, schema 1.0 and the pinned Tree-sitter runtime and grammar versions. A report produced by another version is not silently reused."
};
