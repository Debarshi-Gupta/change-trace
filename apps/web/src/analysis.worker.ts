import { parseZipSnapshot, BROWSER_ARCHIVE_LIMITS } from "@changetrace/runtime-browser";

interface WorkerInput { id: string; archive: ArrayBuffer; sha: string; }
const workerScope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<WorkerInput>) => void) | null;
  postMessage: (message: unknown, transfer: Transferable[]) => void;
};
workerScope.onmessage = async (event: MessageEvent<WorkerInput>) => {
  const { id, archive, sha } = event.data;
  try {
    const snapshot = await parseZipSnapshot(new Uint8Array(archive), sha, BROWSER_ARCHIVE_LIMITS);
    const transfer = snapshot.files.map((file) => file.bytes.buffer as ArrayBuffer);
    workerScope.postMessage({ id, ok: true, snapshot }, transfer);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Snapshot archive could not be processed.";
    const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "ARCHIVE_INVALID";
    workerScope.postMessage({ id, ok: false, code, message }, []);
  }
};
