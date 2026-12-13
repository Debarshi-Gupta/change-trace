import { useMemo, useState } from "react";
import { Background, Controls, ReactFlow, type Edge as FlowEdge, type Node as FlowNode } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { AnalysisReport } from "@changetrace/contracts";

const VISIBLE_NODE_BUDGET = 500;
const AGGREGATE_THRESHOLD = 5_000;

interface GraphProjection {
  nodes: Array<{ id: string; label: string; type: string; changed: boolean; count?: number }>;
  edges: Array<{ id: string; from: string; to: string; confidence: string; type: string }>;
  aggregated: boolean;
  omitted: number;
}

function serviceKey(id: string, path?: string): string {
  if (id.startsWith("SERVICE:") || id.startsWith("GROUP:")) return id;
  const parts = (path ?? id.replace(/^[A-Z_]+:/, "")).split("/").filter(Boolean);
  if (parts.length >= 2 && ["services", "apps", "packages", "libs"].includes(parts[0]!)) return `GROUP:${parts[0]}/${parts[1]}`;
  return `GROUP:${parts[0] ?? "repository"}`;
}

/**
 * Projects the report graph into a bounded, deterministic view. Above 5,000 nodes the
 * changed/impacted nodes are grouped by service or top-level directory so the canvas stays
 * usable; the exact omitted count is disclosed rather than silently dropped.
 */
export function projectGraph(report: AnalysisReport, budget = VISIBLE_NODE_BUDGET, aggregateAbove = AGGREGATE_THRESHOLD): GraphProjection {
  const total = report.graph.nodes.length;
  if (total > aggregateAbove) {
    const groups = new Map<string, { label: string; changed: boolean; count: number }>();
    for (const node of report.graph.nodes) {
      const key = serviceKey(node.id, node.path);
      const group = groups.get(key) ?? { label: key.replace(/^GROUP:/, ""), changed: false, count: 0 };
      group.changed ||= node.changed === true;
      group.count += 1;
      groups.set(key, group);
    }
    const nodes = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, group]) => ({ id, label: group.label, type: "SERVICE", changed: group.changed, count: group.count }));
    const edges = projectedEdges(report, (nodeId) => serviceKey(nodeId, report.graph.nodes.find((node) => node.id === nodeId)?.path));
    return { nodes, edges, aggregated: true, omitted: Math.max(0, total - nodes.length) };
  }
  const ordered = [...report.graph.nodes].sort((a, b) => Number(b.changed === true) - Number(a.changed === true) || a.id.localeCompare(b.id));
  const nodes = ordered.slice(0, budget).map((node) => ({ id: node.id, label: node.label, type: node.type, changed: node.changed === true }));
  const retained = new Set(nodes.map((node) => node.id));
  return { nodes, edges: projectedEdges(report, (id) => id).filter((edge) => retained.has(edge.from) && retained.has(edge.to)), aggregated: false, omitted: total - nodes.length };
}

function projectedEdges(report: AnalysisReport, mapNode: (id: string) => string): GraphProjection["edges"] {
  const seen = new Map<string, GraphProjection["edges"][number]>();
  for (const edge of report.graph.edges) {
    const from = mapNode(edge.from), to = mapNode(edge.to);
    if (from === to) continue;
    const id = `${from}->${to}`;
    if (!seen.has(id)) seen.set(id, { id, from, to, confidence: edge.confidence, type: edge.type });
  }
  return [...seen.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function GraphView({ report, selectedNodeId, onSelectNode }: { report: AnalysisReport; selectedNodeId: string | null; onSelectNode: (id: string | null) => void }) {
  const projection = useMemo(() => projectGraph(report), [report]);
  const [query, setQuery] = useState("");
  const filtered = projection.nodes.filter((node) => node.label.toLowerCase().includes(query.toLowerCase()) || node.id.toLowerCase().includes(query.toLowerCase()));
  const nodes: FlowNode[] = useMemo(() => filtered.map((node, index) => {
    const angle = (2 * Math.PI * index) / Math.max(1, filtered.length);
    const radius = node.changed ? 0 : 220 + (index % 3) * 70;
    return {
      id: node.id,
      position: { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius },
      data: { label: node.count ? `${node.label} (${node.count})` : node.label },
      selected: selectedNodeId === node.id,
      style: { border: node.changed ? "2px solid #b45309" : "1px solid #94a3b8", borderRadius: 12, padding: 8, fontSize: 12, width: 180, background: node.changed ? "#fff7ed" : "#ffffff" }
    };
  }), [filtered, selectedNodeId]);
  const edges: FlowEdge[] = useMemo(() => projection.edges.filter((edge) => filtered.some((node) => node.id === edge.from) && filtered.some((node) => node.id === edge.to)).map((edge) => ({
    id: edge.id, source: edge.from, target: edge.to, label: edge.confidence, animated: false, style: { stroke: edge.confidence === "CONFIRMED" ? "#0f766e" : "#94a3b8", strokeDasharray: edge.confidence === "CONFIRMED" ? undefined : "6 4" }
  })), [projection, filtered]);

  return <div className="graph-view">
    <div className="graph-toolbar">
      <input aria-label="Search graph nodes" placeholder="Find a node" value={query} onChange={(event) => setQuery(event.target.value)} />
      <span className="section-note">{projection.aggregated ? `Grouped above ${AGGREGATE_THRESHOLD.toLocaleString()} nodes; ${projection.omitted} individual nodes are represented by service groups.` : projection.omitted ? `${projection.omitted} nodes are outside the ${VISIBLE_NODE_BUDGET}-node display budget; use the accessible list search.` : "All indexed nodes are shown."}</span>
    </div>
    <div className="graph-canvas" role="img" aria-label={`Impact graph with ${projection.nodes.length} displayed nodes and ${projection.edges.length} edges. A keyboard-accessible list follows.`}>
      <ReactFlow nodes={nodes} edges={edges} onNodeClick={(_event, node) => onSelectNode(node.id)} onPaneClick={() => onSelectNode(null)} fitView nodesDraggable={false} nodesConnectable={false} elementsSelectable minZoom={0.1} maxZoom={1.6}>
        <Background gap={24} /><Controls showInteractive={false} />
      </ReactFlow>
    </div>
    <div className="accessible-list" aria-label="Accessible node and path list">
      <div className="list-title">Accessible node and path list</div>
      {filtered.map((node) => <button key={node.id} type="button" onClick={() => onSelectNode(node.id)} className={selectedNodeId === node.id ? "selected" : ""} aria-pressed={selectedNodeId === node.id}>
        <span>{node.label}</span><small>{node.type}{node.changed ? " · changed" : ""}{node.count ? ` · ${node.count} nodes` : ""}</small>
      </button>)}
      {!filtered.length && <p className="section-note">No node matches this search.</p>}
      <div className="list-title">Impact paths</div>
      <ol className="path-list">
        {report.graph.impactPaths.map((path) => <li key={path.id}>
          <button type="button" onClick={() => onSelectNode(path.impactedNodeId)} aria-pressed={selectedNodeId === path.impactedNodeId}>
            <span>{report.graph.nodes.find((node) => node.id === path.impactedNodeId)?.label ?? path.impactedNodeId}</span>
            <small>depth {path.depth} · {path.confidence} · edges {path.edgeIds.join(" → ")}</small>
          </button>
        </li>)}
      </ol>
      {!report.graph.impactPaths.length && <p className="section-note">No supported downstream path was resolved. An empty graph does not prove that no consumers exist.</p>}
    </div>
  </div>;
}
