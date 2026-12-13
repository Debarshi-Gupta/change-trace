import { Link } from "react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { SAMPLE_SCENARIOS } from "./samples.js";

export function SampleIndex() {
  return <main className="shell info-shell">
    <header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><Sparkles size={18} /></span>ChangeTrace</Link><nav className="info-nav" aria-label="Information"><Link to="/analyze">Analyze</Link><Link to="/sample">Samples</Link><Link to="/capabilities">Capabilities</Link><Link to="/about">About</Link></nav></header>
    <section className="info-hero"><div className="eyebrow">PRECOMPUTED FIXTURES · SYNTHETIC</div><h1>Sample scenarios</h1><p>Every scenario on this page is a precomputed synthetic fixture. It is clearly labelled in the report and is never used as a fallback for live analysis.</p></section>
    <section className="sample-index">
      {SAMPLE_SCENARIOS.map((scenario) => <article className="panel sample-card" key={scenario.id}>
        <span className="mode-pill sample"><Sparkles size={13} /> PRECOMPUTED SAMPLE</span>
        <h2>{scenario.report.pullRequest.title}</h2>
        <p>{scenario.description}</p>
        <dl><div><dt>Repository</dt><dd>{scenario.report.repository.owner}/{scenario.report.repository.name}</dd></div><div><dt>Pull request</dt><dd>#{scenario.report.pullRequest.number}</dd></div><div><dt>Findings</dt><dd>{scenario.report.findings.length}</dd></div><div><dt>Completeness</dt><dd>{scenario.report.completeness.status}</dd></div></dl>
        <Link className="primary-button" to={`/sample/${scenario.id}`}>Open sample <ArrowRight size={15} /></Link>
      </article>)}
    </section>
  </main>;
}
