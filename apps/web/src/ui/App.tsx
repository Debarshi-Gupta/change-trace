import { useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowRight, BarChart3, Braces, Check, ChevronRight, CircleHelp, Download, FileCode2, GitPullRequest, Github, Search, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { normalizeRepositoryInput, GitHubPublicClient, ChangeTraceInputError } from "@changetrace/github-client";
import { renderMarkdown, serializeReport } from "@changetrace/reporting";
import { AnalysisReportSchema, type AnalysisReport, type PullRequestMeta, type RepositoryRef } from "@changetrace/contracts";
import type { ChangedFileInput } from "@changetrace/analysis-core";
import { BROWSER_ARCHIVE_LIMITS } from "@changetrace/runtime-browser";
import { clearAnalysisCache, readCachedAnalysis, writeCachedAnalysis } from "../analysis-cache.js";

const demoShaBase = "8f0d74c9f37a22eecdb54801d22b7b403110cb82";
const demoShaHead = "c1d92a3cbe90fa317d22bdc1c2d7181fda34ca81";
const demo: AnalysisReport = {
  schemaVersion: "1.0", reportId: "ct-sample-orders-contract", generatedAt: "2026-12-05T08:00:00.000Z",
  engine: { version: "0.1.0", parserVersions: { "tree-sitter-java": "not-loaded", "tree-sitter-typescript": "not-loaded" }, ruleSetVersion: "1.0" },
  repository: { host: "github.com", owner: "sample-org", name: "commerce-suite", url: "https://github.com/sample-org/commerce-suite", visibility: "public" },
  pullRequest: { number: 142, title: "Remove deprecated customer identifier", url: "https://github.com/sample-org/commerce-suite/pull/142", state: "open", draft: false, merged: false, baseSha: demoShaBase, headSha: demoShaHead, baseRef: "main", headRef: "remove-customer-id" },
  completeness: { status: "PARTIAL", supportedLanguages: ["java", "typescript"], unsupportedFiles: 3, ignoredFiles: 8, parserErrors: 0, truncations: [], limitations: ["This is a synthetic precomputed sample, not a live repository analysis.", "Runtime dependency injection is not fully resolved.", "Tests were discovered but not executed."] },
  summary: { changedFiles: 4, changedSymbols: 2, impactedServices: 2, impactedNodes: 3, contractsChanged: 1, candidateTests: 2, findingsBySeverity: { HIGH: 1, MEDIUM: 1, UNKNOWN: 1 } },
  changes: [{ id: "change:orders-openapi", status: "MODIFIED", oldPath: "contracts/orders.yaml", newPath: "contracts/orders.yaml", additions: 2, deletions: 4, patchAvailable: true, isGenerated: false, category: "CONTRACT", symbolChanges: [], limitations: [] }],
  evidence: [
    { evidenceId: "ev:billing", snapshotSha: demoShaHead, path: "services/billing/OrderClient.java", startLine: 44, evidenceKind: "AST_IMPORT" },
    { evidenceId: "ev:warehouse", snapshotSha: demoShaHead, path: "services/warehouse/OrderReader.ts", startLine: 21, evidenceKind: "HEURISTIC" },
    { evidenceId: "ev:contract-base", snapshotSha: demoShaBase, path: "contracts/orders.yaml", evidenceKind: "OPENAPI" },
    { evidenceId: "ev:contract-head", snapshotSha: demoShaHead, path: "contracts/orders.yaml", evidenceKind: "OPENAPI" },
    { evidenceId: "ev:test-billing", snapshotSha: demoShaHead, path: "services/billing/OrderClientTest.java", evidenceKind: "TEST_CONVENTION" },
    { evidenceId: "ev:test-orders", snapshotSha: demoShaHead, path: "services/orders/OrderControllerTest.java", evidenceKind: "TEST_CONVENTION" }
  ],
  graph: {
    nodes: [
      { id: "API_SCHEMA:OrderResponse", type: "API_SCHEMA", label: "OrderResponse", path: "contracts/orders.yaml", changed: true },
      { id: "SERVICE:billing-client", type: "SERVICE", label: "billing-client", path: "services/billing" },
      { id: "SERVICE:warehouse-worker", type: "SERVICE", label: "warehouse-worker", path: "services/warehouse" }
    ],
    edges: [
      { id: "e:billing", from: "SERVICE:billing-client", to: "API_SCHEMA:OrderResponse", type: "CONSUMES", confidence: "PROBABLE", detector: "openapi-client-reference", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:billing", snapshotSha: demoShaHead, path: "services/billing/OrderClient.java", startLine: 44, evidenceKind: "AST_IMPORT" }] },
      { id: "e:warehouse", from: "SERVICE:warehouse-worker", to: "API_SCHEMA:OrderResponse", type: "CONSUMES", confidence: "POSSIBLE", detector: "contract-name-match", ruleVersion: "1.0", evidence: [{ evidenceId: "ev:warehouse", snapshotSha: demoShaHead, path: "services/warehouse/OrderReader.ts", startLine: 21, evidenceKind: "HEURISTIC" }], limitations: ["Name/path heuristic only"] }
    ],
    impactPaths: [
      { id: "path:billing", seedNodeId: "API_SCHEMA:OrderResponse", impactedNodeId: "SERVICE:billing-client", edgeIds: ["e:billing"], depth: 1, confidence: "PROBABLE" },
      { id: "path:warehouse", seedNodeId: "API_SCHEMA:OrderResponse", impactedNodeId: "SERVICE:warehouse-worker", edgeIds: ["e:warehouse"], depth: 1, confidence: "POSSIBLE" }
    ]
  },
  contracts: [{ id: "contract:customerId", ruleId: "OPENAPI-RESPONSE-PROPERTY-REMOVED", severity: "HIGH", confidence: "CONFIRMED", operation: "GET /orders/{id}", schema: "OrderResponse.customerId", evidenceIds: ["ev:contract-base", "ev:contract-head"], consumerNodeIds: ["SERVICE:billing-client"], consumerConfidence: "PROBABLE", limitations: [] }],
  candidateTests: [
    { id: "test:billing", path: "services/billing/OrderClientTest.java", framework: "JUnit", association: "Package and naming convention", confidence: "PROBABLE", evidenceIds: ["ev:test-billing"] },
    { id: "test:orders", path: "services/orders/OrderControllerTest.java", framework: "JUnit", association: "Changed service convention", confidence: "POSSIBLE", evidenceIds: ["ev:test-orders"] }
  ],
  coverageEvidence: [],
  verificationGaps: [{ id: "gap:billing", nodeId: "SERVICE:billing-client", message: "Tests were not executed; no supplied coverage evidence is available.", evidenceIds: [] }],
  findings: [{ id: "finding:openapi", ruleId: "OPENAPI-RESPONSE-PROPERTY-REMOVED", severity: "HIGH", confidence: "CONFIRMED", title: "Response property removed", explanation: "The base contract declared OrderResponse.customerId and the head contract does not. A probable consumer was identified in billing-client.", impactedNodeIds: ["SERVICE:billing-client"], changedNodeIds: ["API_SCHEMA:OrderResponse"], evidenceIds: ["ev:contract-base", "ev:contract-head", "ev:billing"], impactPathIds: ["path:billing"], relatedContractIds: ["contract:customerId"], candidateTestIds: ["test:billing"], recommendedActions: ["Review consumers of GET /orders/{id}", "Update contract tests or provide a deprecation window"], scoreContribution: 25, limitations: ["Static consumer mapping is not runtime evidence"] }],
  risk: { index: 43, recommendation: "CAUTION", factors: [{ ruleId: "OPENAPI_CONFIRMED_BREAKING", points: 25 }, { ruleId: "PROBABLE_IMPACT", points: 4 }, { ruleId: "VERIFICATION_GAP", points: 10 }, { ruleId: "CANDIDATE_WITHOUT_EXECUTION_EVIDENCE", points: 4 }], caveat: "Deterministic review heuristic; not a calibrated probability of failure or release safety." },
  diagnostics: { durationsMs: {}, counters: { changedFiles: 4 }, warnings: ["Precomputed synthetic demonstration data."] }
};

type Screen = "overview" | "impact" | "changes" | "contracts" | "tests" | "risk" | "report";
export function App() {
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [livePatches, setLivePatches] = useState<Record<string, string>>({});
  const [repo, setRepo] = useState("");
  const [pr, setPr] = useState("");
  const [mode, setMode] = useState<"sample" | "live">("sample");
  const [screen, setScreen] = useState<Screen>("overview");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [cacheNotice, setCacheNotice] = useState("");
  const [cacheEnabled, setCacheEnabled] = useState(readCachePreference);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const visibleNodes = useMemo(() => report?.graph.nodes.filter((node) => `${node.label} ${node.path ?? ""}`.toLowerCase().includes(search.toLowerCase())) ?? [], [report, search]);
  const leadingFinding = report?.findings[0];

  const startSample = () => { setMode("sample"); setReport(demo); setLivePatches({}); setScreen("overview"); setError(""); setSelectedNode(null); };
  async function analyze() {
    setError("");
    let timeoutId: number | undefined;
    try {
      const input = normalizeRepositoryInput(repo, pr.trim() || undefined);
      const proxyUrl = import.meta.env.VITE_ARCHIVE_PROXY_URL;
      if (!proxyUrl) throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "Live source analysis is unavailable because this build has no archive Worker configured. The sample remains separate and will not be used as a substitute.");
      setBusy(true); setMode("live"); setReport(null); setLivePatches({});
      const controller = new AbortController(); abortRef.current = controller;
      timeoutId = window.setTimeout(() => controller.abort(), 150_000);
      const client = new GitHubPublicClient();
      setProgress("Resolving the pull request and immutable commit SHAs…");
      const metadata = await client.getPullRequest(input.repository, input.number, controller.signal);
      if (cacheEnabled) {
        const cached = await readCachedAnalysis(input.repository, metadata.baseSha, metadata.headSha, metadata.number);
        if (cached.report) {
          setCacheNotice("Opened this report from the browser-local cache. No source files were stored.");
          setReport(cached.report); setMode("live"); setScreen("overview"); setSelectedNode(null); setError("");
          return;
        }
        if (cached.notice) setCacheNotice(cached.notice);
      }
      setProgress("Loading changed-file metadata…");
      const files = await client.listPullRequestFiles(input.repository, input.number, controller.signal, 100);
      if (files.truncated) throw new ChangeTraceInputError("REPOSITORY_LIMIT_EXCEEDED", "This pull request exceeds the browser limit of 100 changed files. No partial report was created; use the CLI or repository Action.");
      const baseRepository = input.repository;
      const headRepository = resolveHeadRepository(metadata.headRepository);
      setProgress("Downloading the exact base snapshot…");
      const baseArchive = await fetchArchive(proxyUrl, baseRepository, metadata.baseSha, controller.signal);
      setProgress("Downloading the exact head snapshot…");
      const headArchive = await fetchArchive(proxyUrl, headRepository, metadata.headSha, controller.signal);
      setProgress("Extracting snapshots, parsing source, and building the graph in a Web Worker…");
      const result = await analyzeArchivesInWorker(baseArchive, headArchive, metadata.baseSha, metadata.headSha, input.repository, metadata, files.files, controller.signal, (worker) => { workerRef.current = worker; }, (phase) => setProgress(progressForPhase(phase)));
      if (cacheEnabled) {
        const cachedWrite = await writeCachedAnalysis(input.repository, result);
        setCacheNotice(cachedWrite.notice ?? "This live report is cached in this browser profile for up to seven days; no source files are stored.");
      } else setCacheNotice("Local report caching is disabled; source and report data were not stored for reuse.");
      setLivePatches(collectVisiblePatches(files.files));
      setReport(result); setMode("live"); setScreen("overview"); setSelectedNode(null); setError("");
    } catch (caught) {
      const message = abortRef.current?.signal.aborted ? "Analysis cancelled. No partial report was created." : caught instanceof ChangeTraceInputError ? caught.message : caught instanceof Error ? caught.message : "The request could not be completed.";
      setError(message);
    } finally { if (timeoutId !== undefined) window.clearTimeout(timeoutId); abortRef.current = null; workerRef.current = null; setBusy(false); setProgress(""); }
  }
  function cancelAnalysis() { abortRef.current?.abort(); workerRef.current?.terminate(); workerRef.current = null; }
  async function toggleCache() {
    const next = !cacheEnabled;
    setCacheEnabled(next);
    try { localStorage.setItem("changetrace-cache-enabled", String(next)); } catch { /* Keep the preference for this page session only. */ }
    if (!next) {
      const cleared = await clearAnalysisCache();
      setCacheNotice(cleared.notice ?? "Browser-local report caching disabled and saved reports cleared.");
    } else setCacheNotice("Browser-local report caching enabled. Source files are never stored.");
  }
  function download(format: "json" | "md") {
    if (!report) return;
    const text = format === "json" ? serializeReport(report) : renderMarkdown(report);
    const blob = new Blob([text], { type: format === "json" ? "application/json" : "text/markdown" });
    const anchor = document.createElement("a"); anchor.href = URL.createObjectURL(blob); anchor.download = `changetrace-${report.pullRequest.number}.${format}`; anchor.click(); URL.revokeObjectURL(anchor.href);
  }

  if (!report) return <main className="shell">
    <header className="topbar"><a className="brand" href="#home" onClick={(e) => { e.preventDefault(); setReport(null); }}><span className="brand-mark"><GitPullRequest size={19}/></span>ChangeTrace</a><div className="top-actions"><span className="privacy"><ShieldCheck size={15}/> No account or token required</span><button className="quiet-button" onClick={() => void toggleCache()}>{cacheEnabled ? "Disable local cache" : "Enable local cache"}</button><button className="quiet-button" onClick={async () => { const result = await clearAnalysisCache(); setCacheNotice(result.notice ?? "Browser-local analysis cache cleared."); }}>Clear local cache</button><button className="quiet-button" onClick={startSample}>Sample report <ArrowRight size={15}/></button></div></header>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot"/> STATIC ANALYSIS FOR PULL REQUESTS</div><h1>See what your changes<br/><em>might affect.</em></h1><p className="hero-text">Connect a pull request to the contracts, dependencies, and verification evidence reviewers need to inspect.</p><div className="hero-points"><span><Check size={15}/> Evidence-linked impact</span><span><Check size={15}/> Tests to review</span><span><Check size={15}/> Honest uncertainty</span></div></div>
      <div className="analysis-card"><div className="card-header"><div><div className="card-kicker">START AN ANALYSIS</div><h2>Public GitHub pull request</h2></div><Github size={20}/></div><label htmlFor="repo-url">Repository or pull request URL</label><div className="input-wrap"><Github size={16}/><input id="repo-url" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="https://github.com/owner/repository" autoComplete="url"/></div><label htmlFor="pr-number">Pull request number</label><div className="input-wrap"><GitPullRequest size={16}/><input id="pr-number" value={pr} onChange={(e) => setPr(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void analyze(); }} placeholder="e.g. 142" inputMode="numeric"/></div>{error && <div className="error-box" role="alert">{error}</div>}{cacheNotice && <div className="section-note" role="status">{cacheNotice}</div>}{busy && <div className="progress-box" role="status">{progress}<button onClick={cancelAnalysis}>Cancel</button></div>}<button className="primary-button" onClick={() => void analyze()} disabled={busy}>{busy ? "Analyzing…" : "Analyze public PR"}<ArrowRight size={16}/></button><div className="card-foot"><ShieldCheck size={14}/> Source is inspected locally. Repository code is never run.</div></div>
    </section>
    <section className="sample-banner"><div className="sample-icon"><Sparkles size={19}/></div><div className="sample-text"><strong>Want the 30-second tour?</strong><span>Open a precomputed sample to explore an API change, its consumers, and suggested tests.</span></div><button className="outline-button" onClick={startSample}>Explore sample <ArrowRight size={15}/></button></section>
    <section className="principles"><div><span className="principle-icon blue"><Braces size={18}/></span><h3>Trace the impact</h3><p>Follow evidence-backed links from changed code to potential consumers.</p></div><div><span className="principle-icon purple"><FileCode2 size={18}/></span><h3>Review the contract</h3><p>Spot supported OpenAPI compatibility changes and the evidence behind them.</p></div><div><span className="principle-icon amber"><CircleHelp size={18}/></span><h3>Know what’s missing</h3><p>See candidate tests and unsupported areas without false certainty.</p></div></section>
    <footer className="landing-footer"><span>Java · TypeScript · JavaScript</span><span>Public GitHub only · Browser limits apply</span><span>Static evidence, never runtime certainty</span></footer>
  </main>;

  if (mode === "live") return <LiveResults report={report} patches={livePatches} onHome={() => { setReport(null); setLivePatches({}); setError(""); }} onDownload={download}/>;

  return <main className="results-shell">
    <header className="topbar"><a className="brand" href="#home" onClick={(e) => { e.preventDefault(); setReport(null); }}><span className="brand-mark"><GitPullRequest size={19}/></span>ChangeTrace</a><div className="result-context"><span className={`mode-pill ${mode}`}>{mode === "sample" ? <><Sparkles size={13}/> PRECOMPUTED SAMPLE</> : "LIVE ANALYSIS"}</span><span className="repo-label"><Github size={14}/> {report.repository.owner}/{report.repository.name}</span><span className="pr-label">PR #{report.pullRequest.number}</span></div><div className="top-actions"><button className="icon-button" aria-label="Download JSON" onClick={() => download("json")}><Download size={16}/></button><button className="outline-button sm" onClick={() => { setReport(null); setRepo(""); setPr(""); }}>New analysis</button></div></header>
    {mode === "sample" && <div className="sample-notice"><Sparkles size={15}/> Precomputed synthetic scenario. This report does not represent a live repository scan.</div>}
    <section className="report-heading"><div><div className="eyebrow">PULL REQUEST IMPACT REPORT <span className="separator">/</span> {report.pullRequest.state.toUpperCase()}</div><h1>{report.pullRequest.title}</h1><div className="sha-row"><span><span className="sha-dot base"/> base <code>{report.pullRequest.baseSha.slice(0, 12)}</code></span><ArrowRight size={14}/><span><span className="sha-dot head"/> head <code>{report.pullRequest.headSha.slice(0, 12)}</code></span><span className="partial-pill">{report.completeness.status} ANALYSIS</span></div></div><div className="report-downloads"><button className="download-button" onClick={() => download("json")}><Download size={15}/> JSON</button><button className="download-button" onClick={() => download("md")}><Download size={15}/> Markdown</button></div></section>
    <section className="score-card"><div className="score-main"><div className="score-label">RELEASE REVIEW</div><div className="score-row"><span className="risk-chip"><TriangleAlert size={16}/> {report.risk.recommendation.replaceAll("_", " ")}</span><strong>{report.risk.index}<small>/100</small></strong><span className="score-caveat">{report.risk.caveat}</span></div></div><div className="stat-grid"><div><strong>{report.summary.impactedServices}</strong><span>impacted services</span></div><div><strong>{report.summary.contractsChanged}</strong><span>contract changes</span></div><div><strong>{report.summary.candidateTests}</strong><span>candidate tests</span></div></div><div className="top-finding"><span className={`severity-dot ${(leadingFinding?.severity ?? "unknown").toLowerCase()}`}/><div><span className="mini-label">{leadingFinding ? "TOP FINDING" : "ANALYSIS SCOPE"}</span><strong>{leadingFinding?.title ?? "No findings from available evidence"}</strong><span>{leadingFinding?.ruleId ?? "Unsupported analysis is disclosed below."}</span></div>{leadingFinding && <ChevronRight size={17}/>}</div></section>
    <nav className="report-tabs" aria-label="Analysis sections">{(["overview", "impact", "changes", "contracts", "tests", "risk", "report"] as Screen[]).map((item) => <button key={item} className={screen === item ? "active" : ""} onClick={() => setScreen(item)}>{item === "overview" ? "Overview" : item === "impact" ? "Impact graph" : item === "changes" ? "Changes" : item === "contracts" ? "Contracts" : item === "tests" ? "Tests" : item === "risk" ? "Risk & evidence" : "Report"}</button>)}</nav>
    {screen === "overview" || screen === "impact" ? <section className="content-grid"><div className="panel graph-panel"><div className="panel-heading"><div><div className="panel-kicker">DEPENDENCY VIEW</div><h2>{screen === "overview" ? "Potential downstream impact" : "Impact graph"}</h2></div><div className="graph-actions"><div className="search-input"><Search size={14}/><input aria-label="Search graph" placeholder="Find a node" value={search} onChange={(e) => setSearch(e.target.value)}/></div><button className="small-icon" aria-label="Graph overview"><BarChart3 size={15}/></button></div></div><div className="graph-legend"><span><i className="legend-circle changed"/> Changed</span><span><i className="legend-circle service"/> Service</span><span><i className="legend-line confirmed"/> Confirmed</span><span><i className="legend-line probable"/> Probable / possible</span></div><div className="graph-canvas"><div className="graph-node changed-node" onClick={() => setSelectedNode("API_SCHEMA:OrderResponse")} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") setSelectedNode("API_SCHEMA:OrderResponse"); }}><div className="node-kicker"><span className="node-dot"/> CHANGED CONTRACT</div><strong>OrderResponse</strong><span>contracts/orders.yaml</span></div><div className="graph-connectors"><div className="connector"><span className="arrow-head">←</span><span className="line probable-line"/></div><div className="connector"><span className="arrow-head">←</span><span className="line possible-line"/></div></div><div className="graph-impacts">{visibleNodes.filter((n) => n.type === "SERVICE").map((node) => <button key={node.id} className={`graph-node service-node ${selectedNode === node.id ? "selected" : ""}`} onClick={() => setSelectedNode(node.id)}><span className="service-icon"><Braces size={16}/></span><span><strong>{node.label}</strong><small>{node.path}</small></span><span className={`confidence ${node.label.startsWith("billing") ? "probable" : "possible"}`}>{node.label.startsWith("billing") ? "PROBABLE" : "POSSIBLE"}</span></button>)}</div></div><div className="graph-direction"><ArrowDownLeft size={14}/> Arrows point from consumers toward dependencies. Reverse impact follows incoming edges.</div><div className="accessible-list"><div className="list-title">Accessible node and path list</div>{visibleNodes.map((node) => <button key={node.id} onClick={() => setSelectedNode(node.id)} className={selectedNode === node.id ? "selected" : ""}><span>{node.label}</span><small>{node.path} · {node.changed ? "changed" : "impacted"}</small></button>)}</div></div><aside className="side-stack"><div className="panel evidence-panel"><div className="panel-kicker">SELECTED EVIDENCE</div><h3>{selectedNode ? report.graph.nodes.find((node) => node.id === selectedNode)?.label : "Response property removed"}</h3><p>The head OpenAPI schema no longer declares <code>customerId</code> on the response.</p><div className="evidence-location"><FileCode2 size={15}/><span><strong>contracts/orders.yaml</strong><small>GET /orders/{"{id}"} · schema property</small></span></div><div className="evidence-meta"><span>CONFIDENCE <b>CONFIRMED</b></span><span>RULE <b>OPENAPI 3.1</b></span></div></div><div className="panel unknown-panel"><div className="unknown-icon"><CircleHelp size={17}/></div><div><strong>Analysis has limits</strong><p>{report.completeness.unsupportedFiles} unsupported files and runtime relationships remain outside this graph.</p></div></div><div className="panel direction-panel"><span className="direction-icon"><ArrowDownLeft size={17}/></span><div><strong>Follow the evidence</strong><p>Choose a node to inspect its path, confidence, and source references.</p></div></div></aside></section> : null}
    {screen === "changes" && <section className="panel table-panel"><PanelTitle kicker="CHANGE SET" title="Files changed in this pull request"/><div className="data-row header"><span>FILE</span><span>STATUS</span><span>DIFF</span><span>CATEGORY</span></div>{report.changes.map((change) => <div className="data-row" key={change.id}><span className="mono"><FileCode2 size={14}/>{change.newPath ?? change.oldPath}</span><span><i className="change-indicator"/>{change.status}</span><span className="diff-stat">+{change.additions ?? 0} <b>−{change.deletions ?? 0}</b></span><span className="category-tag">{change.category}</span></div>)}</section>}
    {screen === "contracts" && <section className="panel table-panel"><PanelTitle kicker="OPENAPI COMPATIBILITY" title="Contract changes to review"/><div className="contract-card"><div className="contract-title"><span className="severity-pill high">HIGH</span><div><strong>Response property removed</strong><span>OPENAPI-RESPONSE-PROPERTY-REMOVED</span></div></div><div className="contract-summary"><div><small>OPERATION</small><code>GET /orders/{"{id}"}</code></div><div><small>SCHEMA</small><code>OrderResponse.customerId</code></div><div><small>CONFIDENCE</small><b>Confirmed</b></div></div><p>The base specification contained this response field; the head specification does not. A consumer may rely on it.</p><div className="evidence-pair"><span>BASE <code>contracts/orders.yaml · line 84</code></span><ArrowRight size={14}/><span>HEAD <code>contracts/orders.yaml · line 81</code></span></div></div></section>}
    {screen === "tests" && <section className="panel table-panel"><PanelTitle kicker="VERIFICATION EVIDENCE" title="Candidate tests to inspect"/><div className="disclaimer-note"><CircleHelp size={16}/> These tests were discovered by static signals. ChangeTrace did not run them and makes no pass/fail claim.</div>{report.candidateTests.map((test) => <div className="test-row" key={test.id}><div className="test-icon"><FileCode2 size={16}/></div><div><strong>{test.path}</strong><span>{test.framework} · {test.association}</span></div><span className={`confidence ${test.confidence.toLowerCase()}`}>{test.confidence}</span><button className="text-button" onClick={() => navigator.clipboard?.writeText(test.path)}>Copy path</button></div>)}<div className="verification-gap"><CircleHelp size={17}/><span><strong>Verification gap</strong>{report.verificationGaps[0]?.message}</span></div></section>}
    {screen === "risk" && <section className="panel table-panel"><PanelTitle kicker="DETERMINISTIC REVIEW HEURISTIC" title="Risk contributions"/><p className="section-note">This score helps sort review attention. It is not a calibrated probability of failure or release safety.</p>{report.risk.factors.map((factor) => <div className="factor-row" key={factor.ruleId}><span>{factor.ruleId.replaceAll("_", " ").toLowerCase()}</span><div className="factor-bar"><i style={{ width: `${Math.min(100, Math.abs(factor.points) * 4)}%` }}/></div><strong>{factor.points > 0 ? "+" : ""}{factor.points}</strong></div>)}<div className="limitations-box"><TriangleAlert size={16}/><div><strong>Unknowns stay visible</strong>{report.completeness.limitations.map((item) => <p key={item}>{item}</p>)}</div></div></section>}
    {screen === "report" && <section className="panel table-panel"><PanelTitle kicker="EXPORT" title="Download this analysis report"/><p className="section-note">Reports include the analyzed commit SHAs, engine version, completeness, limitations, and evidence references. Source excerpts are not included.</p><div className="export-actions"><button className="primary-button" onClick={() => download("json")}><Download size={16}/>Download JSON</button><button className="outline-button" onClick={() => download("md")}><Download size={16}/>Download Markdown</button></div><pre className="report-preview">{renderMarkdown(report).slice(0, 1200)}…</pre></section>}
    <footer className="results-footer"><span><ShieldCheck size={14}/> Code is never executed · Tests are not run</span><span>Engine {report.engine.version} · Schema {report.schemaVersion}</span></footer>
  </main>;
}

function PanelTitle({ kicker, title }: { kicker: string; title: string }) { return <div className="panel-heading simple"><div><div className="panel-kicker">{kicker}</div><h2>{title}</h2></div></div>; }

function LiveResults({ report, patches, onHome, onDownload }: { report: AnalysisReport; patches: Record<string, string>; onHome: () => void; onDownload: (format: "json" | "md") => void }) {
  const [section, setSection] = useState<"overview" | "impact" | "changes" | "contracts" | "tests" | "risk">("overview");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedChangeId, setSelectedChangeId] = useState<string | null>(null);
  const top = report.findings[0];
  const selectedEdge = report.graph.edges.find((edge) => edge.id === selectedEdgeId) ?? report.graph.edges[0];
  const selectedChange = report.changes.find((change) => change.id === selectedChangeId) ?? report.changes[0];
  const selectedPatch = selectedChange ? patches[selectedChange.newPath ?? selectedChange.oldPath ?? ""] : undefined;
  return <main className="results-shell">
    <header className="topbar"><a className="brand" href="#home" onClick={(event) => { event.preventDefault(); onHome(); }}><span className="brand-mark"><GitPullRequest size={19}/></span>ChangeTrace</a><div className="result-context"><span className="mode-pill live">LIVE ANALYSIS</span><span className="repo-label"><Github size={14}/>{report.repository.owner}/{report.repository.name}</span><span className="pr-label">PR #{report.pullRequest.number}</span></div><div className="top-actions"><button className="download-button" onClick={() => onDownload("json")}><Download size={15}/> JSON</button><button className="download-button" onClick={() => onDownload("md")}><Download size={15}/> Markdown</button><button className="outline-button sm" onClick={onHome}>New analysis</button></div></header>
    <section className="report-heading"><div><div className="eyebrow">ACTUAL PUBLIC PULL REQUEST · {report.pullRequest.state.toUpperCase()}</div><h1>{report.pullRequest.title}</h1><div className="sha-row"><span>BASE <code>{report.pullRequest.baseSha}</code></span><ArrowRight size={14}/><span>HEAD <code>{report.pullRequest.headSha}</code></span><span className="partial-pill">{report.completeness.status} ANALYSIS</span></div></div></section>
    <section className="score-card"><div className="score-main"><div className="score-label">RELEASE REVIEW HEURISTIC</div><div className="score-row"><span className="risk-chip"><TriangleAlert size={16}/>{report.risk.recommendation.replaceAll("_", " ")}</span><strong>{report.risk.index}<small>/100</small></strong></div><p className="section-note">{report.risk.caveat}</p></div><div className="stat-grid"><div><strong>{report.summary.changedFiles}</strong><span>changed files</span></div><div><strong>{report.summary.contractsChanged}</strong><span>contract findings</span></div><div><strong>{report.summary.candidateTests}</strong><span>candidate tests</span></div></div><div className="top-finding"><div><span className="mini-label">{top ? "TOP FINDING" : "SCOPE LIMIT"}</span><strong>{top?.title ?? "No supported findings"}</strong><span>{top?.explanation ?? report.completeness.limitations[0] ?? "No finding was produced from the supported evidence."}</span></div></div></section>
    <nav className="report-tabs" aria-label="Live report sections">{(["overview", "impact", "changes", "contracts", "tests", "risk"] as const).map((item) => <button key={item} className={section === item ? "active" : ""} onClick={() => setSection(item)}>{item === "overview" ? "Overview" : item === "impact" ? "Impact graph" : item === "changes" ? "Changes" : item === "contracts" ? "Contracts" : item === "tests" ? "Tests" : "Risk & evidence"}</button>)}</nav>
    {section === "overview" && <section className="content-grid"><div className="panel table-panel"><PanelTitle kicker="ACTUAL SNAPSHOT DIFFERENCE" title="Changed files"/><div className="data-row header"><span>FILE</span><span>STATUS</span><span>CATEGORY</span><span>LIMITATION</span></div>{report.changes.map((change) => <div className="data-row" key={change.id}><span className="mono">{change.newPath ?? change.oldPath}</span><span>{change.status}</span><span>{change.category}</span><span>{change.limitations[0] ?? "—"}</span></div>)}{!report.changes.length && <p className="section-note">No content differences were found in the selected files.</p>}</div><aside className="side-stack"><div className="panel evidence-panel"><div className="panel-kicker">ANALYSIS COVERAGE</div><h3>{report.completeness.status}</h3><p>Changed files: {report.summary.changedFiles}. Unsupported changed files: {report.completeness.unsupportedFiles}. Ignored files: {report.completeness.ignoredFiles}. Graph edges: {report.graph.edges.length}. Resolved impact paths: {report.graph.impactPaths.length}.</p><ul>{report.completeness.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div><div className="panel direction-panel"><CircleHelp size={17}/><div><strong>{report.graph.impactPaths.length ? "Evidence-backed impact paths" : "No dependents resolved"}</strong><p>{report.graph.impactPaths.length ? "Open the impact graph to inspect the indexed paths and their provenance." : "An empty graph means this analysis did not resolve a supported dependency path. It does not prove that no consumers exist."}</p></div></div></aside></section>}
    {section === "impact" && <section className="content-grid"><div className="panel table-panel"><PanelTitle kicker="SOURCE DERIVED GRAPH" title="Changed nodes and downstream paths"/><p className="section-note">Every listed edge includes its detector, rule version, confidence, and snapshot evidence. Unresolved runtime and framework relationships remain outside this static graph.</p><h3>Dependency edges</h3>{report.graph.edges.map((edge) => <button type="button" className={`contract-card evidence-select ${selectedEdge?.id === edge.id ? "selected" : ""}`} key={edge.id} onClick={() => setSelectedEdgeId(edge.id)} aria-pressed={selectedEdge?.id === edge.id}><span className={`confidence ${edge.confidence.toLowerCase()}`}>{edge.confidence}</span><strong>{report.graph.nodes.find((node) => node.id === edge.from)?.label ?? edge.from} → {report.graph.nodes.find((node) => node.id === edge.to)?.label ?? edge.to}</strong><span>{edge.type} · {edge.detector} · rule {edge.ruleVersion}</span></button>)}{!report.graph.edges.length && <p className="section-note">No supported source dependency edges were resolved for these snapshots.</p>}<h3>Impact paths</h3>{report.graph.impactPaths.map((path) => <article className="test-row" key={path.id}><div className="test-icon"><ArrowDownLeft size={16}/></div><div><strong>{report.graph.nodes.find((node) => node.id === path.impactedNodeId)?.label ?? path.impactedNodeId}</strong><span>From {report.graph.nodes.find((node) => node.id === path.seedNodeId)?.label ?? path.seedNodeId} · depth {path.depth} · {path.confidence}</span><small>Edges: {path.edgeIds.join(" → ")}</small></div></article>)}{!report.graph.impactPaths.length && <p className="section-note">No downstream path was resolved.</p>}</div><aside className="panel evidence-panel" aria-live="polite"><div className="panel-kicker">SELECTED EDGE EVIDENCE</div>{selectedEdge ? <><h3>{report.graph.nodes.find((node) => node.id === selectedEdge.from)?.label ?? selectedEdge.from} → {report.graph.nodes.find((node) => node.id === selectedEdge.to)?.label ?? selectedEdge.to}</h3><p>{selectedEdge.type} · {selectedEdge.detector} · rule {selectedEdge.ruleVersion} · {selectedEdge.confidence}</p>{selectedEdge.evidence.map((item) => <p key={item.evidenceId}><code>{item.path}{item.startLine ? `:${item.startLine}${item.startColumn ? `:${item.startColumn}` : ""}` : ""}</code><br/>Snapshot {item.snapshotSha} · {item.evidenceKind}</p>)}{selectedEdge.limitations?.map((item) => <p key={item} className="section-note">{item}</p>)}{!selectedEdge.evidence.length && <p className="section-note">This edge has no attached source evidence.</p>}</> : <p>No graph edge is available in the indexed report.</p>}</aside></section>}
    {section === "changes" && <section className="panel table-panel"><PanelTitle kicker="CHANGE SET" title="Files changed in this pull request"/><div className="disclaimer-note"><CircleHelp size={16}/> PR patch text stays in this page's temporary memory and is excluded from report downloads and cache. Preview is capped at 256 KiB per file, 1 MiB total and 1,000 lines.</div><div className="patch-file-list">{report.changes.map((change) => <button type="button" className={`test-row patch-file-select ${selectedChange?.id === change.id ? "selected" : ""}`} key={change.id} onClick={() => setSelectedChangeId(change.id)} aria-pressed={selectedChange?.id === change.id}><span className="test-icon"><FileCode2 size={16}/></span><span><strong>{change.newPath ?? change.oldPath}</strong><small>{change.status} · {change.category} · {change.patchAvailable ? "patch available" : "patch unavailable"}</small></span><span className="diff-stat">+{change.additions ?? 0} −{change.deletions ?? 0}</span></button>)}</div>{selectedChange && <section className="patch-preview" aria-live="polite"><h3>{selectedChange.newPath ?? selectedChange.oldPath}</h3>{selectedPatch ? <pre className="report-preview"><code>{selectedPatch}</code></pre> : <p className="section-note">No bounded PR patch text is available for this file. ChangeTrace still provides the file status, category, line counts, graph links, and source evidence.</p>}</section>}</section>}
    {section === "contracts" && <section className="panel table-panel"><PanelTitle kicker="OPENAPI COMPATIBILITY" title="Contract findings"/>{report.contracts.map((contract) => <article className="contract-card" key={contract.id}><div className="contract-title"><span className={`severity-pill ${contract.severity.toLowerCase()}`}>{contract.severity}</span><div><strong>{contract.ruleId.replaceAll("-", " ").toLowerCase()}</strong><span>{contract.confidence} · {contract.operation ?? "operation not identified"}</span></div></div><p>{contract.schema ?? "Schema detail not available."}</p><div className="evidence-pair">{report.evidence.filter((evidence) => contract.evidenceIds.includes(evidence.evidenceId)).map((evidence) => <span key={evidence.evidenceId}><code>{evidence.path} · {evidence.snapshotSha.slice(0, 12)}</code></span>)}</div></article>)}{!report.contracts.length && <p className="section-note">No supported OpenAPI change was identified in the changed contract files.</p>}</section>}
    {section === "tests" && <section className="panel table-panel"><PanelTitle kicker="STATIC TEST DISCOVERY" title="Candidate tests to inspect"/><div className="disclaimer-note"><CircleHelp size={16}/> These are candidate tests only. ChangeTrace did not execute them.</div>{report.candidateTests.map((test) => <div className="test-row" key={test.id}><div className="test-icon"><FileCode2 size={16}/></div><div><strong>{test.path}</strong><span>{test.association}</span></div><span className={`confidence ${test.confidence.toLowerCase()}`}>{test.confidence}</span></div>)}<h3>Coverage revision evidence</h3>{report.coverageEvidence.map((coverage) => <article className="contract-card" key={coverage.id}><div className="contract-title"><span className={`confidence ${coverage.revisionStatus.toLowerCase()}`}>{coverage.revisionStatus}</span><div><strong>{coverage.reportPath}</strong><span>{coverage.hitLines} changed-line hits · report SHA-256 {coverage.reportSha256}</span></div></div><p>{coverage.limitation}</p></article>)}{!report.coverageEvidence.length && <p className="section-note">No LCOV or JaCoCo report was found in the head snapshot. Coverage was not inferred.</p>}{report.verificationGaps.map((gap) => <div className="verification-gap" key={gap.id}><CircleHelp size={17}/><span><strong>Verification gap</strong>{gap.message}</span></div>)}</section>}
    {section === "risk" && <section className="panel table-panel"><PanelTitle kicker="RISK CONTRIBUTIONS" title="Review heuristic factors"/><p className="section-note">{report.risk.caveat}</p>{report.risk.factors.map((factor) => <div className="factor-row" key={factor.ruleId}><span>{factor.ruleId.replaceAll("_", " ").toLowerCase()}</span><div className="factor-bar"><i style={{ width: `${Math.min(100, Math.abs(factor.points) * 4)}%` }}/></div><strong>{factor.points > 0 ? "+" : ""}{factor.points}</strong></div>)}<div className="limitations-box"><TriangleAlert size={16}/><div><strong>Evidence references</strong>{report.evidence.map((item) => <p key={item.evidenceId}>{item.path} · {item.snapshotSha.slice(0, 12)} · {item.evidenceKind}</p>)}</div></div></section>}
    <footer className="results-footer"><span><ShieldCheck size={14}/> Actual snapshots · code was not executed</span><span>Syntax: {report.completeness.supportedLanguages.join(", ") || "none detected"} · Python and AsyncAPI are not analyzed</span><span>Engine {report.engine.version} · Schema {report.schemaVersion}</span></footer>
  </main>;
}

function collectVisiblePatches(files: readonly ChangedFileInput[]): Record<string, string> {
  const patches: Record<string, string> = {};
  let retainedBytes = 0;
  for (const file of [...files].sort((a, b) => a.filename.localeCompare(b.filename))) {
    if (typeof file.patch !== "string") continue;
    if (file.patch.length > 256 * 1024) continue;
    const bytes = new TextEncoder().encode(file.patch).byteLength;
    if (bytes > 256 * 1024 || retainedBytes + bytes > 1024 * 1024) continue;
    const lines = file.patch.split(/\r?\n/);
    patches[file.filename] = lines.length > 1_000 ? `${lines.slice(0, 1_000).join("\n")}\n… Patch display capped at 1,000 lines.` : file.patch;
    retainedBytes += bytes;
  }
  return patches;
}

function readCachePreference(): boolean { try { return localStorage.getItem("changetrace-cache-enabled") === "true"; } catch { return false; } }

function resolveHeadRepository(fullName: string | undefined): RepositoryRef {
  if (!fullName) throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "GitHub did not provide a head repository for this PR. The head snapshot cannot be fetched safely.");
  const parts = fullName.split("/");
  if (parts.length !== 2 || parts.some((part) => !/^[A-Za-z0-9_.-]+$/.test(part))) throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "GitHub returned an invalid head repository identifier.");
  return { host: "github.com", owner: parts[0]!, name: parts[1]!, canonicalUrl: `https://github.com/${parts[0]}/${parts[1]}` };
}

async function fetchArchive(proxyBase: string, repository: { owner: string; name: string }, sha: string, signal: AbortSignal): Promise<ArrayBuffer> {
  let base: URL;
  try { base = new URL(proxyBase); } catch { throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "The configured archive Worker URL is invalid."); }
  if (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname))) throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "The archive Worker must use HTTPS.");
  if (base.username || base.password || base.search || base.hash) throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "The archive Worker URL cannot contain credentials or query parameters.");
  const route = new URL(`/archive/v1/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/${encodeURIComponent(sha)}`, base.origin);
  let response: Response;
  try { response = await fetch(route, { headers: { Accept: "application/zip" }, signal, cache: "no-store" }); }
  catch (error) { if (signal.aborted) throw error; throw new ChangeTraceInputError("GITHUB_ARCHIVE_UNAVAILABLE", "The archive Worker could not be reached. Check its CORS allowlist and availability."); }
  if (!response.ok) {
    if (response.status === 404) throw new ChangeTraceInputError("HEAD_COMMIT_UNAVAILABLE", "The immutable PR snapshot is unavailable from GitHub; no alternate commit will be substituted.");
    if (response.status === 413) throw new ChangeTraceInputError("ARCHIVE_TOO_LARGE", "The archive Worker rejected a snapshot above its configured compressed-byte limit.");
    throw new ChangeTraceInputError("GITHUB_ARCHIVE_UNAVAILABLE", `Archive retrieval failed with HTTP ${response.status}.`);
  }
  const declared = Number(response.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > BROWSER_ARCHIVE_LIMITS.maxCompressedBytes) throw new ChangeTraceInputError("ARCHIVE_TOO_LARGE", "The archive exceeds the browser's 15 MiB compressed snapshot limit.");
  if (!response.body) throw new ChangeTraceInputError("GITHUB_ARCHIVE_UNAVAILABLE", "The archive response did not include a readable stream.");
  const reader = response.body.getReader(), chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      total += result.value.byteLength;
      if (total > BROWSER_ARCHIVE_LIMITS.maxCompressedBytes) { await reader.cancel(); throw new ChangeTraceInputError("ARCHIVE_TOO_LARGE", "The observed archive stream exceeded the browser's 15 MiB compressed snapshot limit."); }
      chunks.push(result.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes.buffer;
}

