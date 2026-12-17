import { BP344_CONFIG, evaluateEdgeCompliance, type Bp344Config } from '../data/bp344Config';
import { DOOR_TYPES, NODE_TYPES, SURFACE_TYPES, type Edge, type FacilityGraph, type Node } from '../data/types';
import { segmentIsWalkable, type Point } from '../geometry';
import { clearSegment } from '../scan';

export type ValidationSeverity = 'error' | 'warning';

export type ValidationCode =
  | 'DUPLICATE_NODE_ID'
  | 'DUPLICATE_EDGE_ID'
  | 'MISSING_NODE_ATTRIBUTE'
  | 'INVALID_COORDINATES'
  | 'DANGLING_EDGE'
  | 'SELF_LOOP'
  | 'INVALID_DISTANCE'
  | 'INVALID_SLOPE'
  | 'INVALID_CLEAR_WIDTH'
  | 'MISSING_EDGE_ATTRIBUTE'
  | 'INVALID_VIA_COORDINATES'
  | 'GEOMETRY_ERROR'
  | 'DISCONNECTED_NODE'
  | 'DISCONNECTED_COMPONENT'
  | 'ONE_WAY_TRAP'
  | 'ONE_WAY_ELEVATOR'
  | 'UNMEASURED_EDGE';

export interface ValidationIssue {
  code: ValidationCode;
  severity: ValidationSeverity;
  message: string;
  nodeId?: string;
  edgeId?: string;
}

export interface GraphValidationReport {
  /** True when zero blocking `error` issues exist (warnings still allow routing). */
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  issues: ValidationIssue[];
}

const VALID_NODE_TYPES = new Set<string>(NODE_TYPES);
const VALID_DOOR_TYPES = new Set<string>(DOOR_TYPES);
const VALID_SURFACE_TYPES = new Set<string>(SURFACE_TYPES);

const validationCache = new WeakMap<FacilityGraph, { sig: string; report: GraphValidationReport }>();

export function graphSignature(graph: FacilityGraph): string {
  let s = `${graph.id}:${graph.nodes.length}:${graph.edges.length}:`;
  for (let i = 0; i < graph.nodes.length; i++) {
    const n = graph.nodes[i];
    s += `${n.id},${n.label},${n.type},${n.floor},${n.building},${n.x},${n.y};`;
  }
  for (let i = 0; i < graph.edges.length; i++) {
    const e = graph.edges[i];
    s += `${e.id},${e.from},${e.to},${e.distance},${e.hasStairs ? 1 : 0},${e.slope ?? 'n'},${e.clearWidth ?? 'n'},${e.doorType},${e.elevator ? 1 : 0},${e.surface},${e.oneWay ? 1 : 0},${e.traversable === false ? 0 : 1},${e.reviewed ?? 'u'},${e.manualAccessible ?? 'u'}`;
    if (e.via?.length) {
      for (let j = 0; j < e.via.length; j++) {
        s += `,${e.via[j][0]}_${e.via[j][1]}`;
      }
    }
    s += ';';
  }
  if (graph.walkableAreas) s += `W:${Object.keys(graph.walkableAreas).join(',')};`;
  if (graph.clearanceGrids) {
    s += 'G:';
    for (const [k, g] of Object.entries(graph.clearanceGrids)) {
      let sum = 0;
      for (let i = 0; i < g.cells.length; i++) sum = (sum * 31 + g.cells[i]) | 0;
      s += `${k}:${g.width}x${g.height}:${g.imageWidth}x${g.imageHeight}:${sum},`;
    }
  }
  return s;
}

export function nodeIsMapped(graph: FacilityGraph, node: Node): boolean {
  if (graph.clearanceGrids) {
    const grid = graph.clearanceGrids[node.floor];
    if (!grid || !clearSegment(grid, [node.x, node.y], [node.x, node.y])) return false;
  }
  if (graph.walkableAreas) {
    const areas = graph.walkableAreas[node.floor];
    if (!areas || !segmentIsWalkable([node.x, node.y], [node.x, node.y], areas)) return false;
  }
  return true;
}

