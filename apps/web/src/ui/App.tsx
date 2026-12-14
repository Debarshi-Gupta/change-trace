import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useNavigate, useParams } from "react-router";
import { ArrowRight, Braces, Check, CircleHelp, FileCode2, GitPullRequest, Github, ShieldCheck, Sparkles } from "lucide-react";
import { ChangeTraceInputError, GitHubPublicClient, normalizeRepositoryInput } from "@changetrace/github-client";
import { serializeReport, renderMarkdown } from "@changetrace/reporting";
import type { AnalysisReport } from "@changetrace/contracts";
import { clearAnalysisCache, readCachedAnalysis, writeCachedAnalysis } from "../analysis-cache.js";
import { analyzeArchivesInWorker, collectVisiblePatches, errorMessage, fetchArchive, progressForPhase, resolveHeadRepository } from "./analysis-client.js";
import { Capabilities } from "./Capabilities.js";
import { decodeReportReference, recallReport, rememberReport } from "./report-id.js";
import { ReportWorkspace } from "./ReportWorkspace.js";
import { SampleIndex } from "./SampleIndex.js";
import { DEFAULT_SAMPLE_ID, SAMPLE_PATCHES, sampleScenario } from "./samples.js";

export function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/analyze" element={<Landing />} />
    <Route path="/sample" element={<SampleIndex />} />
    <Route path="/sample/:scenarioId" element={<SampleRoute />} />
    <Route path="/analysis/:reportId" element={<AnalysisRoute />} />
    <Route path="/capabilities" element={<Capabilities />} />
    <Route path="/about" element={<About />} />
    <Route path="*" element={<NotFound />} />
  </Routes><SignatureFooter /></BrowserRouter>;
}

function SignatureFooter() {
  return <footer className="creator-signature" aria-label="ChangeTrace creator attribution">
    <div className="signature-inner">
      <span className="signature-emblem" aria-hidden="true"><span>DG</span></span>
      <div className="signature-copy"><span className="signature-kicker">CHANGETRACE™ · INDEPENDENT SOFTWARE</span><strong>By Debarshi Gupta</strong></div>
      <span className="signature-motto">Evidence for thoughtful engineering decisions.</span>
    </div>
  </footer>;
}

