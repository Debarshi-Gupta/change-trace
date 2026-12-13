import { describe, expect, it } from "vitest";
import { parseArgs, parseCliOptions, parseFailOn, parseFormats, parseIntegerOption, parseLanguages } from "./options.js";

const analyze = (...args: string[]) => parseCliOptions(parseArgs(args));

describe("CLI options", () => {
  it("parses the complete local flag surface", () => {
    const options = analyze("--local", ".", "--base", "main", "--head", "feature", "--format", "md", "--out", "reports/impact", "--config", "config.yml", "--ignore", ".changetraceignore", "--languages", "java,typescript,java", "--no-cache", "--verbose", "--max-files", "500", "--max-bytes", "4096", "--max-depth", "3", "--fail-on", "high");
    expect(options).toEqual({
      mode: "local", local: ".", base: "main", head: "feature", formats: ["md"], out: "reports/impact",
      configPath: "config.yml", ignorePath: ".changetraceignore", languages: ["java", "typescript"],
      maxFiles: 500, maxBytes: 4096, maxDepth: 3, failOn: "high", quiet: false, verbose: true, noCache: true
    });
  });

  it("parses public mode and applies documented defaults", () => {
    const options = analyze("--repo", "https://github.com/acme/api", "--pr", "42");
    expect(options).toMatchObject({ mode: "public", repo: "https://github.com/acme/api", pr: "42", formats: ["json", "md"], out: "./changetrace-report", maxFiles: 3000, maxBytes: 250 * 1024 * 1024, maxDepth: 5, failOn: "never", quiet: false, verbose: false, noCache: false });
    expect(analyze("--local", ".", "--base", "main").maxFiles).toBe(10_000);
  });

  it("rejects unknown, malformed and conflicting flags", () => {
    expect(() => analyze("--local", ".", "--base", "main", "--future", "1")).toThrow(/Unknown option/);
    expect(() => analyze("--local", ".", "--base", "main", "--quiet", "--verbose")).toThrow(/cannot be combined/);
    expect(() => analyze("--local", ".", "--base", "main", "--no-cache", "--cache-dir", "cache")).toThrow(/cannot be combined/);
    expect(() => analyze("--local", ".", "--base", "main", "--languages", "python")).toThrow(/Unsupported --languages/);
    expect(() => analyze("--local", ".", "--base", "main", "--cache-dir")).toThrow(/Missing value/);
    expect(() => analyze("--repo", "https://github.com/acme/api", "--pr", "42", "--base", "main")).toThrow(/only valid with --local/);
    expect(() => analyze("--local", ".", "--base", "main", "--repo", "https://github.com/acme/api")).toThrow(/cannot be combined/);
    expect(() => analyze("--repo", "https://github.com/acme/api", "--pr", "0")).toThrow(/positive whole-number/);
    expect(() => analyze("--local", ".", "--base", "main", "--fail-on", "sometimes")).toThrow(/--fail-on accepts/);
  });

  it("bounds numeric limits per mode", () => {
    expect(parseIntegerOption(undefined, 100, 1, 500)).toBe(100);
    expect(() => parseIntegerOption("1.5", 100, 1, 500)).toThrow(/whole numbers/);
    expect(() => parseIntegerOption("501", 100, 1, 500)).toThrow(/between/);
    expect(() => analyze("--repo", "https://github.com/acme/api", "--pr", "1", "--max-files", "3001")).toThrow(/between/);
    expect(() => analyze("--local", ".", "--base", "main", "--max-depth", "11")).toThrow(/between/);
  });

  it("validates formats, fail-on and language subsets", () => {
    expect(parseFormats(undefined)).toEqual(["json", "md"]);
    expect(parseFormats("md,json,md")).toEqual(["md", "json"]);
    expect(() => parseFormats("html")).toThrow(/--format accepts/);
    expect(parseFailOn("critical")).toBe("critical");
    expect(parseLanguages("typescript,javascript")).toEqual(["typescript", "javascript"]);
    expect(parseLanguages(undefined)).toBeUndefined();
    expect(() => parseLanguages("java,tsx")).toThrow(/Unsupported/);
    expect(() => parseLanguages(" , ")).toThrow(/requires/);
  });
});