function edgePolyline(edge: Edge, from: Node, to: Node): Point[] {
  return [[from.x, from.y], ...(edge.via ?? []), [to.x, to.y]];
}

function checkGeometry(graph: FacilityGraph, nodeById: Map<string, Node>, issues: ValidationIssue[]) {
  if (!graph.walkableAreas && !graph.clearanceGrids) return;
  const mappedCache = new Map<string, boolean>();
  const isMapped = (node: Node) => {
    let ok = mappedCache.get(node.id);
    if (ok === undefined) {
      ok = nodeIsMapped(graph, node);
      mappedCache.set(node.id, ok);
    }
    return ok;
  };

  for (const edge of graph.edges) {
    if (edge.traversable === false) continue;
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    if (!from || !to) continue;

    if (!isMapped(from) || !isMapped(to)) {
      issues.push({
        code: 'GEOMETRY_ERROR',
        severity: 'error',
        edgeId: edge.id,
        message: `Path endpoint is outside mapped walkable space: ${edge.id}`,
      });
      continue;
    }

    if (from.floor !== to.floor) {
      const validVertical =
        (edge.elevator && from.type === 'elevator' && to.type === 'elevator') ||
        (edge.hasStairs && from.type === 'stairs' && to.type === 'stairs');
      const misaligned = !!graph.walkableAreas && (from.x !== to.x || from.y !== to.y);
      if (!validVertical || misaligned) {
        issues.push({
          code: 'GEOMETRY_ERROR',
          severity: 'error',
          edgeId: edge.id,
          message: `Invalid cross-floor transition: ${edge.id}`,
        });
      }
      continue;
    }

    const points = edgePolyline(edge, from, to);
    const areas = graph.walkableAreas?.[from.floor];
    const grid = graph.clearanceGrids?.[from.floor];
    for (let i = 1; i < points.length; i++) {
      const outsideArea = areas && !segmentIsWalkable(points[i - 1], points[i], areas);
      const hitsObstacle = grid && !clearSegment(grid, points[i - 1], points[i]);
      if (outsideArea || hitsObstacle) {
        issues.push({
          code: 'GEOMETRY_ERROR',
          severity: 'error',
          edgeId: edge.id,
          message: `Path leaves mapped walkable space: ${edge.id}, segment ${i}`,
        });
      }
    }
  }
}

/**
 * Validates graph structure, attributes, connectivity, one-way integrity,
 * and walkable geometry. Memoized by structural graph signature.
 */
