import { describe, expect, it } from "vitest";
import fc from "fast-check";
import type { Confidence, GraphEdge, GraphNode, ImpactPath } from "@changetrace/contracts";
import { boundGraph, GRAPH_EDGE_CAP, GRAPH_NODE_CAP, traceReverseImpactDetailed } from "./index";

/**
 * Deterministic property suite for reverse impact traversal (LLD §22.4, NFR-015).
 * The generator is seeded by fast-check, so a failure reports a reproducible counterexample.
 */
const rank: Record<Confidence, number> = { CONFIRMED: 0, PROBABLE: 1, POSSIBLE: 2, UNKNOWN: 3 };
const nodeArb = fc.integer({ min: 0, max: 6 }).map((value) => `N${value}`);
const edgeArb: fc.Arbitrary<GraphEdge[]> = fc
  .array(
    fc.record({
      from: nodeArb,
      to: nodeArb,
      confidence: fc.constantFrom<Confidence>("CONFIRMED", "PROBABLE", "POSSIBLE", "UNKNOWN"),
      type: fc.constantFrom("IMPORTS", "CALLS", "EXTENDS", "UNRESOLVED", "TESTS", "CONTAINS")
    }),
    { maxLength: 24 }
  )
  .map((edges) => edges.map((edge, index) => ({ ...edge, id: `e${index}`, detector: "property-test", ruleVersion: "1.0", evidence: [] })));
const scenarioArb = fc.record({
  edges: edgeArb,
  seeds: fc.uniqueArray(nodeArb, { maxLength: 3 }),
  maxDepth: fc.integer({ min: 1, max: 5 }),
  maxPaths: fc.integer({ min: 1, max: 12 }),
  includePossible: fc.boolean()
});

