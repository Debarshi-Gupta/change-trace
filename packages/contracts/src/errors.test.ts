import { describe, expect, it } from "vitest";
import { ERROR_TAXONOMY, formatSafeError, sanitizeErrorMessage, toSafeError } from "./errors.js";

describe("shared safe error taxonomy", () => {
  it("covers every documented code with a retryable flag and guidance", () => {
    for (const [code, value] of Object.entries(ERROR_TAXONOMY)) {
      expect(code).toMatch(/^[A-Z][A-Z0-9_]+$/);
      expect(typeof value.retryable).toBe("boolean");
      expect(value.guidance.length).toBeGreaterThan(10);
    }
    expect(ERROR_TAXONOMY.GITHUB_RATE_LIMITED!.retryable).toBe(true);
    expect(ERROR_TAXONOMY.INVALID_INPUT!.retryable).toBe(false);
  });

  it("keeps the stable code, retryable flag and correlation ID without leaking a stack trace", () => {
    const error = Object.assign(new Error("GitHub failed\n    at fetch (https://internal.example/token)"), { code: "GITHUB_API_UNAVAILABLE" });
    const safe = toSafeError(error, "INTERNAL_ERROR", "run-42");
    expect(safe).toMatchObject({ code: "GITHUB_API_UNAVAILABLE", retryable: true, correlationId: "run-42" });
    expect(safe.message).not.toContain("at fetch");
    expect(formatSafeError(safe)).toContain("retryable: yes");
  });

  it("redacts common token, password and bearer shapes", () => {
    const sanitized = sanitizeErrorMessage("token=ghp_abcdefghijklmnopqrstuvwxyz1234 password=hunter2 Bearer abcdefghijklmnop");
    expect(sanitized).not.toContain("ghp_");
    expect(sanitized).not.toContain("hunter2");
    expect(sanitized).not.toContain("abcdefghijklmnop");
    expect(sanitized).toContain("[redacted]");
  });

  it("maps unknown failures to an explicit internal code instead of inventing success", () => {
    expect(toSafeError("boom").code).toBe("INTERNAL_ERROR");
    expect(toSafeError(Object.assign(new Error("x"), { code: "SOMETHING_NEW" }))).toMatchObject({ code: "SOMETHING_NEW", retryable: false });
  });
});