function Landing() {
  const navigate = useNavigate();
  const [repo, setRepo] = useState("");
  const [pr, setPr] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [cacheNotice, setCacheNotice] = useState("");
  const [cacheEnabled, setCacheEnabled] = useState(readCachePreference);
  const abortRef = useRef<AbortController | null>(null);
  const workerRef = useRef<Worker | null>(null);

  async function analyze() {
    setError("");
    let timeoutId: number | undefined;
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const input = normalizeRepositoryInput(repo, pr.trim() || undefined);
      const proxyUrl = import.meta.env.VITE_ARCHIVE_PROXY_URL;
      if (!proxyUrl) throw new ChangeTraceInputError("ARCHIVE_PROXY_UNCONFIGURED", "Live source analysis is unavailable because this build has no archive Worker configured. The sample remains separate and will not be used as a substitute.");
      setBusy(true);
      timeoutId = window.setTimeout(() => controller.abort(), 150_000);
      const client = new GitHubPublicClient();
      setProgress("Resolving the pull request and immutable commit SHAs…");
      const metadata = await client.getPullRequest(input.repository, input.number, controller.signal);
      if (cacheEnabled) {
        const cached = await readCachedAnalysis(input.repository, metadata.baseSha, metadata.headSha, metadata.number);
        if (cached.report) {
          const id = rememberReport(cached.report);
          setCacheNotice("Opened this report from the browser-local cache. No source files were stored.");
          navigate(`/analysis/${id}`);
          return;
        }
        if (cached.notice) setCacheNotice(cached.notice);
      }
      setProgress("Loading changed-file metadata…");
      const files = await client.listPullRequestFiles(input.repository, input.number, controller.signal, 100);
      if (files.truncated) throw new ChangeTraceInputError("REPOSITORY_LIMIT_EXCEEDED", "This pull request exceeds the browser limit of 100 changed files. No partial report was created; use the CLI or repository Action.");
      const headRepository = resolveHeadRepository(metadata.headRepository);
      setProgress("Downloading the exact base snapshot…");
      const baseArchive = await fetchArchive(proxyUrl, input.repository, metadata.baseSha, controller.signal);
      setProgress("Downloading the exact head snapshot…");
      const headArchive = await fetchArchive(proxyUrl, headRepository, metadata.headSha, controller.signal);
      setProgress("Extracting snapshots, parsing source, and building the graph in a Web Worker…");
      const result = await analyzeArchivesInWorker(baseArchive, headArchive, metadata.baseSha, metadata.headSha, input.repository, metadata, files.files, controller.signal, (nextWorker) => { workerRef.current = nextWorker; }, (phase) => setProgress(progressForPhase(phase)));
      if (cacheEnabled) {
        const cachedWrite = await writeCachedAnalysis(input.repository, result);
        setCacheNotice(cachedWrite.notice ?? "This live report is cached in this browser profile for up to seven days; no source files are stored.");
      } else setCacheNotice("Local report caching is disabled; source and report data were not stored for reuse.");
      const patches = collectVisiblePatches(files.files);
      const id = rememberReport(result, patches);
      navigate(`/analysis/${id}`);
    } catch (caught) {
      setError(controller.signal.aborted ? "Analysis cancelled. No partial report was created." : errorMessage(caught));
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

  return <main className="shell">
    <header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><GitPullRequest size={19} /></span><span>ChangeTrace<sup className="brand-trademark">™</sup></span></Link>
      <nav className="info-nav" aria-label="Information"><Link to="/analyze">Analyze</Link><Link to="/sample">Samples</Link><Link to="/capabilities">Capabilities</Link><Link to="/about">About</Link></nav>
      <div className="top-actions"><span className="privacy"><ShieldCheck size={15} /> No account or token required</span><button type="button" className="quiet-button" onClick={() => void toggleCache()}>{cacheEnabled ? "Disable local cache" : "Enable local cache"}</button><button type="button" className="quiet-button" onClick={async () => { const result = await clearAnalysisCache(); setCacheNotice(result.notice ?? "Browser-local analysis cache cleared."); }}>Clear local cache</button><button type="button" className="quiet-button" onClick={() => navigate(`/sample/${DEFAULT_SAMPLE_ID}`)}>Sample report <ArrowRight size={15} /></button></div>
    </header>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> STATIC ANALYSIS FOR PULL REQUESTS</div><h1>See what your changes<br /><em>might affect.</em></h1><p className="hero-text">Connect a pull request to the contracts, dependencies, and verification evidence reviewers need to inspect.</p><div className="hero-points"><span><Check size={15} /> Evidence-linked impact</span><span><Check size={15} /> Tests to review</span><span><Check size={15} /> Honest uncertainty</span></div></div>
      <div className="analysis-card"><div className="card-header"><div><div className="card-kicker">START AN ANALYSIS</div><h2>Public GitHub pull request</h2></div><Github size={20} /></div><label htmlFor="repo-url">Repository or pull request URL</label><div className="input-wrap"><Github size={16} /><input id="repo-url" value={repo} onChange={(event) => setRepo(event.target.value)} placeholder="https://github.com/owner/repository" autoComplete="off" /></div><label htmlFor="pr-number">Pull request number</label><div className="input-wrap"><GitPullRequest size={16} /><input id="pr-number" value={pr} onChange={(event) => setPr(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void analyze(); }} placeholder="e.g. 142" inputMode="numeric" autoComplete="off" /></div>
        {error && <div className="error-box" role="alert">{error}{error.includes("archive Worker") && <Link className="link-button" to="/capabilities">View capabilities</Link>}</div>}{cacheNotice && <div className="section-note" role="status">{cacheNotice}</div>}{busy && <div className="progress-box" role="status">{progress}<button type="button" onClick={cancelAnalysis}>Cancel</button></div>}<button type="button" className="primary-button" onClick={() => void analyze()} disabled={busy}>{busy ? "Analyzing…" : "Analyze public PR"}<ArrowRight size={16} /></button><div className="card-foot"><ShieldCheck size={14} /> Source is inspected locally. Repository code is never run.</div></div>
    </section>
    <section className="sample-banner"><div className="sample-icon"><Sparkles size={19} /></div><div className="sample-text"><strong>Want the 30-second tour?</strong><span>Open a precomputed sample to explore an API change, its consumers, and suggested tests.</span></div><button type="button" className="outline-button" onClick={() => navigate(`/sample/${DEFAULT_SAMPLE_ID}`)}>Explore sample <ArrowRight size={15} /></button></section>
    <section className="principles"><div><span className="principle-icon blue"><Braces size={18} /></span><h3>Trace the impact</h3><p>Follow evidence-backed links from changed code to potential consumers.</p></div><div><span className="principle-icon purple"><FileCode2 size={18} /></span><h3>Review the contract</h3><p>Spot supported OpenAPI compatibility changes and the evidence behind them.</p></div><div><span className="principle-icon amber"><CircleHelp size={18} /></span><h3>Know what's missing</h3><p>See candidate tests and unsupported areas without false certainty.</p></div></section>
    <footer className="landing-footer"><span>Java · TypeScript · JavaScript</span><span>Public GitHub only · Browser limits apply</span><span>Static evidence, never runtime certainty</span></footer>
  </main>;
}

function SampleRoute() {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const scenario = scenarioId ? sampleScenario(scenarioId) : undefined;
  if (!scenario) return <NotFound message={`No precomputed sample matches "${scenarioId ?? ""}". Samples are explicit fixtures; live reports are never substituted.`} />;
  return <ReportWorkspace report={scenario.report} patches={SAMPLE_PATCHES} mode="sample" onHome={() => navigate("/")} onDownload={(format) => downloadReport(scenario.report, format)} />;
}

function AnalysisRoute() {
  const { reportId } = useParams();
  const navigate = useNavigate();
  const reference = reportId ? decodeReportReference(reportId) : undefined;
  const immediate = reportId ? recallReport(reportId) : undefined;
  const [state, setState] = useState<{ report?: AnalysisReport; patches: Record<string, string>; notice?: string } | null>(immediate ? { report: immediate.report, patches: immediate.patches } : null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (state?.report || !reference) { setMissing(!reference); return; }
    if (reference.kind === "sample") {
      const scenario = sampleScenario(reference.scenarioId);
      if (scenario) setState({ report: scenario.report, patches: {} }); else setMissing(true);
      return;
    }
    let cancelled = false;
    const repository = { host: "github.com" as const, owner: reference.owner, name: reference.name, canonicalUrl: `https://github.com/${reference.owner}/${reference.name}` };
    void readCachedAnalysis(repository, reference.baseSha, reference.headSha, reference.pullNumber).then((result) => {
      if (cancelled) return;
      if (result.report) setState({ report: result.report, patches: {}, ...(result.notice ? { notice: result.notice } : {}) });
      else setMissing(true);
    });
    return () => { cancelled = true; };
  }, [reference, state?.report]);

 if (missing) return <main className="shell info-shell"><header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><GitPullRequest size={18} /></span><span>ChangeTrace<sup className="brand-trademark">™</sup></span></Link></header><section className="info-hero"><div className="eyebrow">REPORT LINK</div><h1>This report is not available in this browser.</h1><p>Deep links load reports from the optional browser-local cache. This link was not cached, has expired, or belongs to another engine or configuration version. Nothing is substituted.</p><Link className="primary-button" to="/analyze">Run a live analysis <ArrowRight size={15} /></Link> <Link className="outline-button" to="/sample">Open a labelled sample</Link></section></main>;
  if (!state?.report) return <main className="shell info-shell"><p role="status">Resolving the report…</p></main>;
  return <ReportWorkspace report={state.report} patches={state.patches} mode="live" onHome={() => navigate("/")} onDownload={(format) => downloadReport(state.report!, format)} />;
}

