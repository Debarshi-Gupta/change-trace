import { useMemo, useState } from "react";
import { Background, Controls, MarkerType, ReactFlow, type Edge as FlowEdge, type Node as FlowNode } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { AnalysisReport, GraphEdge } from "@changetrace/contracts";

const VISIBLE_NODE_BUDGET = 40;
const VISIBLE_EDGE_BUDGET = 60;

interface ProjectedNode { id: string; label: string; type: string; changed: boolean; depth: number; }
interface ProjectedEdge { id: string; from: string; to: string; confidence: string; type: string; }
interface GraphProjection {
  nodes: ProjectedNode[];
  edges: ProjectedEdge[];
  paths: AnalysisReport["graph"]["impactPaths"];
  omittedPaths: number;
  unresolvedEdges: GraphEdge[];
}

/** Keep only complete, report-backed paths whose edges and endpoints are displayable. */
export function projectGraph(report: AnalysisReport, nodeBudget = VISIBLE_NODE_BUDGET, edgeBudget = VISIBLE_EDGE_BUDGET): GraphProjection {
  const nodeById = new Map(report.graph.nodes.map((node) => [node.id, node]));
  const edgeById = new Map(report.graph.edges.map((edge) => [edge.id, edge]));
  const candidates = report.graph.impactPaths.filter((path) => path.edgeIds.length > 0 && path.confidence !== "UNKNOWN").filter((path) => {
    if (!nodeById.has(path.seedNodeId) || !nodeById.has(path.impactedNodeId)) return false;
    let currentId = path.seedNodeId;
    const edgesAreContinuous = path.edgeIds.every((id) => {
      const edge = edgeById.get(id);
      if (!edge || !edge.evidence.length || edge.confidence === "UNKNOWN" || edge.type === "UNRESOLVED" || edge.to !== currentId || !nodeById.has(edge.from) || !nodeById.has(edge.to) || nodeById.get(edge.from)?.type === "UNRESOLVED" || nodeById.get(edge.to)?.type === "UNRESOLVED") return false;
      currentId = edge.from;
      return true;
    });
    return edgesAreContinuous && currentId === path.impactedNodeId;
  });
  const keptPaths: GraphProjection["paths"] = [];
  const edgeMap = new Map<string, ProjectedEdge>();
  const depthByNode = new Map<string, number>();

  for (const path of candidates) {
    const edgeIds = path.edgeIds.filter((id) => !edgeMap.has(id));
    const addedEdges = edgeIds.map((id) => edgeById.get(id)!).filter(Boolean);
    const newNodes = new Set<string>([path.seedNodeId, path.impactedNodeId]);
    for (const id of path.edgeIds) {
      const edge = edgeById.get(id)!;
      newNodes.add(edge.from);
      newNodes.add(edge.to);
    }
    const projectedNodeCount = new Set([...depthByNode.keys(), ...newNodes]).size;
    const projectedEdgeCount = edgeMap.size + addedEdges.length;
    if (projectedNodeCount > nodeBudget || projectedEdgeCount > edgeBudget) continue;

    keptPaths.push(path);
    let currentId = path.seedNodeId;
    depthByNode.set(currentId, Math.min(depthByNode.get(currentId) ?? 0, 0));
    for (const id of path.edgeIds) {
      const edge = edgeById.get(id)!;
      edgeMap.set(id, { id, from: edge.from, to: edge.to, confidence: edge.confidence, type: edge.type });
      const nextDepth = (depthByNode.get(currentId) ?? 0) + 1;
      depthByNode.set(edge.from, Math.min(depthByNode.get(edge.from) ?? Number.POSITIVE_INFINITY, nextDepth));
      currentId = edge.from;
    }
  }

  const nodes: ProjectedNode[] = [...depthByNode.entries()].map(([id, depth]) => {
    const node = nodeById.get(id)!;
    return { id, label: node.label, type: node.type, changed: node.changed === true || report.graph.impactPaths.some((path) => path.seedNodeId === id), depth };
  }).sort((a, b) => a.depth - b.depth || a.id.localeCompare(b.id));

  return {
    nodes,
    edges: [...edgeMap.values()].sort((a, b) => a.id.localeCompare(b.id)),
    paths: keptPaths,
    omittedPaths: candidates.length - keptPaths.length,
    unresolvedEdges: report.graph.edges.filter((edge) => edge.confidence === "UNKNOWN" || edge.type === "UNRESOLVED")
  };
}