function analyzeArchivesInWorker(baseArchive: ArrayBuffer, headArchive: ArrayBuffer, baseSha: string, headSha: string, repository: RepositoryRef, pullRequest: PullRequestMeta, changedFiles: readonly ChangedFileInput[], signal: AbortSignal, onWorker: (worker: Worker) => void, onProgress: (phase: string) => void): Promise<AnalysisReport> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const worker = new Worker(new URL("../analysis.worker.ts", import.meta.url), { type: "module", name: "changetrace-source-analysis" });
    onWorker(worker);
    const finish = () => { signal.removeEventListener("abort", onAbort); worker.terminate(); };
    const onAbort = () => { finish(); reject(new DOMException("Analysis cancelled", "AbortError")); };
    signal.addEventListener("abort", onAbort, { once: true });
    worker.onmessage = (event: MessageEvent<{ id: string; kind: "progress" | "result" | "error"; phase?: string; report?: AnalysisReport; code?: string; message?: string }>) => {
      if (event.data.id !== id) return;
      if (event.data.kind === "progress") { if (event.data.phase) onProgress(event.data.phase); return; }
      finish();
      if (event.data.kind === "result" && event.data.report) {
        const parsed = AnalysisReportSchema.safeParse(event.data.report);
        if (parsed.success) resolve(parsed.data);
        else reject(new ChangeTraceInputError("REPORT_INVALID", "The analysis worker returned a report that did not match the supported schema."));
      } else reject(new ChangeTraceInputError(event.data.code ?? "ANALYSIS_FAILED", event.data.message ?? "Snapshot analysis could not be completed."));
    };
    worker.onerror = () => { finish(); reject(new ChangeTraceInputError("WORKER_CRASHED", "The snapshot analysis worker stopped unexpectedly.")); };
    worker.postMessage({ id, baseArchive, headArchive, baseSha, headSha, repository, pullRequest, changedFiles }, [baseArchive, headArchive]);
  });
}

function progressForPhase(phase: string): string {
  const labels: Record<string, string> = { extract_base: "Validating and extracting the base snapshot…", extract_head: "Validating and extracting the head snapshot…", parse_base: "Parsing source from the base snapshot…", parse_head: "Parsing source from the head snapshot…", analyze: "Building the impact graph and generating the report…" };
  return labels[phase] ?? "Analyzing immutable snapshots…";
}
