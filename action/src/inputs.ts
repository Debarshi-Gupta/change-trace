export interface ActionInputs {
  repository: string;
  pullNumber: string;
  maxFiles: number;
  maxBytes: number;
  formats: ("json" | "md")[];
  failOn: "critical" | "high" | "never";
}

export function resolveActionInputs(raw: Record<string, string>, event: { name: string; pullRequestNumber?: number }): ActionInputs {
  const repository = raw.repository || "";
  const pullNumber = raw["pull-number"] || (event.name === "pull_request" ? String(event.pullRequestNumber ?? "") : "");
  if (!repository || !pullNumber) throw new Error("A repository and pull-number are required. Manual dispatch must provide both inputs; arbitrary SHAs are not accepted.");
  const formats = (raw.format || "json,md").split(",").map((format) => format.trim()).filter(Boolean);
  if (!formats.length || formats.some((format) => format !== "json" && format !== "md")) throw new Error("format must be json, md, or json,md.");
  const failOn = raw["fail-on"] || "never";
  if (!( ["critical", "high", "never"] as string[]).includes(failOn)) throw new Error("fail-on must be critical, high, or never.");
  return {
    repository, pullNumber,
    maxFiles: parseBounded(raw["max-files"] || "2000", 2_000, 1, 3_000),
    maxBytes: parseBounded(raw["max-bytes"] || "262144000", 250 * 1024 * 1024, 1, 1024 * 1024 * 1024),
    formats: formats as ("json" | "md")[],
    failOn: failOn as ActionInputs["failOn"]
  };
}

function parseBounded(value: string, fallback: number, minimum: number, maximum: number): number {
  const parsed = Number(value || fallback);
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum) throw new Error(`Numeric input must be between ${minimum} and ${maximum}.`);
  return parsed;
}