describe("reverse impact traversal properties (LLD §22.4, NFR-015)", () => {
  it("every returned path follows an incoming edge chain from its seed with no repeated node", () => {
    fc.assert(
      fc.property(scenarioArb, ({ edges, seeds, maxDepth, maxPaths, includePossible }) => {
        const { paths } = traceReverseImpactDetailed(seeds, edges, { maxDepth, maxPathsPerSeed: maxPaths, includePossible });
        const byId = new Map(edges.map((edge) => [edge.id, edge]));
        const excludedTypes = new Set(["CONTAINS"]);
        for (const path of paths) {
          expect(seeds).toContain(path.seedNodeId);
          expect(path.edgeIds.length).toBeGreaterThan(0);
          expect(path.depth).toBe(path.edgeIds.length);
          expect(path.depth).toBeLessThanOrEqual(maxDepth);
          const chain = path.edgeIds.map((id) => {
            const edge = byId.get(id);
            expect(edge).toBeDefined();
            expect(excludedTypes.has(edge!.type)).toBe(false);
            if (!includePossible) expect(rank[edge!.confidence]).toBeLessThanOrEqual(rank.PROBABLE);
            return edge!;
          });
          expect(chain[0]!.to).toBe(path.seedNodeId);
          for (let index = 1; index < chain.length; index += 1) expect(chain[index]!.to).toBe(chain[index - 1]!.from);
          expect(chain.at(-1)!.from).toBe(path.impactedNodeId);
          const visited = [path.seedNodeId, ...chain.map((edge) => edge.from)];
          expect(new Set(visited).size).toBe(visited.length);
        }
      }),
      { numRuns: 150 }
    );
  });

  it("never claims more confidence than the weakest edge in the path", () => {
    fc.assert(
      fc.property(scenarioArb, ({ edges, seeds, maxDepth, maxPaths, includePossible }) => {
        const { paths } = traceReverseImpactDetailed(seeds, edges, { maxDepth, maxPathsPerSeed: maxPaths, includePossible });
        const byId = new Map(edges.map((edge) => [edge.id, edge]));
        for (const path of paths) {
          const worst = path.edgeIds.reduce((value, id) => Math.max(value, rank[byId.get(id)!.confidence]), rank.CONFIRMED);
          expect(rank[path.confidence]).toBe(worst);
          if (worst > rank.CONFIRMED) expect(path.confidence).not.toBe("CONFIRMED");
        }
      }),
      { numRuns: 150 }
    );
  });

  it("is deterministic and returns paths in stable sorted order", () => {
    fc.assert(
      fc.property(scenarioArb, ({ edges, seeds, maxDepth, maxPaths, includePossible }) => {
        const first = traceReverseImpactDetailed(seeds, edges, { maxDepth, maxPathsPerSeed: maxPaths, includePossible });
        const second = traceReverseImpactDetailed(seeds, edges, { maxDepth, maxPathsPerSeed: maxPaths, includePossible });
        expect(second.paths).toEqual(first.paths);
        expect(second.truncated).toBe(first.truncated);
        for (let index = 1; index < first.paths.length; index += 1) {
          const previous = first.paths[index - 1]!, current = first.paths[index]!;
          const order = previous.depth - current.depth || previous.seedNodeId.localeCompare(current.seedNodeId) || previous.impactedNodeId.localeCompare(current.impactedNodeId) || previous.id.localeCompare(current.id);
          expect(order).toBeLessThanOrEqual(0);
        }
      }),
      { numRuns: 150 }
    );
  });

  it("caps the graph deterministically at 15,000 nodes and 60,000 edges and discloses truncation", () => {
    const node = (index: number): GraphNode => ({ id: `N${index}`, type: "FILE", label: `N${index}`, changed: index === 0 });
    const edge = (index: number, from: string, to: string): GraphEdge => ({ id: `e${index}`, from, to, type: "IMPORTS", confidence: "CONFIRMED", detector: "cap-test", ruleVersion: "1.0", evidence: [] });
    const path = (id: string, seedNodeId: string, impactedNodeId: string, edgeIds: string[]): ImpactPath => ({ id, seedNodeId, impactedNodeId, edgeIds, depth: edgeIds.length, confidence: "CONFIRMED" });

    const tooManyNodes = Array.from({ length: GRAPH_NODE_CAP + 1 }, (_, index) => node(index));
    const nodeBound = boundGraph(tooManyNodes, [edge(0, "N0", "N1"), edge(1, "N15000", "N0")], [path("p0", "N1", "N0", ["e0"]), path("p1", "N0", "N15000", ["e1"])]);
    expect(nodeBound.nodes).toHaveLength(GRAPH_NODE_CAP);
    expect(nodeBound.nodes.at(-1)?.id).toBe(`N${GRAPH_NODE_CAP - 1}`);
    expect(nodeBound.truncated).toBe(true);
    // An edge touching an omitted node is removed, and so is any path that depended on it.
    expect(nodeBound.edges.map((item) => item.id)).toEqual(["e0"]);
    expect(nodeBound.paths.map((item) => item.id)).toEqual(["p0"]);

    const endpoints = Array.from({ length: 10 }, (_, index) => node(index));
    const tooManyEdges = Array.from({ length: GRAPH_EDGE_CAP + 1 }, (_, index) => edge(index, `N${index % 10}`, `N${(index + 1) % 10}`));
    const edgeBound = boundGraph(endpoints, tooManyEdges, []);
    expect(edgeBound.nodes).toHaveLength(10);
    expect(edgeBound.edges).toHaveLength(GRAPH_EDGE_CAP);
    expect(edgeBound.truncated).toBe(true);
    expect(boundGraph(endpoints, tooManyEdges.slice(0, GRAPH_EDGE_CAP), []).truncated).toBe(false);
  });

  it("honors the depth bound and per-seed path budget instead of silently dropping paths", () => {
    fc.assert(
      fc.property(scenarioArb, ({ edges, seeds, maxDepth, maxPaths, includePossible }) => {
        const { paths } = traceReverseImpactDetailed(seeds, edges, { maxDepth, maxPathsPerSeed: maxPaths, includePossible });
        for (const seed of [...new Set(seeds)]) expect(paths.filter((path) => path.seedNodeId === seed).length).toBeLessThanOrEqual(maxPaths);
        expect(paths.length).toBeLessThanOrEqual([...new Set(seeds)].length * maxPaths);
        for (const path of paths) expect(path.depth).toBeLessThanOrEqual(maxDepth);
        // Cutting the traversal at depth 1 can only shrink the reachable set.
        const shallower = traceReverseImpactDetailed(seeds, edges, { maxDepth: 1, maxPathsPerSeed: maxPaths, includePossible });
        expect(shallower.paths.every((path) => path.depth <= 1)).toBe(true);
        expect(new Set(shallower.paths.map((path) => path.impactedNodeId)).size).toBeLessThanOrEqual(new Set(paths.map((path) => path.impactedNodeId)).size);
      }),
      { numRuns: 150 }
    );
  });
});
