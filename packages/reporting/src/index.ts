import { AnalysisReportSchema, type AnalysisReport } from "@changetrace/contracts";

export function serializeReport(report: AnalysisReport): string {
  const parsed = AnalysisReportSchema.parse(report);
  return `${JSON.stringify(parsed, null, 2)}\n`;
}
export function renderMarkdown(report: AnalysisReport): string {
  const safe = AnalysisReportSchema.parse(report);
  const lines = ["# ChangeTrace impact report", "", `- Repository: \`${safe.repository.owner}/${safe.repository.name}\``, `- Pull request: #${safe.pullRequest.number} — ${escapeInline(safe.pullRequest.title)}`, `- Base SHA: \`${safe.pullRequest.baseSha}\``, `- Head SHA: \`${safe.pullRequest.headSha}\``, `- Engine: \`${safe.engine.version}\` | Schema: \`${safe.schemaVersion}\``, ...(safe.diagnostics.configFingerprint ? [`- Config fingerprint: \`${safe.diagnostics.configFingerprint}\``] : []), `- Analysis: **${safe.completeness.status}**`, "", `## Release recommendation: ${safe.risk.recommendation}`, `Risk index: **${safe.risk.index}/100** — ${safe.risk.caveat}`, "", "## Summary", `- Changed files: ${safe.summary.changedFiles}`, `- Changed symbols: ${safe.summary.changedSymbols}`, `- Impacted services: ${safe.summary.impactedServices}`, `- Candidate tests: ${safe.summary.candidateTests}`, "- Tests executed by ChangeTrace: 0"];
  if (safe.completeness.truncations.length) lines.push("", "## Completeness limits", ...safe.completeness.truncations.map((item) => `- ${escapeInline(item)}`));
  lines.push("", "## Findings");
  if (!safe.findings.length) lines.push("No findings were generated from the supported evidence in scope.");
  for (const finding of safe.findings) lines.push(`### ${finding.severity}: ${escapeInline(finding.title)}`, "", escapeInline(finding.explanation), `- Confidence: ${finding.confidence}`, `- Evidence IDs: ${finding.evidenceIds.map(escapeInline).join(", ") || "None"}`, `- Next step: ${finding.recommendedActions.map(escapeInline).join("; ") || "Review available evidence."}`, "");
  lines.push("## Contract findings");
  if (!safe.contracts.length) lines.push("No contract findings were generated.");
  for (const contract of safe.contracts) lines.push(`- **${escapeInline(contract.severity)} · ${escapeInline(contract.ruleId)}** — ${escapeInline(contract.operation ?? "operation unknown")}; ${escapeInline(contract.schema ?? "schema unknown")}. Finding confidence: ${contract.confidence}; consumer confidence: ${contract.consumerConfidence}.`, `  - Consumers: ${contract.consumerNodeIds.map(escapeInline).join(", ") || "No consumer found in indexed supported scope."}`, `  - Evidence IDs: ${contract.evidenceIds.map(escapeInline).join(", ") || "None"}`, ...contract.limitations.map((item) => `  - Limitation: ${escapeInline(item)}`));
  lines.push("", "## Impact paths");
  if (!safe.graph.impactPaths.length) lines.push("No impact path was resolved from the indexed graph.");
  for (const path of safe.graph.impactPaths) lines.push(`- ${escapeInline(path.seedNodeId)} → ${escapeInline(path.impactedNodeId)} (depth ${path.depth}; ${path.confidence}; edges: ${path.edgeIds.map(escapeInline).join(", ") || "none"})`);
  lines.push("", "## Candidate tests");
  if (!safe.candidateTests.length) lines.push("No candidate tests were identified in the indexed scope.");
  for (const test of safe.candidateTests) lines.push(`- ${escapeInline(test.path)} — ${escapeInline(test.framework ?? "framework unknown")}; ${test.confidence}; ${escapeInline(test.association)}; evidence: ${test.evidenceIds.map(escapeInline).join(", ") || "None"}`);
  lines.push("", "## Recommended tests");
  if (!safe.recommendedTests.length) lines.push("No test is recommended in the indexed scope.");
  for (const test of safe.recommendedTests) lines.push(`${test.rank}. ${escapeInline(test.path)} — ${escapeInline(test.reason)}; ${test.confidence}; ${escapeInline(test.framework ?? "framework unknown")}`);
  lines.push("", "## Tests executed", "0 tests were executed by ChangeTrace. Candidate and recommended tests are suggestions for the developer's own verification.");
  lines.push("", "## Verification gaps");
  if (!safe.verificationGaps.length) lines.push("No indexed-scope verification gap was reported.");
  for (const gap of safe.verificationGaps) lines.push(`- ${escapeInline(gap.message)} (node ${escapeInline(gap.nodeId)}; evidence: ${gap.evidenceIds.map(escapeInline).join(", ") || "None"})`);
  lines.push("", "## Coverage evidence");
  if (!safe.coverageEvidence.length) lines.push("No supported LCOV or JaCoCo coverage report was found in the head snapshot.");
  for (const coverage of safe.coverageEvidence) lines.push(`- **${coverage.revisionStatus}** — ${escapeInline(coverage.reportPath)}; revision ${coverage.revisionSha ? `\`${coverage.revisionSha}\`` : "unknown"}; changed files with matched line hits: ${coverage.changedFiles.map(escapeInline).join(", ") || "none"}; hit lines: ${coverage.hitLines}. ${escapeInline(coverage.limitation)}`);
  lines.push("", "## Risk factors");
  if (!safe.risk.factors.length) lines.push("No risk factor contribution was recorded.");
  for (const factor of safe.risk.factors) lines.push(`- ${escapeInline(factor.ruleId)}: ${factor.points > 0 ? "+" : ""}${factor.points}`);
  lines.push("", "## Evidence index");
  if (!safe.evidence.length) lines.push("No source evidence references were recorded.");
  for (const evidence of safe.evidence) lines.push(`- ${escapeInline(evidence.evidenceId)} — ${escapeInline(evidence.path)}${evidence.startLine ? `:${evidence.startLine}${evidence.startColumn ? `:${evidence.startColumn}` : ""}` : ""}; ${evidence.evidenceKind}; snapshot ${evidence.snapshotSha}`);
  lines.push("", "## Limitations", ...safe.completeness.limitations.map((item) => `- ${escapeInline(item)}`), "- Candidate tests are suggestions and were not executed.");
  return `${lines.join("\n")}\n`;
}
/** Plain tab-separated test-list export for the developer's own runner; ChangeTrace executes nothing. */
export function renderTestList(report: AnalysisReport): string {
  const safe = AnalysisReportSchema.parse(report);
  if (!safe.recommendedTests.length) return "";
  return `${safe.recommendedTests.map((test) => `${test.rank}\t${test.path}\t${test.reason}\t${test.confidence}`).join("\n")}\n`;
}
function escapeInline(text: string): string { return text.replace(/[<>`]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "`": "\\`" })[char]!); }
