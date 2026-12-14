import type { AnalysisReport } from "@changetrace/contracts";

export function EvidenceDrawer({ report, selectedEdgeId, selectedNodeId, onSelectEdge }: { report: AnalysisReport; selectedEdgeId: string | null; selectedNodeId: string | null; onSelectEdge: (id: string) => void }) {
  const nodeById = new Map(report.graph.nodes.map((item) => [item.id, item]));
  const edgeById = new Map(report.graph.edges.map((item) => [item.id, item]));
  const visibleEdgeIds = new Set<string>();
  for (const path of report.graph.impactPaths) {
    if (path.confidence === "UNKNOWN" || !path.edgeIds.length || !nodeById.has(path.seedNodeId) || !nodeById.has(path.impactedNodeId)) continue;
    let currentId = path.seedNodeId;
    const valid = path.edgeIds.every((id) => {
      const item = edgeById.get(id);
      if (!item || !item.evidence.length || item.confidence === "UNKNOWN" || item.type === "UNRESOLVED" || item.to !== currentId || !nodeById.has(item.from) || !nodeById.has(item.to) || nodeById.get(item.from)?.type === "UNRESOLVED" || nodeById.get(item.to)?.type === "UNRESOLVED") return false;
      currentId = item.from;
      return true;
    });
    if (valid && currentId === path.impactedNodeId) path.edgeIds.forEach((id) => visibleEdgeIds.add(id));
  }
  const visibleEdges = report.graph.edges.filter((item) => visibleEdgeIds.has(item.id));
  const resolvedSourceEdges = report.graph.edges.filter((item) => item.evidence.length > 0 && item.confidence !== "UNKNOWN" && item.type !== "UNRESOLVED" && item.type !== "CONTAINS");
  const fallbackEdges = visibleEdges.length ? [] : resolvedSourceEdges;
  const selectableEdges = visibleEdges.length ? visibleEdges : fallbackEdges;
  const edge = selectableEdges.find((item) => item.id === selectedEdgeId) ?? selectableEdges[0];
  const edgeList = selectableEdges.slice(0, 20);
  const node = report.graph.nodes.find((item) => item.id === selectedNodeId);
  const nodeEdges = node ? report.graph.edges.filter((item) => item.from === node.id || item.to === node.id) : [];
  const relatedFindings = report.findings.filter((finding) => (node && (finding.impactedNodeIds.includes(node.id) || finding.changedNodeIds.includes(node.id))) || (edge && (finding.evidenceIds.some((id) => edge.evidence.some((evidence) => evidence.evidenceId === id)))));
  return <aside className="panel evidence-panel" aria-live="polite">
    <div className="panel-kicker">SELECTED EDGE EVIDENCE</div>
    {node ? <div className="selected-node-block"><h3>{node.label}</h3><p>{node.type} · {node.changed ? "changed in this pull request" : "indexed impact"}{node.path ? ` · ${node.path}` : ""}</p></div> : edge ? <h3>{report.graph.nodes.find((item) => item.id === edge.from)?.label ?? edge.from} → {report.graph.nodes.find((item) => item.id === edge.to)?.label ?? edge.to}</h3> : <p>No graph edge is available in the indexed report.</p>}
    {edge && <>
      <p>{edge.type} · {edge.detector} · rule {edge.ruleVersion} · {edge.confidence}</p>
      {selectableEdges.length > 0 && <div className="edge-list"><strong>{visibleEdges.length ? "Edges in supported impact paths" : "Resolved source relationships · not an impact path"}{selectableEdges.length > edgeList.length ? ` · showing ${edgeList.length} of ${selectableEdges.length}` : ""}</strong>{edgeList.map((item) => <button key={item.id} type="button" className={`edge-button ${edge.id === item.id ? "selected" : ""}`} aria-pressed={edge.id === item.id} onClick={() => onSelectEdge(item.id)}><strong>{report.graph.nodes.find((graphNode) => graphNode.id === item.from)?.label ?? item.from} → {report.graph.nodes.find((graphNode) => graphNode.id === item.to)?.label ?? item.to}</strong><small>{item.type} · {item.confidence}</small></button>)}</div>}
      {edge.evidence.map((item) => <div key={item.evidenceId} className="evidence-location"><code>{item.path}{item.startLine ? `:${item.startLine}${item.startColumn ? `:${item.startColumn}` : ""}` : ""}</code><small>Snapshot {item.snapshotSha} · {item.evidenceKind}</small><small>{item.excerptHash ? `Excerpt hash ${item.excerptHash}` : "No source excerpt is retained in this report."}</small></div>)}
      {!edge.evidence.length && <p className="section-note">This edge has no attached source evidence. Path and snapshot identity remain disclosed; no excerpt is invented.</p>}
      {edge.limitations?.map((limitation) => <p key={limitation} className="section-note">{limitation}</p>)}
    </>}
    {node && nodeEdges.filter((item) => visibleEdgeIds.has(item.id) && item.confidence !== "UNKNOWN").length > 0 && <div className="node-edge-links"><strong>Edges touching this node</strong>{nodeEdges.filter((item) => visibleEdgeIds.has(item.id) && item.confidence !== "UNKNOWN").map((item) => <button key={item.id} type="button" className="link-button" onClick={() => onSelectEdge(item.id)}>{item.type} · {item.confidence}</button>)}</div>}
    {relatedFindings.length > 0 && <div className="node-edge-links"><strong>Related findings</strong>{relatedFindings.map((finding) => <span key={finding.id} className="path-chip">{finding.ruleId}</span>)}</div>}
    <div className="panel direction-panel"><div><strong>Evidence, not a runtime claim</strong><p>Paths and SHAs above identify the inspected snapshot. Source text is not included in the report; when a patch was not retained, the file-level state is shown instead.</p></div></div>
  </aside>;
}
