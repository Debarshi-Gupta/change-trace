import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "./index";

const env = { ALLOWED_ORIGINS: "https://app.example", MAX_ARCHIVE_BYTES: "1000", MAX_REDIRECTS: "2" };
afterEach(() => vi.unstubAllGlobals());
describe("archive worker request boundary", () => {
  it("serves a minimal health response", async () => {
    const response = await worker.fetch(new Request("https://worker.example/health"), env);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", version: "0.1.0" });
  });
  it("rejects arbitrary origins, methods, queries, and encoded paths", async () => {
    expect((await worker.fetch(new Request("https://worker.example/health", { method: "POST" }), env)).status).toBe(405);
    expect((await worker.fetch(new Request("https://worker.example/archive/v1/a/b/" + "a".repeat(40) + "?url=https://evil.test"), env)).status).toBe(400);
    expect((await worker.fetch(new Request("https://worker.example/archive/v1/a%2fb/c/" + "a".repeat(40)), env)).status).toBe(400);
    expect((await worker.fetch(new Request("https://worker.example/archive/v1/a/b/" + "a".repeat(40), { headers: { Origin: "https://evil.test" } }), env)).status).toBe(403);
  });
  it("limits preflight to allowed origins and recognized routes", async () => {
    const headers = { Origin: "https://app.example", "Access-Control-Request-Method": "GET" };
    expect((await worker.fetch(new Request("https://worker.example/health", { method: "OPTIONS", headers }), env)).status).toBe(204);
    expect((await worker.fetch(new Request("https://worker.example/unknown", { method: "OPTIONS", headers }), env)).status).toBe(403);
    expect((await worker.fetch(new Request("https://worker.example/health", { method: "OPTIONS", headers: { Origin: "https://evil.test" } }), env)).status).toBe(403);
    expect((await worker.fetch(new Request("https://worker.example/health", { method: "OPTIONS" }), env)).status).toBe(403);
  });
  it.each([
    "/archive/v1/acme/repo/not-a-sha",
    `/archive/v1/_bad/repo/${"a".repeat(40)}`,
    `/archive/v1/acme/../repo/${"a".repeat(40)}`,
    "/archive/v1/acme%5crepo/repo/" + "a".repeat(40)
  ])("rejects invalid archive route %s", async (path) => {
    const response = await worker.fetch(new Request(`https://worker.example${path}`), env);
    expect([400, 404]).toContain(response.status);
  });
  it("streams a permitted immutable archive route and sets exact CORS", async () => {
    const upstream = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Length": "3" } }));
    vi.stubGlobal("fetch", upstream);
    const response = await worker.fetch(new Request(`https://worker.example/archive/v1/acme/orders/${"a".repeat(40)}`, { headers: { Origin: "https://app.example" } }), env);
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://app.example");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(String(upstream.mock.calls[0]?.[0])).toContain("api.github.com/repos/acme/orders/zipball/");
  });
  it.each([
    ["absent", undefined, 3, 200],
    ["inaccurate low", "1", 1001, 413],
    ["exact limit", "1000", 1000, 200],
    ["absent over limit", undefined, 1001, 413]
  ] as const)("enforces the actual archive byte cap with %s Content-Length", async (_label, contentLength, actualBytes, expectedStatus) => {
    const headers = contentLength === undefined ? {} : { "Content-Length": contentLength };
    const upstream = vi.fn().mockResolvedValue(new Response(new Uint8Array(actualBytes), { status: 200, headers }));
    vi.stubGlobal("fetch", upstream);
    const response = await worker.fetch(new Request(`https://worker.example/archive/v1/acme/orders/${"c".repeat(40)}`), env);
    expect(response.status).toBe(expectedStatus);
    if (expectedStatus === 413) {
      expect(await response.json()).toEqual({ error: "ARCHIVE_TOO_LARGE" });
    } else {
      expect(Number(response.headers.get("Content-Length"))).toBe(actualBytes);
      expect((await response.arrayBuffer()).byteLength).toBe(actualBytes);
    }
  });
  it("cancels the upstream stream when the actual byte cap is crossed", async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(1001));
      },
      cancel() {
        cancelled = true;
      }
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status: 200 })));
    const response = await worker.fetch(new Request(`https://worker.example/archive/v1/acme/orders/${"d".repeat(40)}`), env);
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "ARCHIVE_TOO_LARGE" });
    expect(cancelled).toBe(true);
  });
  it("rejects redirects to hosts outside the GitHub allowlist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { Location: "https://evil.example/archive.zip" } })));
    const response = await worker.fetch(new Request(`https://worker.example/archive/v1/acme/orders/${"b".repeat(40)}`), env);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "UPSTREAM_REDIRECT_REJECTED" });
  });
  it("maps upstream errors and fetch failures without exposing upstream bodies", async () => {
    const url = `https://worker.example/archive/v1/acme/orders/${"e".repeat(40)}`;
    for (const [upstreamStatus, expectedStatus, expectedCode] of [[404, 404, "ARCHIVE_NOT_FOUND"], [403, 429, "UPSTREAM_RATE_LIMITED"], [503, 502, "UPSTREAM_UNAVAILABLE"]] as const) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("upstream-secret", { status: upstreamStatus })));
      const response = await worker.fetch(new Request(url), env);
      expect(response.status).toBe(expectedStatus);
      expect(await response.json()).toEqual({ error: expectedCode });
    }
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network secret")));
    const failed = await worker.fetch(new Request(url), env);
    expect(failed.status).toBe(502);
    expect(await failed.json()).toEqual({ error: "UPSTREAM_UNAVAILABLE" });
  });
  it("rejects missing/over-limit bodies and declared oversize before streaming", async () => {
    const url = `https://worker.example/archive/v1/acme/orders/${"f".repeat(40)}`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    expect((await worker.fetch(new Request(url), env)).status).toBe(502);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new Uint8Array(0), { status: 200, headers: { "Content-Length": "1001" } })));
    const oversize = await worker.fetch(new Request(url), env);
    expect(oversize.status).toBe(413);
    expect(await oversize.json()).toEqual({ error: "ARCHIVE_TOO_LARGE" });
  });
  it("follows an allowed redirect and rejects a redirect without Location", async () => {
    const url = `https://worker.example/archive/v1/acme/orders/${"9".repeat(40)}`;
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: { Location: "https://codeload.github.com/acme/orders/zip/" + "9".repeat(40) } }))
      .mockResolvedValueOnce(new Response(new Uint8Array([7]), { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    expect((await worker.fetch(new Request(url), env)).status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(2);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 302 })));
    const missing = await worker.fetch(new Request(url), env);
    expect(missing.status).toBe(502);
    expect(await missing.json()).toEqual({ error: "UPSTREAM_REDIRECT_REJECTED" });
  });
});
