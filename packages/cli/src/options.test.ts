import { describe, expect, it } from "vitest";
import { parseArgs, parseFormats, parseIntegerOption } from "./options.js";

describe("CLI options", () => {
  it("parses supported flags and rejects missing values", () => {
    expect([...parseArgs(["--repo", "https://github.com/acme/api", "--quiet"]).entries()]).toEqual([["repo", "https://github.com/acme/api"], ["quiet", "true"]]);
    expect(() => parseArgs(["--pr", "--repo"])).toThrow(/Missing value/);
  });
  it("validates report formats", () => {
    expect(parseFormats(undefined)).toEqual(["json", "md"]);
    expect(parseFormats("md")).toEqual(["md"]);
    expect(() => parseFormats("html")).toThrow(/--format accepts/);
  });
  it("bounds numeric limits", () => {
    expect(parseIntegerOption("300", 100, 1, 500)).toBe(300);
    expect(() => parseIntegerOption("1.5", 100, 1, 500)).toThrow(/whole numbers/);
    expect(() => parseIntegerOption("501", 100, 1, 500)).toThrow(/between/);
  });
});
