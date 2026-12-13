import { Link } from "react-router";
import { CAPABILITY_MATRIX } from "@changetrace/contracts";
import { Check, CircleHelp, ShieldCheck, X } from "lucide-react";

const matrix = CAPABILITY_MATRIX;

export function Capabilities() {
  return <main className="shell info-shell">
    <header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><ShieldCheck size={18} /></span>ChangeTrace</Link><nav className="info-nav" aria-label="Information"><Link to="/analyze">Analyze</Link><Link to="/sample">Samples</Link><Link to="/capabilities">Capabilities</Link><Link to="/about">About</Link></nav></header>
    <section className="info-hero"><div className="eyebrow">CAPABILITY MATRIX · ENGINE {matrix.engineVersion} · SCHEMA {matrix.schemaVersion}</div><h1>What this build analyzes, and what it refuses to claim.</h1><p>ChangeTrace is deterministic static analysis for pull requests. Capabilities below are tied to this engine and grammar version; an unsupported area stays explicitly unsupported.</p></section>
    <section className="info-grid">
      <article className="panel"><h2>Supported</h2><ul className="check-list">
        {matrix.supported.map((item) => <li key={item.title}><Check size={15} /> <strong>{item.title}:</strong> {item.detail}</li>)}
      </ul></article>
      <article className="panel"><h2>Explicitly unsupported</h2><ul className="check-list unsupported">
        {matrix.unsupported.map((item) => <li key={item.name}><X size={15} /> <strong>{item.name}:</strong> {item.detail}</li>)}
      </ul></article>
      <article className="panel"><h2>Confidence semantics</h2><dl className="confidence-list">
        {matrix.confidence.map((item) => <div key={item.level}><dt>{item.level}</dt><dd>{item.meaning}</dd></div>)}
      </dl></article>
      <article className="panel"><h2>Limits</h2><table className="limits-table"><tbody>{matrix.limits.map((item) => <tr key={item.name}><th scope="row">{item.name}</th><td>{item.value}</td></tr>)}</tbody></table></article>
      <article className="panel"><h2>Data retention</h2><p>{matrix.retention}</p></article>
      <article className="panel"><h2>Version tie</h2><p>{matrix.versionTie}</p><p className="section-note"><CircleHelp size={14} /> Offline samples are precomputed fixtures, never a fallback for live analysis.</p><Link className="outline-button" to="/about">Read scope and safety</Link></article>
    </section>
  </main>;
}
