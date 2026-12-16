interface Env { ALLOWED_ORIGINS?: string; MAX_ARCHIVE_BYTES?: string; MAX_REDIRECTS?: string; }
const ALLOWED_REDIRECT_HOSTS = new Set(["api.github.com", "github.com", "codeload.github.com", "objects.githubusercontent.com"]);
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const REPO = /^[A-Za-z0-9_.-]{1,100}$/;
const SHA = /^[a-fA-F0-9]{40}$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const allowedOrigins = (env.ALLOWED_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    const cors: Record<string, string> = { "Vary": "Origin", "X-Content-Type-Options": "nosniff" };
    if (origin && allowedOrigins.includes(origin)) cors["Access-Control-Allow-Origin"] = origin;
    if (request.method === "OPTIONS") {
      if (!origin || !allowedOrigins.includes(origin) || (url.pathname !== "/health" && !/^\/archive\/v1\/[^/]+\/[^/]+\/[a-fA-F0-9]{40}$/.test(url.pathname))) return new Response(null, { status: 403, headers: cors });
      cors["Access-Control-Allow-Methods"] = "GET, OPTIONS";
      cors["Access-Control-Allow-Headers"] = "Accept";
      cors["Access-Control-Max-Age"] = "600";
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "GET") return json({ error: "METHOD_NOT_ALLOWED" }, 405, cors);
    if (url.pathname === "/health" && !url.search) return json({ status: "ok", version: "0.1.0" }, 200, cors);
    if (url.search) return json({ error: "QUERY_NOT_ALLOWED" }, 400, cors);
    if (origin && !allowedOrigins.includes(origin)) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, cors);
    if (/%2f|%5c|%2e/i.test(url.pathname) || url.pathname.includes("\\")) return json({ error: "INVALID_PATH" }, 400, cors);
    const match = /^\/archive\/v1\/([^/]+)\/([^/]+)\/([^/]+)$/.exec(url.pathname);
    if (!match) return json({ error: "NOT_FOUND" }, 404, cors);
    const [, owner, repo, sha] = match;
    if (!OWNER.test(owner!) || !REPO.test(repo!) || repo === "." || repo === ".." || !SHA.test(sha!)) return json({ error: "INVALID_ARCHIVE_REQUEST" }, 400, cors);
    const maxBytes = parsePositive(env.MAX_ARCHIVE_BYTES, 15 * 1024 * 1024);
    const maxRedirects = Math.min(3, parsePositive(env.MAX_REDIRECTS, 3));
    let upstream = new URL(`https://api.github.com/repos/${encodeURIComponent(owner!)}/${encodeURIComponent(repo!)}/zipball/${encodeURIComponent(sha!)}`);
    let response: Response | undefined;
    for (let redirect = 0; redirect <= maxRedirects; redirect++) {
      if (!isAllowedUpstreamHost(upstream.hostname) || upstream.protocol !== "https:") return json({ error: "UPSTREAM_REDIRECT_REJECTED" }, 502, cors);
      try { response = await fetch(upstream, { method: "GET", redirect: "manual", headers: { Accept: "application/vnd.github+json", "User-Agent": "ChangeTrace/0.1.0" } }); }
      catch { return json({ error: "UPSTREAM_UNAVAILABLE" }, 502, cors); }
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get("Location");
      if (!location || redirect === maxRedirects) return json({ error: "UPSTREAM_REDIRECT_REJECTED" }, 502, cors);
      try { upstream = new URL(location, upstream); } catch { return json({ error: "UPSTREAM_REDIRECT_REJECTED" }, 502, cors); }
    }
    if (!response) return json({ error: "UPSTREAM_UNAVAILABLE" }, 502, cors);
    if (!response.ok) {
      const status = response.status === 404 ? 404 : response.status === 403 || response.status === 429 ? 429 : response.status >= 500 ? 502 : 502;
      return json({ error: status === 404 ? "ARCHIVE_NOT_FOUND" : status === 429 ? "UPSTREAM_RATE_LIMITED" : "UPSTREAM_UNAVAILABLE" }, status, cors);
    }
    const length = Number(response.headers.get("Content-Length"));
    if (Number.isFinite(length) && length > maxBytes) return json({ error: "ARCHIVE_TOO_LARGE" }, 413, cors);
    if (!response.body) return json({ error: "UPSTREAM_UNAVAILABLE" }, 502, cors);
    // Content-Length is only an early rejection hint. Count the actual stream
    // and retain at most the configured limit so absent or inaccurate headers
    // cannot bypass the archive cap. Buffering is bounded and ephemeral; the
    // Worker never persists or parses the archive.
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const item = await reader.read();
        if (item.done) break;
        total += item.value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          return json({ error: "ARCHIVE_TOO_LARGE" }, 413, cors);
        }
        chunks.push(item.value);
      }
    } catch {
      return json({ error: "UPSTREAM_UNAVAILABLE" }, 502, cors);
    } finally {
      reader.releaseLock();
    }
    const archive = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      archive.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const headers = new Headers(cors);
    headers.set("Content-Type", "application/zip");
    headers.set("Cache-Control", "public, max-age=300");
    headers.set("Content-Disposition", `attachment; filename="${owner}-${repo}-${sha}.zip"`);
    headers.set("Content-Length", String(total));
    return new Response(archive, { status: 200, headers });
  }
};

function json(value: unknown, status: number, headers: Record<string, string>): Response { return new Response(JSON.stringify(value), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); }
function parsePositive(value: string | undefined, fallback: number): number { const parsed = Number(value); return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback; }
function isAllowedUpstreamHost(host: string): boolean { return ALLOWED_REDIRECT_HOSTS.has(host) || host.endsWith(".githubusercontent.com"); }
