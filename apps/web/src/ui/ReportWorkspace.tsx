import { lazy, Suspense, useState } from "react";
import { ArrowRight, Check, CircleHelp, Download, FileCode2, GitPullRequest, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import type { AnalysisReport } from "@changetrace/contracts";
import { renderMarkdown } from "@changetrace/reporting";
import { DiffView } from "./DiffView.js";
import { EvidenceDrawer } from "./EvidenceDrawer.js";
import { Findings } from "./Findings.js";
// The graph library is only fetched when the impact route is first opened.
const GraphView = lazy(() => import("./GraphView.js").then((module) => ({ default: module.GraphView })));

type Screen = "overview" | "findings" | "impact" | "changes" | "contracts" | "tests" | "evidence" | "report";

export function ReportWorkspace({ report, patches, mode, onHome, onDownload }: { report: AnalysisReport; patches: Record<string, string>; mode: "sample" | "live"; onHome: () => void; onDownload: (format: "json" | "md") => void }) {
  const [screen, setScreen] = useState<Screen>("overview");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(report.graph.edges[0]?.id ?? null);
  const top = report.findings[0];

  function selectNode(id: string) { setSelectedNodeId(id); setScreen("impact"); }
  function selectEdge(id: string) { setSelectedEdgeId(id); setScreen("impact"); }

  return <main className="results-shell">
    <header className="topbar">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); onHome(); }}><span className="brand-mark"><GitPullRequest size={19} /></span>ChangeTrace</a>
      <div className="result-context"><span className={`mode-pill ${mode}`}>{mode === "sample" ? <><Sparkles size={13} /> PRECOMPUTED SAMPLE</> : "LIVE ANALYSIS"}</span><span className="repo-label">{report.repository.owner}/{report.repository.name}</span><span className="pr-label">PR #{report.pullRequest.number}</span></div>
      <div className="top-actions"><button className="icon-button" aria-label="Download JSON" onClick={() => onDownload("json")}><Download size={16} /></button><button className="outline-button sm" onClick={onHome}>New analysis</button></div>
    </header>
    {mode === "sample" && <div className="sample-notice"><Sparkles size={15} /> Precomputed synthetic scenario. This report does not represent a live repository scan.</div>}
    <section className="report-heading">
      <div><div className="eyebrow">PULL REQUEST IMPACT REPORT <span className="separator">/</span> {report.pullRequest.state.toUpperCase()}</div><h1>{report.pullRequest.title}</h1>
        <div className="sha-row"><span><span className="sha-dot base" /> base <code>{report.pullRequest.baseSha.slice(0, 12)}</code></span><ArrowRight size={14} /><span><span className="sha-dot head" /> head <code>{report.pullRequest.headSha.slice(0, 12)}</code></span><span className={`partial-pill ${report.completeness.status.toLowerCase()}`}>{report.completeness.status} ANALYSIS</span></div>
      </div>
      <div className="report-downloads"><button className="download-button" onClick={() => onDownload("json")}><Download size={15} /> JSON</button><button className="download-button" onClick={() => onDownload("md")}><Download size={15} /> Markdown</button></div>
    </section>
    <CompletenessBanner report={report} />
    <section className="score-card">
      <div className="score-main"><div className="score-label">RELEASE REVIEW</div><div className="score-row"><span className="risk-chip"><TriangleAlert size={16} /> {report.risk.recommendation.replaceAll("_", " ")}</span><strong>{report.risk.index}<small>/100</small></strong><span className="score-caveat">{report.risk.caveat}</span></div></div>
      <div className="stat-grid"><div><strong>{report.summary.impactedServices}</strong><span>impacted services</span></div><div><strong>{report.summary.contractsChanged}</strong><span>contract changes</span></div><div><strong>{report.summary.candidateTests}</strong><span>candidate tests</span></div><div><strong>{report.findings.length}</strong><span>findings</span></div></div>
      <div className="top-finding"><span className={`severity-dot ${(top?.severity ?? "unknown").toLowerCase()}`} /><div><span className="mini-label">{top ? "TOP FINDING" : "ANALYSIS SCOPE"}</span><strong>{top?.title ?? "No findings from available evidence"}</strong><span>{top?.ruleId ?? "Unsupported analysis is disclosed above."}</span></div>{top && <button className="icon-button" aria-label="Open findings" onClick={() => setScreen("findings")}><ArrowRight size={16} /></button>}</div>
    </section>
    <nav className="report-tabs" aria-label="Analysis sections">{(["overview", "findings", "impact", "changes", "contracts", "tests", "evidence", "report"] as const).map((item) => <button key={item} className={screen === item ? "active" : ""} aria-current={screen === item ? "page" : undefined} onClick={() => setScreen(item)}>{label(item)}</button>)}</nav>

    {screen === "overview" && <section className="content-grid">
      <div className="panel table-panel"><div className="panel-heading simple"><div><div className="panel-kicker">REVIEW SUMMARY</div><h2>Evidence-backed review surface</h2></div></div><div className="overview-grid">
        <div><strong>{report.summary.changedFiles}</strong><span>changed files</span></div><div><strong>{report.summary.changedSymbols}</strong><span>changed symbols</span></div><div><strong>{report.graph.edges.length}</strong><span>graph edges</span></div><div><strong>{report.graph.impactPaths.length}</strong><span>impact paths</span></div><div><strong>{report.completeness.unsupportedFiles}</strong><span>unsupported files</span></div><div><strong>{report.diagnostics.counters.parsedFiles ?? 0}</strong><span>parsed files</span></div>
      </div>
      <div className="disclaimer-note"><ShieldCheck size={16} /> Immutable snapshots {report.pullRequest.baseSha.slice(0, 12)} → {report.pullRequest.headSha.slice(0, 12)}. Code was inspected statically and never executed. Tests were not run.</div>
      <h3>What to review first</h3>
      <ol className="review-list">{report.findings.slice(0, 5).map((finding) => <li key={finding.id}><button type="button" className="link-button" onClick={() => setScreen("findings")}><span className={`severity-dot ${finding.severity.toLowerCase()}`} />{finding.title} <small>{finding.ruleId}</small></button></li>)}{!report.findings.length && <li><CircleHelp size={15} /> No finding was produced from the supported evidence; inspect the disclosed limits.</li>}</ol>
      </div>
      <aside className="side-stack"><div className="panel evidence-panel"><div className="panel-kicker">ANALYSIS COVERAGE</div><h3>{report.completeness.status}</h3><p>Changed files: {report.summary.changedFiles}. Unsupported: {report.completeness.unsupportedFiles}. Ignored: {report.completeness.ignoredFiles}. Parser errors: {report.completeness.parserErrors}.</p><ul>{report.completeness.truncations.map((item) => <li key={`truncation-${item}`}>{item}</li>)}{report.completeness.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div><div className="panel direction-panel"><CircleHelp size={17} /><div><strong>{report.graph.impactPaths.length ? "Impact paths are bounded" : "No dependents resolved"}</strong><p>{report.graph.impactPaths.length ? "Open the impact graph to inspect provenance and the synchronized keyboard list." : "An empty graph means this analysis did not resolve a supported dependency path. It does not prove that no consumers exist."}</p></div></div></aside>
    </section>}

    {screen === "findings" && <Findings report={report} onSelectNode={selectNode} onSelectEdge={selectEdge} />}

    {screen === "impact" && <section className="content-grid"><div className="panel graph-panel"><div className="panel-heading"><div><div className="panel-kicker">EVIDENCE-BEARING GRAPH</div><h2>Impact graph</h2></div></div><div className="graph-legend"><span><i className="legend-circle changed" /> Changed</span><span><i className="legend-circle service" /> Service / node</span><span><i className="legend-line confirmed" /> Confirmed</span><span><i className="legend-line probable" /> Probable / possible</span></div><Suspense fallback={<p className="section-note" role="status">Loading the lazily bundled impact graph…</p>}><GraphView report={report} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} /></Suspense><h3>Dependency edges</h3>{report.graph.edges.map((edge) => <button type="button" className={`contract-card evidence-select ${selectedEdgeId === edge.id ? "selected" : ""}`} key={edge.id} onClick={() => setSelectedEdgeId(edge.id)} aria-pressed={selectedEdgeId === edge.id}><span className={`confidence ${edge.confidence.toLowerCase()}`}>{edge.confidence}</span><strong>{report.graph.nodes.find((node) => node.id === edge.from)?.label ?? edge.from} → {report.graph.nodes.find((node) => node.id === edge.to)?.label ?? edge.to}</strong><span>{edge.type} · {edge.detector} · rule {edge.ruleVersion}</span></button>)}{!report.graph.edges.length && <p className="section-note">No supported source dependency edges were resolved for these snapshots.</p>}</div><EvidenceDrawer report={report} selectedEdgeId={selectedEdgeId} selectedNodeId={selectedNodeId} onSelectEdge={setSelectedEdgeId} /></section>}

    {screen === "changes" && <DiffView report={report} patches={patches} />}

    {screen === "contracts" && <section className="panel table-panel"><div className="panel-heading simple"><div><div className="panel-kicker">OPENAPI COMPATIBILITY</div><h2>Contract changes to review</h2></div></div>{report.contracts.map((contract) => <article className="contract-card" key={contract.id}><div className="contract-title"><span className={`severity-pill ${contract.severity.toLowerCase()}`}>{contract.severity}</span><div><strong>{contract.ruleId.replaceAll("-", " ").toLowerCase()}</strong><span>{contract.confidence} · {contract.operation ?? "operation not identified"}{contract.specPath ? ` · ${contract.specPath}` : ""}</span></div></div><p>{contract.schema ?? "Schema detail not available."}</p><div className="evidence-pair">{report.evidence.filter((evidence) => contract.evidenceIds.includes(evidence.evidenceId)).map((evidence) => <span key={evidence.evidenceId}><code>{evidence.path} · {evidence.snapshotSha.slice(0, 12)}</code></span>)}</div>{contract.limitations.map((limitation) => <p key={limitation} className="section-note">{limitation}</p>)}</article>)}{!report.contracts.length && <p className="section-note">No supported OpenAPI change was identified. AsyncAPI event documents are detected but explicitly not analyzed.</p>}</section>}

    {screen === "tests" && <section className="panel table-panel"><div className="panel-heading simple"><div><div className="panel-kicker">STATIC TEST DISCOVERY</div><h2>Candidate tests to inspect</h2></div></div><div className="disclaimer-note"><CircleHelp size={16} /> These are candidate tests only. ChangeTrace did not execute them and makes no pass/fail claim.</div>{report.recommendedTests.map((test) => <div className="test-row" key={`rec-${test.id}`}><div className="test-icon"><FileCode2 size={16} /></div><div><strong>{test.path}</strong><span>rank {test.rank} · {test.association} · {test.reason}</span></div><span className={`confidence ${test.confidence.toLowerCase()}`}>{test.confidence}</span></div>)}{!report.recommendedTests.length && report.candidateTests.map((test) => <div className="test-row" key={test.id}><div className="test-icon"><FileCode2 size={16} /></div><div><strong>{test.path}</strong><span>{test.framework} · {test.association}</span></div><span className={`confidence ${test.confidence.toLowerCase()}`}>{test.confidence}</span></div>)}<h3>Coverage revision evidence</h3>{report.coverageEvidence.map((coverage) => <article className="contract-card" key={coverage.id}><div className="contract-title"><span className={`confidence ${coverage.revisionStatus.toLowerCase()}`}>{coverage.revisionStatus}</span><div><strong>{coverage.reportPath}</strong><span>{coverage.hitLines} changed-line hits · report SHA-256 {coverage.reportSha256}</span></div></div><p>{coverage.limitation}</p></article>)}{!report.coverageEvidence.length && <p className="section-note">No LCOV or JaCoCo report was found in the head snapshot. Coverage was not inferred.</p>}{report.verificationGaps.map((gap) => <div className="verification-gap" key={gap.id}><CircleHelp size={17} /><span><strong>Verification gap</strong>{gap.message}</span></div>)}</section>}

    {screen === "evidence" && <section className="panel table-panel"><div className="panel-heading simple"><div><div className="panel-kicker">EVIDENCE REFERENCES</div><h2>Paths, snapshots and hashes</h2></div></div><p className="section-note">Reports never include source excerpts. When a source snapshot was unavailable, the path, snapshot SHA and evidence kind remain visible — no stale excerpt is shown.</p><div className="evidence-table">{report.evidence.map((item) => <div key={item.evidenceId} className="evidence-row"><code>{item.evidenceId}</code><span>{item.path}{item.startLine ? `:${item.startLine}${item.startColumn ? `:${item.startColumn}` : ""}` : ""}</span><span>Snapshot {item.snapshotSha}</span><span>{item.evidenceKind}</span><span>{item.excerptHash ?? "no excerpt retained"}</span></div>)}</div>{!report.evidence.length && <p className="section-note">No evidence references were emitted for this report.</p>}</section>}

    {screen === "report" && <section className="panel table-panel"><div className="panel-heading simple"><div><div className="panel-kicker">EXPORT</div><h2>Download this analysis report</h2></div></div><p className="section-note">Reports include the analyzed commit SHAs, engine version, completeness, limitations, findings and evidence references. Source excerpts and executed-test claims are not included.</p><div className="export-actions"><button className="primary-button" onClick={() => onDownload("json")}><Download size={16} /> Download JSON</button><button className="outline-button" onClick={() => onDownload("md")}><Download size={16} /> Download Markdown</button></div><pre className="report-preview">{renderMarkdown(report).slice(0, 4_000)}</pre></section>}

    <footer className="results-footer"><span><ShieldCheck size={14} /> Code is never executed · Tests are not run</span><span>Engine {report.engine.version} · Schema {report.schemaVersion} · {report.completeness.supportedLanguages.join(", ") || "no supported language detected"}</span></footer>
  </main>;
}

