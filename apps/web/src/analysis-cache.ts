import { AnalysisReportSchema, type AnalysisReport, type RepositoryRef } from "@changetrace/contracts";
import { TREE_SITTER_GRAMMAR_VERSIONS, TREE_SITTER_RUNTIME_VERSION } from "@changetrace/parser-adapters";

const DB_NAME = "changetrace-cache";
const DB_VERSION = 1;
const STORE = "reports";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 10;
const MAX_BYTES = 100 * 1024 * 1024;
const ENGINE_VERSION = "0.1.0";
const CONFIG_FINGERPRINT = "default-config-v1";

interface CacheEntry { key: string; createdAt: number; lastUsedAt: number; sizeBytes: number; report: AnalysisReport; }
export interface CacheResult { report?: AnalysisReport; notice?: string; }

export async function readCachedAnalysis(repository: RepositoryRef, baseSha: string, headSha: string, pullNumber: number): Promise<CacheResult> {
  const db = await openDatabase();
  if (!db) return { notice: "Browser storage is unavailable; this analysis will run without the optional local cache." };
  try {
    const key = await cacheKey(repository, baseSha, headSha, pullNumber);
    const entry = await readEntry(db, key);
    if (!entry) return {};
    if (Date.now() - entry.createdAt > TTL_MS || !validCachedReport(entry, repository, baseSha, headSha, pullNumber)) {
      await deleteEntry(db, key);
      return {};
    }
    entry.lastUsedAt = Date.now();
    await writeEntry(db, entry);
    return { report: entry.report };
  } catch {
    return { notice: "The local cache could not be read; analysis will continue without it." };
  } finally { db.close(); }
}

export async function writeCachedAnalysis(repository: RepositoryRef, report: AnalysisReport): Promise<CacheResult> {
  const db = await openDatabase();
  if (!db) return { notice: "Browser storage is unavailable; the report was not cached." };
  try {
    const key = await cacheKey(repository, report.pullRequest.baseSha, report.pullRequest.headSha, report.pullRequest.number);
    const payload = JSON.stringify(report), sizeBytes = new TextEncoder().encode(payload).byteLength;
    if (sizeBytes > MAX_BYTES) return { notice: "The report exceeds the local cache limit; it remains available for download." };
    const now = Date.now();
    await writeEntry(db, { key, createdAt: now, lastUsedAt: now, sizeBytes, report });
    const entries = (await getAllEntries(db)).filter((entry) => entry.key !== key && Number.isFinite(entry.createdAt) && Number.isFinite(entry.lastUsedAt) && Number.isFinite(entry.sizeBytes) && entry.sizeBytes >= 0 && entry.sizeBytes <= MAX_BYTES && now - entry.createdAt <= TTL_MS);
    entries.push({ key, createdAt: now, lastUsedAt: now, sizeBytes, report });
    entries.sort((a, b) => b.lastUsedAt - a.lastUsedAt || a.key.localeCompare(b.key));
    let total = 0;
    const keep = new Set<string>();
    for (const entry of entries) {
      if (keep.size >= MAX_ENTRIES || total + entry.sizeBytes > MAX_BYTES) continue;
      keep.add(entry.key); total += entry.sizeBytes;
    }
    await deleteExcept(db, keep);
    return {};
  } catch {
    return { notice: "The report is ready, but browser storage was unavailable or full; analysis was not affected." };
  } finally { db.close(); }
}

export async function clearAnalysisCache(): Promise<CacheResult> {
  const db = await openDatabase();
  if (!db) return { notice: "Browser storage is unavailable; there is no local cache to clear." };
  try { await clearEntries(db); return {}; }
  catch { return { notice: "The local cache could not be cleared by this browser." }; }
  finally { db.close(); }
}

export async function analysisCacheKey(repository: RepositoryRef, baseSha: string, headSha: string, pullNumber: number): Promise<string> {
  return cacheKey(repository, baseSha, headSha, pullNumber);
}

async function cacheKey(repository: RepositoryRef, baseSha: string, headSha: string, pullNumber: number): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("Secure hashing is unavailable.");
  const canonical = JSON.stringify({ repository: repository.canonicalUrl, pullNumber, baseSha, headSha, config: CONFIG_FINGERPRINT, schema: "1.0", engine: ENGINE_VERSION, runtime: TREE_SITTER_RUNTIME_VERSION, grammar: TREE_SITTER_GRAMMAR_VERSIONS });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function validCachedReport(entry: CacheEntry, repository: RepositoryRef, baseSha: string, headSha: string, pullNumber: number): boolean {
  const parsed = AnalysisReportSchema.safeParse(entry.report);
  return parsed.success && entry.sizeBytes >= 0 && entry.sizeBytes <= MAX_BYTES &&
    parsed.data.repository.url === repository.canonicalUrl && parsed.data.pullRequest.number === pullNumber && parsed.data.pullRequest.baseSha === baseSha && parsed.data.pullRequest.headSha === headSha &&
    parsed.data.engine.version === ENGINE_VERSION && parsed.data.engine.parserVersions["web-tree-sitter"] === TREE_SITTER_RUNTIME_VERSION &&
    parsed.data.engine.parserVersions.java === TREE_SITTER_GRAMMAR_VERSIONS.java &&
    parsed.data.engine.parserVersions.typescript === TREE_SITTER_GRAMMAR_VERSIONS.typescript &&
    parsed.data.engine.parserVersions.tsx === TREE_SITTER_GRAMMAR_VERSIONS.tsx &&
    parsed.data.engine.parserVersions.javascript === TREE_SITTER_GRAMMAR_VERSIONS.javascript;
}

function openDatabase(): Promise<IDBDatabase | undefined> {
  if (typeof indexedDB === "undefined") return Promise.resolve(undefined);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "key" }); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(undefined);
      request.onblocked = () => resolve(undefined);
    } catch { resolve(undefined); }
  });
}

function readEntry(db: IDBDatabase, key: string): Promise<CacheEntry | undefined> { return requestResult(db.transaction(STORE, "readonly").objectStore(STORE).get(key)); }
function getAllEntries(db: IDBDatabase): Promise<CacheEntry[]> { return requestResult(db.transaction(STORE, "readonly").objectStore(STORE).getAll()); }
async function writeEntry(db: IDBDatabase, entry: CacheEntry): Promise<void> { await transactionDone(db, "readwrite", (store) => store.put(entry)); }
async function deleteEntry(db: IDBDatabase, key: string): Promise<void> { await transactionDone(db, "readwrite", (store) => store.delete(key)); }
async function deleteExcept(db: IDBDatabase, keep: Set<string>): Promise<void> { await transactionDone(db, "readwrite", (store) => { const request = store.openCursor(); request.onsuccess = () => { const cursor = request.result; if (!cursor) return; if (!keep.has(String(cursor.key))) cursor.delete(); cursor.continue(); }; return request; }); }
async function clearEntries(db: IDBDatabase): Promise<void> { await transactionDone(db, "readwrite", (store) => store.clear()); }
function requestResult<T>(request: IDBRequest<T>): Promise<T> { return new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }
function transactionDone(db: IDBDatabase, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error);
    try { action(transaction.objectStore(STORE)); } catch (error) { transaction.abort(); reject(error); }
  });
}