export function validateFacilityGraph(
  graph: FacilityGraph,
  config: Bp344Config = BP344_CONFIG,
): GraphValidationReport {
  const sig = graphSignature(graph);
  const cached = validationCache.get(graph);
  if (cached && cached.sig === sig && config === BP344_CONFIG) return cached.report;

  const issues: ValidationIssue[] = [];
  const nodeById = new Map<string, Node>();
  const edgeIds = new Set<string>();

  for (const node of graph.nodes) {
    if (!node.id || !node.id.trim()) {
      issues.push({
        code: 'MISSING_NODE_ATTRIBUTE',
        severity: 'error',
        message: 'Node is missing a non-empty id.',
      });
      continue;
    }
    if (nodeById.has(node.id)) {
      issues.push({
        code: 'DUPLICATE_NODE_ID',
        severity: 'error',
        nodeId: node.id,
        message: `Duplicate node id: ${node.id}`,
      });
    } else {
      nodeById.set(node.id, node);
    }

    if (!node.label || !node.label.trim()) {
      issues.push({
        code: 'MISSING_NODE_ATTRIBUTE',
        severity: 'error',
        nodeId: node.id,
        message: `Node ${node.id} is missing a label.`,
      });
    }
    if (!node.building || !node.building.trim()) {
      issues.push({
        code: 'MISSING_NODE_ATTRIBUTE',
        severity: 'error',
        nodeId: node.id,
        message: `Node ${node.id} is missing a building identifier.`,
      });
    }
    if (!VALID_NODE_TYPES.has(node.type)) {
      issues.push({
        code: 'MISSING_NODE_ATTRIBUTE',
        severity: 'error',
        nodeId: node.id,
        message: `Node ${node.id} has invalid type "${String(node.type)}".`,
      });
    }
    if (!Number.isFinite(node.floor) || !Number.isFinite(node.x) || !Number.isFinite(node.y)) {
      issues.push({
        code: 'INVALID_COORDINATES',
        severity: 'error',
        nodeId: node.id,
        message: `Node ${node.id} has non-finite floor or (x, y) coordinates.`,
      });
    }
  }

  // Adjacency structures for connectivity and one-way trap detection.
  const undirected = new Map<string, Set<string>>();
  const directedOut = new Map<string, { to: string; edgeId: string }[]>();
  const directedIn = new Map<string, { from: string; edgeId: string }[]>();
  for (const id of nodeById.keys()) {
    undirected.set(id, new Set());
    directedOut.set(id, []);
    directedIn.set(id, []);
  }

  let hasOneWay = false;

  for (const edge of graph.edges) {
    if (!edge.id || !edge.id.trim()) {
      issues.push({
        code: 'MISSING_EDGE_ATTRIBUTE',
        severity: 'error',
        message: `Edge (${edge.from} -> ${edge.to}) is missing an id.`,
      });
    } else if (edgeIds.has(edge.id)) {
      issues.push({
        code: 'DUPLICATE_EDGE_ID',
        severity: 'error',
        edgeId: edge.id,
        message: `Duplicate edge id: ${edge.id}`,
      });
    } else {
      edgeIds.add(edge.id);
    }

    const fromNode = nodeById.get(edge.from);
    const toNode = nodeById.get(edge.to);
    if (!fromNode || !toNode) {
      issues.push({
        code: 'DANGLING_EDGE',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} references missing endpoint (${!fromNode ? edge.from : edge.to}).`,
      });
      continue;
    }

    if (edge.from === edge.to) {
      issues.push({
        code: 'SELF_LOOP',
        severity: 'error',
        edgeId: edge.id,
        nodeId: edge.from,
        message: `Edge ${edge.id} is a self-loop on node ${edge.from}.`,
      });
    }

    if (!Number.isFinite(edge.distance) || edge.distance < 0) {
      issues.push({
        code: 'INVALID_DISTANCE',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} has invalid distance: ${edge.distance}.`,
      });
    }

    if (edge.slope !== null && (!Number.isFinite(edge.slope) || edge.slope < 0 || edge.slope > 1)) {
      issues.push({
        code: 'INVALID_SLOPE',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} has invalid slope ratio: ${edge.slope} (expected 0..1 or null).`,
      });
    }

    if (edge.clearWidth !== null && (!Number.isFinite(edge.clearWidth) || edge.clearWidth <= 0)) {
      issues.push({
        code: 'INVALID_CLEAR_WIDTH',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} has invalid clearWidth: ${edge.clearWidth} (expected > 0 or null).`,
      });
    }

    if (!VALID_DOOR_TYPES.has(edge.doorType)) {
      issues.push({
        code: 'MISSING_EDGE_ATTRIBUTE',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} has invalid doorType "${String(edge.doorType)}".`,
      });
    }

    if (!VALID_SURFACE_TYPES.has(edge.surface)) {
      issues.push({
        code: 'MISSING_EDGE_ATTRIBUTE',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} has invalid surface "${String(edge.surface)}".`,
      });
    }

    if (edge.via?.some(p => !Array.isArray(p) || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) {
      issues.push({
        code: 'INVALID_VIA_COORDINATES',
        severity: 'error',
        edgeId: edge.id,
        message: `Edge ${edge.id} has invalid via polyline coordinates.`,
      });
    }

    if (edge.oneWay && edge.elevator) {
      issues.push({
        code: 'ONE_WAY_ELEVATOR',
        severity: 'warning',
        edgeId: edge.id,
        message: `Elevator edge ${edge.id} is marked oneWay; elevators should normally serve both directions.`,
      });
    }

    const compliance = evaluateEdgeCompliance(edge, config);
    if (compliance.unmeasured) {
      issues.push({
        code: 'UNMEASURED_EDGE',
        severity: 'warning',
        edgeId: edge.id,
        message: `Edge ${edge.id} lacks numeric slope/clearWidth measurements.`,
      });
    }

    if (edge.traversable !== false && edge.from !== edge.to) {
      undirected.get(edge.from)!.add(edge.to);
      undirected.get(edge.to)!.add(edge.from);
      directedOut.get(edge.from)!.push({ to: edge.to, edgeId: edge.id });
      directedIn.get(edge.to)!.push({ from: edge.from, edgeId: edge.id });
      if (edge.oneWay) {
        hasOneWay = true;
      } else {
        directedOut.get(edge.to)!.push({ to: edge.from, edgeId: edge.id });
        directedIn.get(edge.from)!.push({ from: edge.to, edgeId: edge.id });
      }
    }
  }

  // Geometry validation (walkableAreas / clearanceGrids).
  checkGeometry(graph, nodeById, issues);

  // Disconnected nodes & weakly connected components.
  const visited = new Set<string>();
  const components: string[][] = [];
  for (const id of nodeById.keys()) {
    if (undirected.get(id)!.size === 0) {
      visited.add(id);
      issues.push({
        code: 'DISCONNECTED_NODE',
        severity: 'warning',
        nodeId: id,
        message: `Node ${id} (${nodeById.get(id)!.label}) has no traversable connections.`,
      });
      continue;
    }
    if (visited.has(id)) continue;
    const comp: string[] = [];
    const queue = [id];
    visited.add(id);
    while (queue.length) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const nxt of undirected.get(cur)!) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    components.push(comp);
  }

  if (components.length > 1) {
    // Flag smaller disconnected islands so authors can link them.
    components.sort((a, b) => b.length - a.length);
    for (let i = 1; i < components.length; i++) {
      issues.push({
        code: 'DISCONNECTED_COMPONENT',
        severity: 'warning',
        nodeId: components[i][0],
        message: `Disconnected subgraph of ${components[i].length} nodes (starting at ${components[i][0]}) cannot reach the main network.`,
      });
    }
  }

  // One-way mistake detection: check for dead-end sinks (reachable via one-way with no exit)
  // or asymmetric one-way edges that break strong connectivity in a non-exit node.
  if (hasOneWay) {
    for (const [id, node] of nodeById) {
      const outs = directedOut.get(id)!;
      const ins = directedIn.get(id)!;
      if (ins.length > 0 && outs.length === 0 && node.type !== 'exit') {
        issues.push({
          code: 'ONE_WAY_TRAP',
          severity: 'warning',
          nodeId: id,
          edgeId: ins[0].edgeId,
          message: `One-way dead-end trap at ${id} (${node.label}): incoming edge(s) exist with no outgoing path.`,
        });
      } else if (outs.length > 0 && ins.length === 0 && node.type !== 'entrance' && node.type !== 'parking') {
        issues.push({
          code: 'ONE_WAY_TRAP',
          severity: 'warning',
          nodeId: id,
          edgeId: outs[0].edgeId,
          message: `Unreachable one-way source at ${id} (${node.label}): outgoing edge(s) exist with no incoming path.`,
        });
      }
    }
  }

  const errors = issues.filter(i => i.severity === 'error');
  const warnings = issues.filter(i => i.severity === 'warning');
  const report: GraphValidationReport = {
    valid: errors.length === 0,
    errors,
    warnings,
    issues,
  };

  if (config === BP344_CONFIG) {
    validationCache.set(graph, { sig, report });
  }
  return report;
}