export function GraphView({ report, selectedNodeId, onSelectNode, onSelectEdge }: { report: AnalysisReport; selectedNodeId: string | null; onSelectNode: (id: string | null) => void; onSelectEdge: (id: string) => void }) {
  const projection = useMemo(() => projectGraph(report), [report]);
  const [query, setQuery] = useState("");
  const filtered = projection.nodes.filter((node) => node.label.toLowerCase().includes(query.toLowerCase()) || node.id.toLowerCase().includes(query.toLowerCase()));
  const nodes: FlowNode[] = useMemo(() => {
    const byDepth = new Map<number, ProjectedNode[]>();
    for (const node of filtered) byDepth.set(node.depth, [...(byDepth.get(node.depth) ?? []), node]);
    const positions = new Map<string, { x: number; y: number }>();
    for (const [depth, layer] of byDepth) {
      layer.sort((a, b) => a.id.localeCompare(b.id));
      layer.forEach((node, index) => positions.set(node.id, { x: -depth * 270, y: index * 105 - ((layer.length - 1) * 105) / 2 }));
    }
    return filtered.map((node) => ({
      id: node.id,
      position: positions.get(node.id) ?? { x: 0, y: 0 },
      data: { label: `${node.label}\n${node.type}${node.changed ? " · changed" : ""}` },
      selected: selectedNodeId === node.id,
      style: { border: node.changed ? "2px solid #b45309" : "1px solid #536381", borderRadius: 9, padding: 10, whiteSpace: "pre-line", fontSize: 12, lineHeight: 1.4, width: 205, background: node.changed ? "#30261b" : "#151e30", color: "#edf2ff" }
    }));
  }, [filtered, selectedNodeId]);
  const visibleEdges = projection.edges.filter((edge) => filtered.some((node) => node.id === edge.from) && filtered.some((node) => node.id === edge.to));
  const edges: FlowEdge[] = useMemo(() => visibleEdges.map((edge) => ({
    id: edge.id,
    source: edge.from,
    target: edge.to,
    label: `${edge.type} · ${edge.confidence}`,
    markerEnd: { type: MarkerType.ArrowClosed, color: edge.confidence === "CONFIRMED" ? "#48d6ad" : "#efb55d" },
    style: { stroke: edge.confidence === "CONFIRMED" ? "#48d6ad" : "#efb55d", strokeDasharray: edge.confidence === "CONFIRMED" ? undefined : "6 4" },
    labelStyle: { fill: "#dce5f7", fontSize: 10 },
    labelBgStyle: { fill: "#111827", fillOpacity: 0.95 }
  })), [visibleEdges]);

  return <div className="graph-view">
    <p className="graph-direction-note">Arrows show the declared dependency direction (consumer → provider); impact is traced back from the changed node to its dependents.</p>
    <div className="graph-toolbar">
      <input aria-label="Search impact path nodes" placeholder="Find a path node" value={query} onChange={(event) => setQuery(event.target.value)} />
      <span className="section-note">Showing {projection.nodes.length} path nodes and {projection.edges.length} evidence-backed edges{projection.omittedPaths ? ` · ${projection.omittedPaths} paths omitted by the display bound` : ""}.</span>
    </div>
    {visibleEdges.length > 0 ? <div className="graph-canvas" role="img" aria-label={`Impact graph with ${filtered.length} displayed nodes and ${visibleEdges.length} evidence-backed edges. A keyboard-accessible path list follows.`}>
      <ReactFlow nodes={nodes} edges={edges} onNodeClick={(_event, node) => onSelectNode(node.id)} onEdgeClick={(_event, edge) => onSelectEdge(edge.id)} onPaneClick={() => onSelectNode(null)} fitView nodesDraggable={false} nodesConnectable={false} elementsSelectable minZoom={0.1} maxZoom={1.6}>
        <Background gap={24} color="#263149" /><Controls showInteractive={false} />
      </ReactFlow>
    </div> : <div className="graph-empty-state"><strong>{query ? "No matching impact path nodes" : "No resolved impact path to draw"}</strong><p>{query ? "Try a different path node or clear the search." : "ChangeTrace did not establish a supported dependent path in the indexed snapshots. This does not prove that no consumers exist."}</p></div>}
    <div className="accessible-list" aria-label="Accessible node and path list">
      <div className="list-title">Impact paths</div>
      <ol className="path-list">
        {projection.paths.map((path) => {
          const impactNode = report.graph.nodes.find((node) => node.id === path.impactedNodeId);
          const seedNode = report.graph.nodes.find((node) => node.id === path.seedNodeId);
          const pathLabels = [seedNode?.label ?? path.seedNodeId, ...path.edgeIds.map((id) => {
            const edge = report.graph.edges.find((item) => item.id === id);
            return report.graph.nodes.find((node) => node.id === edge?.from)?.label ?? edge?.from ?? id;
          })];
          return <li key={path.id}><button type="button" onClick={() => onSelectNode(path.impactedNodeId)} aria-pressed={selectedNodeId === path.impactedNodeId}>
            <span>Changed {pathLabels[0]}{pathLabels.slice(1).map((label) => ` ← ${label}`).join("")}{impactNode && pathLabels.at(-1) !== impactNode.label ? ` ← ${impactNode.label}` : ""}</span>
            <small>Reverse impact depth {path.depth} · path confidence {path.confidence} · {path.edgeIds.length} edge(s)</small>
          </button></li>;
        })}
      </ol>
      {!projection.paths.length && <p className="section-note">No report-backed impact path met the graph’s display rules.</p>}
      {projection.unresolvedEdges.length > 0 && <details className="graph-uncertainty"><summary>{projection.unresolvedEdges.length} unresolved relationship(s) omitted from the graph</summary><ul>{projection.unresolvedEdges.map((edge) => {
        const from = report.graph.nodes.find((node) => node.id === edge.from);
        const to = report.graph.nodes.find((node) => node.id === edge.to);
        const evidence = edge.evidence[0];
        return <li key={edge.id}><strong>{from?.label ?? edge.from} → {to?.label ?? edge.to}</strong><span>{edge.type} · UNKNOWN · {evidence ? `${evidence.path}${evidence.startLine ? `:${evidence.startLine}` : ""}` : edge.detector}</span>{edge.limitations?.map((limitation) => <small key={limitation}>{limitation}</small>)}</li>;
      })}</ul></details>}
    </div>
  </div>;
}