function label(screen: Screen): string {
  return { overview: "Overview", findings: "Findings", impact: "Impact graph", changes: "Changes", contracts: "Contracts", tests: "Tests", evidence: "Evidence", report: "Report" }[screen];
}

function CompletenessBanner({ report }: { report: AnalysisReport }) {
  const tone = report.completeness.status === "COMPLETE" ? "complete" : report.completeness.status === "PARTIAL" ? "partial" : "insufficient";
  return <section className={`completeness-banner ${tone}`} aria-label="Completeness">
    <div className="completeness-status"><span>{report.completeness.status}</span><strong>{report.completeness.status === "COMPLETE" ? "The supported evidence set is complete." : report.completeness.status === "PARTIAL" ? "A disclosed limit applies to this report." : "Evidence is insufficient for a reliable supported conclusion."}</strong></div>
    <ul>{report.completeness.truncations.map((item) => <li key={item}>{item}</li>)}{!report.completeness.truncations.length && report.completeness.limitations.slice(0, 3).map((item) => <li key={item}>{item}</li>)}{report.diagnostics.warnings.slice(0, 3).map((item) => <li key={`warning-${item}`}><strong>Notice:</strong> {item}</li>)}</ul>
    <span className="not-executed"><Check size={14} /> Not executed: tests and repository code</span>
  </section>;
}
