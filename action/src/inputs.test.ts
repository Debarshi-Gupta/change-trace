import { describe, expect, it } from "vitest";
import { resolveActionInputs, resolveRepositoryInput } from "./inputs.js";

describe("GitHub Action inputs", () => {
  it("never falls back to GITHUB_REPOSITORY on manual dispatch", () => {
    expect(resolveRepositoryInput("", "workflow_dispatch", "acme/orders")).toBe("");
    expect(resolveRepositoryInput("", "pull_request", "acme/orders")).toBe("acme/orders");
    expect(resolveRepositoryInput("acme/explicit", "workflow_dispatch", "acme/orders")).toBe("acme/explicit");
  });

  it("uses only the pull_request event number when no explicit PR number is set", () => {
    expect(resolveActionInputs({ repository: "acme/api" }, { name: "pull_request", pullRequestNumber: 42 }).pullNumber).toBe("42");
    expect(() => resolveActionInputs({ repository: "acme/api" }, { name: "workflow_dispatch" })).toThrow(/both inputs/);
  });

  it("requires repository and pull-number for manual dispatch", () => {
    expect(() => resolveActionInputs({}, { name: "workflow_dispatch" })).toThrow(/repository is required/i);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "" }, { name: "workflow_dispatch" })).toThrow(/both inputs/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "0" }, { name: "workflow_dispatch" })).toThrow(/positive whole number/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "1e3" }, { name: "workflow_dispatch" })).toThrow(/positive whole number/);
  });

  it("validates outputs, thresholds, configuration and resource bounds", () => {
    expect(resolveActionInputs({ repository: "acme/api", "pull-number": "3", format: "md,json,md", config: "config/changetrace.yml", "max-files": "300", "max-bytes": "1048576", "max-depth": "7", "fail-on": "high" }, { name: "" })).toMatchObject({ formats: ["md", "json"], config: "config/changetrace.yml", maxFiles: 300, maxBytes: 1_048_576, maxDepth: 7, failOn: "high" });
    expect(resolveActionInputs({ repository: "acme/api", "pull-number": "3" }, { name: "" })).toMatchObject({ config: ".changetrace.yml", maxFiles: 2_000, maxBytes: 250 * 1024 * 1024, maxDepth: 5, formats: ["json", "md"], failOn: "never" });
  });

  it("rejects invalid formats, fail-on values and out-of-range bounds", () => {
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", format: "html" }, { name: "" })).toThrow(/format must be/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", "fail-on": "sometimes" }, { name: "" })).toThrow(/fail-on must be/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", "max-files": "3001" }, { name: "" })).toThrow(/between/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", "max-files": "1.5" }, { name: "" })).toThrow(/whole number/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", "max-bytes": String(1024 * 1024 * 1024 + 1) }, { name: "" })).toThrow(/between/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", "max-depth": "11" }, { name: "" })).toThrow(/between/);
  });

  it("rejects configuration paths that escape the workspace", () => {
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", config: "../secret.yml" }, { name: "" })).toThrow(/workspace-relative/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", config: "C:/secret.yml" }, { name: "" })).toThrow(/workspace-relative/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", config: "/etc/passwd" }, { name: "" })).toThrow(/workspace-relative/);
  });
});
