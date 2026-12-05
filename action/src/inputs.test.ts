import { describe, expect, it } from "vitest";
import { resolveActionInputs } from "./inputs.js";

describe("GitHub Action inputs", () => {
  it("uses only the pull_request event number when no explicit PR number is set", () => {
    expect(resolveActionInputs({ repository: "acme/api" }, { name: "pull_request", pullRequestNumber: 42 }).pullNumber).toBe("42");
    expect(() => resolveActionInputs({ repository: "acme/api" }, { name: "workflow_dispatch" })).toThrow(/pull-number are required/);
  });
  it("validates outputs, thresholds, and resource bounds", () => {
    expect(resolveActionInputs({ repository: "acme/api", "pull-number": "3", format: "md", "max-files": "300", "fail-on": "high" }, { name: "" })).toMatchObject({ formats: ["md"], maxFiles: 300, failOn: "high" });
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", format: "html" }, { name: "" })).toThrow(/format must be/);
    expect(() => resolveActionInputs({ repository: "acme/api", "pull-number": "3", "max-files": "3001" }, { name: "" })).toThrow(/between/);
  });
});
