import { describe, expect, it, vi } from "vitest";
import { fetchGitHubArchive, parseFullName } from "./index.js";

const repository = parseFullName("acme/widget")!;
const sha = "a".repeat(40);

describe("Node archive runtime", () => {
  it("rejects non-immutable refs before making a request", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(fetchGitHubArchive(repository, "main", 100, fetcher)).rejects.toMatchObject({ code: "INVALID_SHA" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("counts streamed bytes when the server omits Content-Length", async () => {
    const body = new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(new Uint8Array([1, 2, 3])); controller.close(); } });
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(body, { status: 200 }));
    await expect(fetchGitHubArchive(repository, sha, 2, fetcher)).rejects.toMatchObject({ code: "ARCHIVE_TOO_LARGE" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("accepts a bounded archive after a redirect to an allowlisted host", async () => {
    const bytes = new Uint8Array([4, 5, 6]);
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: { Location: "https://codeload.github.com/acme/widget/legacy.zip/" + sha } }))
      .mockResolvedValueOnce(new Response(bytes, { status: 200 }));
    await expect(fetchGitHubArchive(repository, sha, 3, fetcher)).resolves.toEqual(bytes);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("rejects redirects to untrusted hosts", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 302, headers: { Location: "https://example.invalid/archive.zip" } }));
    await expect(fetchGitHubArchive(repository, sha, 100, fetcher)).rejects.toMatchObject({ code: "ARCHIVE_REDIRECT_REJECTED" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("retries a transient 503 archive once before returning bounded bytes (CT-059)", async () => {
    const bytes = new Uint8Array([7, 7, 7]);
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("bad gateway", { status: 503 }))
      .mockResolvedValueOnce(new Response(bytes, { status: 200 }));
    await expect(fetchGitHubArchive(repository, sha, 3, fetcher, undefined, sleep)).resolves.toEqual(bytes);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([500]);
  });

  it("bounds archive retries to one attempt and never retries classified failures (CT-059)", async () => {
    const sleep = vi.fn<(ms: number) => Promise<void>>().mockResolvedValue(undefined);
    const persisting = vi.fn<typeof fetch>().mockResolvedValue(new Response("bad gateway", { status: 503 }));
    await expect(fetchGitHubArchive(repository, sha, 100, persisting, undefined, sleep)).rejects.toMatchObject({ code: "GITHUB_ARCHIVE_UNAVAILABLE" });
    expect(persisting).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1);

    const missing = vi.fn<typeof fetch>().mockResolvedValue(new Response("Not Found", { status: 404 }));
    await expect(fetchGitHubArchive(repository, sha, 100, missing, undefined, sleep)).rejects.toMatchObject({ code: "HEAD_COMMIT_UNAVAILABLE" });
    expect(missing).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledTimes(1);
  });
});