function downloadReport(report: AnalysisReport, format: "json" | "md") {
  const text = format === "json" ? serializeReport(report) : renderMarkdown(report);
  const blob = new Blob([text], { type: format === "json" ? "application/json" : "text/markdown" });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = `changetrace-${report.pullRequest.number}.${format}`;
  anchor.click();
  URL.revokeObjectURL(anchor.href);
}

function About() {
  return <main className="shell info-shell"><header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><ShieldCheck size={18} /></span><span>ChangeTrace<sup className="brand-trademark">™</sup></span></Link><nav className="info-nav" aria-label="Information"><Link to="/analyze">Analyze</Link><Link to="/sample">Samples</Link><Link to="/capabilities">Capabilities</Link><Link to="/about">About</Link></nav></header>
    <section className="info-hero"><div className="eyebrow">ABOUT CHANGETRACE</div><h1>Evidence before confidence.</h1><p>ChangeTrace is a deterministic, evidence-based pull request impact analyzer. It resolves real base/head snapshots, extracts bounded syntax, builds an evidence-bearing graph, and reports what it could and could not establish.</p></section>
    <section className="info-grid"><article className="panel"><h2>Safety</h2><p>Repository code is never executed. Build scripts, tests, migrations, containers, workflows and hooks from the analyzed repository are never run. Archives are untrusted, bounded and never materialized through links.</p></article><article className="panel"><h2>Honesty</h2><p>UNKNOWN is not LOW. Missing evidence is INSUFFICIENT, not a successful analysis. Candidate tests are not execution results. The risk index is a review heuristic, not a release approval.</p></article><article className="panel"><h2>Provenance</h2><p>Graph edges preserve detector, rule version, confidence and snapshot evidence. Reports include paths, line ranges and hashes — never source excerpts.</p></article><article className="panel"><h2>Shared engine</h2><p>The browser, CLI and GitHub Action use one TypeScript analysis engine with runtime-neutral contracts. Offline samples are precomputed fixtures and are never a fallback for live analysis.</p></article></section>
  </main>;
}

function NotFound({ message }: { message?: string }) {
  return <main className="shell info-shell"><header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><GitPullRequest size={18} /></span><span>ChangeTrace<sup className="brand-trademark">™</sup></span></Link></header><section className="info-hero"><div className="eyebrow">NOT FOUND</div><h1>That page is not part of this report.</h1><p>{message ?? "The requested route does not exist. Use Analyze, Samples, Capabilities or About."}</p><Link className="primary-button" to="/">Return home <ArrowRight size={15} /></Link></section></main>;
}

function readCachePreference(): boolean { try { return localStorage.getItem("changetrace-cache-enabled") === "true"; } catch { return false; } }
