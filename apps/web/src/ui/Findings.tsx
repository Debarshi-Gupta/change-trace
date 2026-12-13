import { useMemo, useState } from "react";
import { ChevronRight, CircleHelp } from "lucide-react";
import type { AnalysisReport, RiskFinding } from "@changetrace/contracts";

export const FINDING_CATEGORIES = ["CONTRACT", "SOURCE", "MIGRATION", "CONFIG", "TEST", "OTHER"] as const;
export type FindingCategory = (typeof FINDING_CATEGORIES)[number];

/** Stable category for filters; unknown rules stay OTHER instead of being guessed. */
export function findingCategory(ruleId: string): FindingCategory {
  const rule = ruleId.toUpperCase();
  if (rule.startsWith("OPENAPI") || rule.startsWith("ASYNCAPI")) return "CONTRACT";
  if (rule.includes("MIGRATION")) return "MIGRATION";
  if (rule.includes("CONFIG")) return "CONFIG";
  if (rule.includes("TEST") || rule.includes("COVERAGE") || rule.includes("VERIFICATION")) return "TEST";
  if (rule.includes("SOURCE") || rule.includes("IMPACT") || rule.includes("CONSUMER") || rule.includes("DEPENDENT") || rule.includes("PARSER")) return "SOURCE";
  return "OTHER";
}

export function filterFindings(findings: readonly RiskFinding[], filters: { severity?: string; confidence?: string; category?: string; query?: string }): RiskFinding[] {
  const query = (filters.query ?? "").trim().toLowerCase();
  return findings.filter((finding) =>
    (!filters.severity || finding.severity === filters.severity) &&
    (!filters.confidence || finding.confidence === filters.confidence) &&
    (!filters.category || findingCategory(finding.ruleId) === filters.category) &&
    (!query || `${finding.title} ${finding.ruleId} ${finding.explanation}`.toLowerCase().includes(query))
  );
}

export function Findings({ report, onSelectNode, onSelectEdge }: { report: AnalysisReport; onSelectNode: (id: string) => void; onSelectEdge: (id: string) => void }) {
  const [severity, setSeverity] = useState("");
  const [confidence, setConfidence] = useState("");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => filterFindings(report.findings, { severity, confidence, category, query }), [report.findings, severity, confidence, category, query]);
  const evidence = new Map(report.evidence.map((item) => [item.evidenceId, item]));

  return <section className="panel table-panel findings-panel">
    <div className="panel-heading simple"><div><div className="panel-kicker">DETERMINISTIC FINDINGS</div><h2>What the evidence supports</h2></div><span className="section-note">{filtered.length} of {report.findings.length}</span></div>
    <div className="finding-filters" aria-label="Finding filters">
      <label>Severity<select aria-label="Filter by severity" value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="">All</option>{["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Confidence<select aria-label="Filter by confidence" value={confidence} onChange={(event) => setConfidence(event.target.value)}><option value="">All</option>{["CONFIRMED", "PROBABLE", "POSSIBLE", "UNKNOWN"].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Category<select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All</option>{FINDING_CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Search<input aria-label="Search findings" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rule, title, explanation" /></label>
    </div>
    {filtered.map((finding) => <article key={finding.id} className={`finding-card severity-${finding.severity.toLowerCase()}`}>
      <div className="finding-heading">
        <span className={`severity-pill ${finding.severity.toLowerCase()}`}>{finding.severity}</span>
        <span className={`confidence ${finding.confidence.toLowerCase()}`}>{finding.confidence}</span>
        <span className="rule-id">{finding.ruleId}</span>
        <span className="category-tag">{findingCategory(finding.ruleId)}</span>
      </div>
      <h3>{finding.title}</h3>
      <p>{finding.explanation}</p>
      {finding.impactedNodeIds.length > 0 && <div className="finding-links"><strong>Affected nodes</strong>{finding.impactedNodeIds.map((id) => <button key={id} type="button" className="link-button" onClick={() => onSelectNode(id)}>{report.graph.nodes.find((node) => node.id === id)?.label ?? id}<ChevronRight size={13} /></button>)}</div>}
      {finding.changedNodeIds.length > 0 && <div className="finding-links"><strong>Changed nodes</strong>{finding.changedNodeIds.map((id) => <button key={id} type="button" className="link-button" onClick={() => onSelectNode(id)}>{report.graph.nodes.find((node) => node.id === id)?.label ?? id}<ChevronRight size={13} /></button>)}</div>}
      {finding.evidenceIds.length > 0 && <div className="finding-links"><strong>Evidence</strong>{finding.evidenceIds.map((id) => {
        const item = evidence.get(id);
        return item ? <code key={id}>{item.path}{item.startLine ? `:${item.startLine}` : ""}</code> : <code key={id}>{id}</code>;
      })}</div>}
      {finding.impactPathIds.length > 0 && <div className="finding-links"><strong>Impact paths</strong>{finding.impactPathIds.map((id) => <span key={id} className="path-chip">{id}</span>)}</div>}
      {finding.recommendedActions.length > 0 && <div className="actions"><strong>Recommended actions</strong><ul>{finding.recommendedActions.map((action) => <li key={action}>{action}</li>)}</ul></div>}
      {finding.relatedContractIds.length > 0 && <div className="finding-links"><strong>Contracts</strong>{finding.relatedContractIds.map((id) => <button key={id} type="button" className="link-button" onClick={() => onSelectEdge(id)}>{id}<ChevronRight size={13} /></button>)}</div>}
      {finding.limitations.length > 0 && <div className="finding-limit"><CircleHelp size={15} /> {finding.limitations.join(" ")}</div>}
      <div className="score-line">Risk contribution: <strong>{finding.scoreContribution > 0 ? "+" : ""}{finding.scoreContribution}</strong></div>
    </article>)}
    {!filtered.length && <div className="empty-state"><CircleHelp size={18} /><strong>{report.findings.length ? "No finding matches these filters." : "No findings from the available evidence."}</strong><p>{report.findings.length ? "Clear a filter to see the remaining findings." : "Unsupported or unresolved analysis is disclosed in the completeness section; it is not converted into a finding."}</p></div>}
  </section>;
}
