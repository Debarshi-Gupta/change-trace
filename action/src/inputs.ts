export interface ActionInputs {
  repository: string;
  pullNumber: string;
  config: string;
  maxFiles: number;
  maxBytes: number;
  maxDepth: number;
  formats: ("json" | "md")[];
  failOn: "critical" | "high" | "never";
}

const MAX_FILES = 3_000;
const MAX_BYTES = 1024 * 1024 * 1024;

/** The repository input is required for manual dispatch; the event environment is only a pull_request default. */
export function resolveRepositoryInput(explicit: string, eventName: string, environmentRepository: string | undefined): string {
  if (explicit.trim()) return explicit.trim();
  return eventName === "pull_request" ? (environmentRepository ?? "").trim() : "";
}

export function resolveActionInputs(raw: Record<string, string>, event: { name: string; pullRequestNumber?: number }): ActionInputs {
  const repository = (raw.repository || "").trim();
  const pullNumber = (raw["pull-number"] || (event.name === "pull_request" ? String(event.pullRequestNumber ?? "") : "")).trim();
  if (!repository) throw new Error("A repository is required. Manual dispatch must provide the repository input.");
  if (repository.length > 200 || repository.includes("\0")) throw new Error("repository must be a bounded owner/repository identifier or HTTPS URL.");
  if (!pullNumber) throw new Error("A repository and pull-number are required. Manual dispatch must provide both inputs; arbitrary SHAs are not accepted.");
  if (!/^[1-9]\d*$/.test(pullNumber) || Number(pullNumber) > 2_147_483_647) throw new Error("pull-number must be a positive whole number.");

  const formats = (raw.format || "json,md").split(",").map((format) => format.trim()).filter(Boolean);
  if (!formats.length || formats.some((format) => format !== "json" && format !== "md")) throw new Error("format must be json, md, or json,md.");

  const failOn = raw["fail-on"] || "never";
  if (!(["critical", "high", "never"] as string[]).includes(failOn)) throw new Error("fail-on must be critical, high, or never.");

  const config = (raw.config || ".changetrace.yml").trim();
  if (!config || config.length > 4_096 || config.includes("\0") || config.startsWith("/") || /^[A-Za-z]:/.test(config) || config.split(/[\\/]/).some((segment) => segment === "..")) {
    throw new Error("config must be a bounded workspace-relative path.");
  }

  return {
    repository, pullNumber, config,
    maxFiles: bounded(raw["max-files"], 2_000, 1, MAX_FILES, "max-files"),
    maxBytes: bounded(raw["max-bytes"], 250 * 1024 * 1024, 1, MAX_BYTES, "max-bytes"),
    maxDepth: bounded(raw["max-depth"], 5, 1, 10, "max-depth"),
    formats: [...new Set(formats)] as ("json" | "md")[],
    failOn: failOn as ActionInputs["failOn"]
  };
}

function bounded(value: string | undefined, fallback: number, min: number, max: number, name: string): number {
  if (value === undefined || value.trim() === "") return fallback;
  if (!/^\d+$/.test(value.trim())) throw new Error(`${name} must be a whole number.`);
  const parsed = Number(value.trim());
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw new Error(`${name} must be between ${min} and ${max}.`);
  return parsed;
}
