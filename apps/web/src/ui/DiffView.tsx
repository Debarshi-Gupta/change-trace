import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, FileCode2 } from "lucide-react";
import type { AnalysisReport } from "@changetrace/contracts";

interface PatchLine { kind: "context" | "added" | "removed" | "meta"; text: string; oldLine?: number; newLine?: number; }

/** Parses a bounded unified patch into display rows; never executes or evaluates patch text. */
export function parsePatch(patch: string): PatchLine[] {
  const rows: PatchLine[] = [];
  let oldLine = 0, newLine = 0;
  for (const raw of patch.split(/\r?\n/)) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (hunk) { oldLine = Number(hunk[1]); newLine = Number(hunk[2]); rows.push({ kind: "meta", text: raw }); continue; }
    if (raw.startsWith("diff ") || raw.startsWith("index ") || raw.startsWith("--- ") || raw.startsWith("+++ ") || raw.startsWith("\\ No newline")) { rows.push({ kind: "meta", text: raw }); continue; }
    if (raw.startsWith("+")) { rows.push({ kind: "added", text: raw.slice(1), newLine }); newLine += 1; continue; }
    if (raw.startsWith("-")) { rows.push({ kind: "removed", text: raw.slice(1), oldLine }); oldLine += 1; continue; }
    rows.push({ kind: "context", text: raw.startsWith(" ") ? raw.slice(1) : raw, oldLine, newLine }); oldLine += 1; newLine += 1;
  }
  return rows;
}

export function hunkCount(patch: string): number { return patch.split(/\r?\n/).filter((line) => line.startsWith("@@")).length; }

function languageFor(path: string): string {
  if (/\.(?:java)$/i.test(path)) return "Java";
  if (/\.(?:tsx?)$/i.test(path)) return "TypeScript";
  if (/\.(?:jsx?|mjs|cjs)$/i.test(path)) return "JavaScript";
  if (/\.(?:ya?ml)$/i.test(path)) return "YAML";
  if (/\.(?:json)$/i.test(path)) return "JSON";
  if (/\.(?:sql)$/i.test(path)) return "SQL";
  if (/\.(?:md)$/i.test(path)) return "Markdown";
  return "text";
}

export function DiffView({ report, patches }: { report: AnalysisReport; patches: Record<string, string> }) {
  const [selectedId, setSelectedId] = useState<string | null>(report.changes[0]?.id ?? null);
  const [mode, setMode] = useState<"unified" | "split">("unified");
  const [hunkIndex, setHunkIndex] = useState(0);
  const selected = report.changes.find((change) => change.id === selectedId) ?? report.changes[0];
  const path = selected ? selected.newPath ?? selected.oldPath ?? "" : "";
  const patch = selected ? patches[path] : undefined;
  const rows = useMemo(() => patch ? parsePatch(patch) : [], [patch]);
  const hunks = useMemo(() => rows.filter((row) => row.kind === "meta" && row.text.startsWith("@@")), [rows]);
  const activeHunk = hunks[Math.min(hunkIndex, Math.max(0, hunks.length - 1))];

  function step(delta: number) { setHunkIndex((current) => Math.max(0, Math.min(hunks.length - 1, current + delta))); }

  return <section className="panel table-panel diff-panel">
    <div className="panel-heading simple"><div><div className="panel-kicker">BASE / HEAD DIFF</div><h2>Files changed in this pull request</h2></div><div className="diff-mode" role="group" aria-label="Diff layout"><button type="button" className={mode === "unified" ? "active" : ""} aria-pressed={mode === "unified"} onClick={() => setMode("unified")}>Unified</button><button type="button" className={mode === "split" ? "active" : ""} aria-pressed={mode === "split"} onClick={() => setMode("split")}>Side by side</button></div></div>
    <div className="disclaimer-note">PR patch text stays in this page's temporary memory and is excluded from report downloads and cache. Preview is capped at 256 KiB per file, 1 MiB total and 1,000 lines. Code is never executed.</div>
    <div className="patch-file-list">
      {report.changes.map((change) => <button type="button" key={change.id} onClick={() => { setSelectedId(change.id); setHunkIndex(0); }} className={`test-row patch-file-select ${selected?.id === change.id ? "selected" : ""}`} aria-pressed={selected?.id === change.id}>
        <span className="test-icon"><FileCode2 size={16} /></span>
        <span><strong>{change.newPath ?? change.oldPath}</strong><small>{change.status} · {change.category} · {change.patchAvailable ? "patch available" : "patch unavailable"}</small></span>
        <span className="diff-stat">+{change.additions ?? 0} −{change.deletions ?? 0}</span>
      </button>)}
      {!report.changes.length && <p className="section-note">No content differences were found in the selected files.</p>}
    </div>
    {selected && <section className="patch-preview" aria-live="polite">
      <div className="patch-heading"><div><h3>{path}</h3><span className="section-note">{languageFor(path)} · {selected.symbolChanges.length ? selected.symbolChanges.map((symbol) => `${symbol.kind} ${symbol.name}`).join(", ") : "no symbol summary"}</span></div>{patch && hunks.length > 0 && <div className="hunk-nav" aria-label="Hunk navigation"><button type="button" aria-label="Previous hunk" onClick={() => step(-1)} disabled={hunkIndex === 0}><ChevronUp size={15} /></button><span>{Math.min(hunkIndex + 1, hunks.length)} / {hunks.length}</span><button type="button" aria-label="Next hunk" onClick={() => step(1)} disabled={hunkIndex >= hunks.length - 1}><ChevronDown size={15} /></button></div>}</div>
      {selected.symbolChanges.length > 0 && <div className="symbol-summary">{selected.symbolChanges.map((symbol) => <span key={symbol.id} className={`confidence ${symbol.confidence.toLowerCase()}`}>{symbol.kind} {symbol.name}</span>)}</div>}
      {patch ? <>
        {activeHunk && <p className="hunk-caption">Active hunk: <code>{activeHunk.text}</code></p>}
        {mode === "unified" ? <pre className="report-preview patch-code" role="region" aria-label={`Unified patch for ${path}`}><code>{rows.map((row, index) => <span key={index} className={`patch-line ${row.kind}`}>{row.kind === "added" ? "+" : row.kind === "removed" ? "-" : " "}{row.text}{"\n"}</span>)}</code></pre>
          : <div className="split-diff" role="region" aria-label={`Side-by-side patch for ${path}`}><div><h4>Base</h4><pre className="report-preview"><code>{rows.filter((row) => row.kind !== "added").map((row, index) => <span key={index} className={`patch-line ${row.kind}`}>{row.oldLine ? `${row.oldLine} ` : "  "}{row.text}{"\n"}</span>)}</code></pre></div><div><h4>Head</h4><pre className="report-preview"><code>{rows.filter((row) => row.kind !== "removed").map((row, index) => <span key={index} className={`patch-line ${row.kind}`}>{row.newLine ? `${row.newLine} ` : "  "}{row.text}{"\n"}</span>)}</code></pre></div></div>}
      </> : <p className="section-note">No bounded PR patch text is available for this file. ChangeTrace still provides the file status, category, line counts, graph links, and source evidence.</p>}
      {selected.limitations.length > 0 && <ul className="limitation-list">{selected.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul>}
    </section>}
  </section>;
}
