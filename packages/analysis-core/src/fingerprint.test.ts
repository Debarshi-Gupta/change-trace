import { describe, expect, it } from "vitest";
import { canonicalJson, fingerprintConfig, sha256Hex } from "./fingerprint.js";

describe("config fingerprint", () => {
  it("matches standard SHA-256 vectors", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(sha256Hex("a".repeat(1_000))).toBe("41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3");
  });

  it("canonicalises object key order and omits undefined members", () => {
    expect(canonicalJson({ b: 2, a: 1, c: undefined })).toBe('{"a":1,"b":2}');
    expect(canonicalJson({ a: [1, { z: true, y: null }] })).toBe('{"a":[1,{"y":null,"z":true}]}');
  });

  it("is stable across equivalent configuration spellings but changes with content", () => {
    const parsedFirst = { version: 1, analysis: { maxDepth: 3 }, services: { api: { paths: ["services/api"] } } };
    const parsedReordered = { services: { api: { paths: ["services/api"] } }, analysis: { maxDepth: 3 }, version: 1 };
    expect(fingerprintConfig(parsedFirst)).toBe(fingerprintConfig(parsedReordered));
    expect(fingerprintConfig(parsedFirst)).toMatch(/^[0-9a-f]{64}$/);
    expect(fingerprintConfig(parsedFirst)).not.toBe(fingerprintConfig({ ...parsedFirst, analysis: { maxDepth: 4 } }));
    expect(fingerprintConfig(parsedFirst)).not.toBe(fingerprintConfig(null));
  });
});
