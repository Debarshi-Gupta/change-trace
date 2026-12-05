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
  it("streams a permitted immutable archive route and sets exact CORS", async () => {
    const upstream = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "Content-Length": "3" } }));
    vi.stubGlobal("fetch", upstream);
    const response = await worker.fetch(new Request(`https://worker.example/archive/v1/acme/orders/${"a".repeat(40)}`, { headers: { Origin: "https://app.example" } }), env);
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://app.example");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(String(upstream.mock.calls[0]?.[0])).toContain("api.github.com/repos/acme/orders/zipball/");
  });
  it("rejects redirects to hosts outside the GitHub allowlist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { Location: "https://evil.example/archive.zip" } })));
    const response = await worker.fetch(new Request(`https://worker.example/archive/v1/acme/orders/${"b".repeat(40)}`), env);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "UPSTREAM_REDIRECT_REJECTED" });
  });
});
