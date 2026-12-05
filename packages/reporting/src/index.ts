import { AnalysisReportSchema, type AnalysisReport } from "@changetrace/contracts";

export function serializeReport(report: AnalysisReport): string {
  const parsed = AnalysisReportSchema.parse(report);
  return `${JSON.stringify(parsed, null, 2)}\n`;
}
export function renderMarkdown(report: AnalysisReport): string {
  const safe = AnalysisReportSchema.parse(report);
  const lines = ["# ChangeTrace impact report", "", `- Repository: \`${safe.repository.owner}/${safe.repository.name}\``, `- Pull request: #${safe.pullRequest.number} — ${escapeInline(safe.pullRequest.title)}`, `- Base SHA: \`${safe.pullRequest.baseSha}\``, `- Head SHA: \`${safe.pullRequest.headSha}\``, `- Engine: \`${safe.engine.version}\` | Schema: \`${safe.schemaVersion}\``, `- Analysis: **${safe.completeness.status}**`, "", `## Release recommendation: ${safe.risk.recommendation}`, `Risk index: **${safe.risk.index}/100** — ${safe.risk.caveat}`, "", "## Summary", `- Changed files: ${safe.summary.changedFiles}`, `- Changed symbols: ${safe.summary.changedSymbols}`, `- Impacted services: ${safe.summary.impactedServices}`, `- Candidate tests: ${safe.summary.candidateTests}`, "- Tests executed by ChangeTrace: 0", "", "## Findings"];
  if (!safe.findings.length) lines.push("No findings were generated from the supported evidence in scope.");
  for (const finding of safe.findings) lines.push(`### ${finding.severity}: ${escapeInline(finding.title)}`, "", escapeInline(finding.explanation), `- Confidence: ${finding.confidence}`, `- Evidence IDs: ${finding.evidenceIds.map(escapeInline).join(", ") || "None"}`, `- Next step: ${finding.recommendedActions.map(escapeInline).join("; ") || "Review available evidence."}`, "");
  lines.push("## Limitations", ...safe.completeness.limitations.map((item) => `- ${escapeInline(item)}`), "- Candidate tests are suggestions and were not executed.");
  return `${lines.join("\n")}\n`;
}
function escapeInline(text: string): string { return text.replace(/[<>`]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "`": "\\`" })[char]!); }
