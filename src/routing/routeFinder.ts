import { BP344_CONFIG, evaluateEdgeCompliance, type Bp344Config } from '../data/bp344Config';
import type { Edge, FacilityGraph, FloorMeta, Node } from '../data/types';
import {
  resolveProfile,
  SHORTEST_PROFILE,
  type BuiltInProfileId,
  type RoutingProfile,
} from './profiles';
import {
  computeTurn,
  countTurns,
  describeAvoidedFeatures,
  estimateTravelTimeSec,
  generateSteps,
  type RouteStep,
} from './steps';
import { nodeIsMapped, validateFacilityGraph } from './validator';

export type RoutingAlgorithm = 'dijkstra' | 'astar';
export type RouteStatus = 'found' | 'unreachable' | 'invalid';

export interface RouteTraceStep {
  node: string;
  distance: number;
  relaxed: { node: string; edgeId: string; distance: number }[];
}

export interface RouteFinderOptions {
  algorithm?: RoutingAlgorithm;
  closedEdgeIds?: ReadonlySet<string>;
  floors?: readonly FloorMeta[];
  bp344Config?: Bp344Config;
  trace?: RouteTraceStep[];
}

export interface RouteFinderResult {
  status: RouteStatus;
  profile: string;
  algorithm: RoutingAlgorithm;
  /** Ordered node IDs from start to destination (empty when not found). */
  path: string[];
  /** Ordered edge IDs traversed along `path`. */
  edgeIds: string[];
  /** Total metric distance in meters (null when not found). */
  distance: number | null;
  /** Estimated travel duration in seconds (null when not found). */
  estimatedTime: number | null;
  steps: RouteStep[];
  /** Barriers present on the shortest traversable route that this profile avoided. */
  avoidedFeatures: string[];
  /** Non-blocking BP 344 2024 RIRR or unmeasured-edge advisories along the route. */
  advisories: string[];
  /** Clear explanation when `status` is 'invalid' or 'unreachable' (null on normal 'found'). */
  reason: string | null;
  metrics: {
    computationMs: number;
    visitedNodes: number;
    turnCount: number;
  };
}

interface HeapItem {
  stateKey: string;
  nodeId: string;
  prevEdgeId: string | null;
  prevNodeId: string | null;
  g: number;
  f: number;
}

const EPS = 1e-12;

function compareHeap(a: HeapItem, b: HeapItem): number {
  const fDiff = a.f - b.f;
  if (Math.abs(fDiff) > EPS) return fDiff;
  const gDiff = a.g - b.g;
  if (Math.abs(gDiff) > EPS) return gDiff;
  return a.stateKey < b.stateKey ? -1 : a.stateKey > b.stateKey ? 1 : 0;
}

class MinHeap {
  private items: HeapItem[] = [];

  push(entry: HeapItem) {
    const arr = this.items;
    let i = arr.length;
    arr.push(entry);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (compareHeap(arr[p], entry) <= 0) break;
      arr[i] = arr[p];
      i = p;
    }
    arr[i] = entry;
  }

  pop(): HeapItem | undefined {
    const arr = this.items;
    const first = arr[0];
    const last = arr.pop();
    if (arr.length && last) {
      let i = 0;
      while (i * 2 + 1 < arr.length) {
        let c = i * 2 + 1;
        if (c + 1 < arr.length && compareHeap(arr[c + 1], arr[c]) < 0) c++;
        if (compareHeap(last, arr[c]) <= 0) break;
        arr[i] = arr[c];
        i = c;
      }
      arr[i] = last;
    }
    return first;
  }
}

interface SearchOutcome {
  found: boolean;
  nodeIds: string[];
  edgeIds: string[];
  distance: number | null;
  visitedNodes: number;
}

function runCoreSearch(
  graph: FacilityGraph,
  nodeById: Map<string, Node>,
  edgeById: Map<string, Edge>,
  start: string,
  end: string,
  profile: RoutingProfile,
  algorithm: RoutingAlgorithm,
  closedEdgeIds: ReadonlySet<string> | undefined,
  config: Bp344Config,
  trace?: RouteTraceStep[],
): SearchOutcome {
  const hasClearanceGrids = !!graph.clearanceGrids;
  const adj = new Map<string, { next: string; edge: Edge; weight: number }[]>();
  for (const id of nodeById.keys()) adj.set(id, []);

  // Track guaranteed admissible Euclidean scale for A* so h(u) <= true distance on any graph.
  let minScale = graph.metersPerPixel ?? Infinity;
  let hasSameFloorMetricEdge = false;

  for (const edge of graph.edges) {
    const fromNode = nodeById.get(edge.from)!;
    const toNode = nodeById.get(edge.to)!;

    const fwdCtx = { edge, from: fromNode, to: toNode, closedEdgeIds, hasClearanceGrids, bp344Config: config };
    if (profile.allowEdge(fwdCtx)) {
      const weight = profile.edgeWeight(fwdCtx);
      if (Number.isFinite(weight) && weight >= 0) {
        adj.get(edge.from)!.push({ next: edge.to, edge, weight });
        if (fromNode.floor === toNode.floor) {
          const euclid = Math.hypot(toNode.x - fromNode.x, toNode.y - fromNode.y);
          if (euclid > 1e-6) {
            minScale = Math.min(minScale, weight / euclid);
            hasSameFloorMetricEdge = true;
          }
        }
      }
    }

    if (!edge.oneWay) {
      const revCtx = { edge, from: toNode, to: fromNode, closedEdgeIds, hasClearanceGrids, bp344Config: config };
      if (profile.allowEdge(revCtx)) {
        const weight = profile.edgeWeight(revCtx);
        if (Number.isFinite(weight) && weight >= 0) {
          adj.get(edge.to)!.push({ next: edge.from, edge, weight });
        }
      }
    }
  }

  const endNode = nodeById.get(end)!;
  const heuristicScale = algorithm === 'astar' && hasSameFloorMetricEdge && Number.isFinite(minScale) ? minScale : 0;
  const heuristic = (nodeId: string): number => {
    if (heuristicScale <= 0) return 0;
    const n = nodeById.get(nodeId)!;
    if (n.floor !== endNode.floor) return 0;
    return Math.hypot(endNode.x - n.x, endNode.y - n.y) * heuristicScale;
  };

  // Use (node, incomingEdge) state space only when turnPenalty is active; plain nodeId otherwise.
  const useTurnState = typeof profile.turnPenalty === 'function';
  const makeKey = (nodeId: string, prevEdgeId: string | null) =>
    useTurnState ? `${nodeId}|${prevEdgeId ?? ''}` : nodeId;

  const gScore = new Map<string, number>();
  const previous = new Map<string, { prevStateKey: string; nodeId: string; edgeId: string }>();
  const settled = new Set<string>();
  const settledNodes = new Set<string>();
  const heap = new MinHeap();

  const startKey = makeKey(start, null);
  gScore.set(startKey, 0);
  heap.push({
    stateKey: startKey,
    nodeId: start,
    prevEdgeId: null,
    prevNodeId: null,
    g: 0,
    f: heuristic(start),
  });

  let goalStateKey: string | null = null;

  while (true) {
    const cur = heap.pop();
    if (!cur) break;
    if (settled.has(cur.stateKey) || cur.g !== gScore.get(cur.stateKey)) continue;

    settled.add(cur.stateKey);
    settledNodes.add(cur.nodeId);

    const step: RouteTraceStep | undefined = trace ? { node: cur.nodeId, distance: cur.g, relaxed: [] } : undefined;
    if (step) trace!.push(step);

    if (cur.nodeId === end) {
      goalStateKey = cur.stateKey;
      break;
    }

    // Rooms are terminal destinations, never intermediate corridor shortcuts.
    if (cur.nodeId !== start && nodeById.get(cur.nodeId)?.type === 'room') continue;

    const curNode = nodeById.get(cur.nodeId)!;
    const prevEdge = cur.prevEdgeId ? edgeById.get(cur.prevEdgeId) : undefined;
    const prevNode = cur.prevNodeId ? nodeById.get(cur.prevNodeId) : undefined;

    for (const out of adj.get(cur.nodeId)!) {
      const nextKey = makeKey(out.next, out.edge.id);
      if (settled.has(nextKey)) continue;

      let penalty = 0;
      if (useTurnState && prevEdge && prevNode) {
        const nextNode = nodeById.get(out.next)!;
        const turn = computeTurn(prevEdge, out.edge, prevNode, curNode, nextNode);
        penalty = Math.max(0, profile.turnPenalty!(turn.angleDeg, prevNode, curNode, nextNode));
      }

      const candidateG = cur.g + out.weight + penalty;
      const bestG = gScore.get(nextKey) ?? Infinity;
      if (candidateG < bestG - EPS) {
        gScore.set(nextKey, candidateG);
        previous.set(nextKey, { prevStateKey: cur.stateKey, nodeId: cur.nodeId, edgeId: out.edge.id });
        heap.push({
          stateKey: nextKey,
          nodeId: out.next,
          prevEdgeId: out.edge.id,
          prevNodeId: cur.nodeId,
          g: candidateG,
          f: candidateG + heuristic(out.next),
        });
        step?.relaxed.push({ node: out.next, edgeId: out.edge.id, distance: candidateG });
      }
    }
  }

  if (!goalStateKey) {
    return { found: false, nodeIds: [], edgeIds: [], distance: null, visitedNodes: settledNodes.size };
  }

  const nodeIds = [end];
  const edgeIds: string[] = [];
  let cursor = goalStateKey;
  while (cursor !== startKey) {
    const p = previous.get(cursor)!;
    nodeIds.push(p.nodeId);
    edgeIds.push(p.edgeId);
    cursor = p.prevStateKey;
  }
  nodeIds.reverse();
  edgeIds.reverse();

  // Report true physical distance (excluding synthetic turn penalties) rounded to cm precision.
  const physicalDistance = Math.round(edgeIds.reduce((sum, id) => sum + edgeById.get(id)!.distance, 0) * 100) / 100;

  return {
    found: true,
    nodeIds,
    edgeIds,
    distance: physicalDistance,
    visitedNodes: settledNodes.size,
  };
}

/**
 * Pure indoor route finder supporting Dijkstra (default) and optional A*.
 * Never throws on invalid or unreachable inputs; always returns a structured status + reason.
 */
export function routeFinder(
  graph: FacilityGraph | null | undefined,
  from: string,
  to: string,
  profileInput: BuiltInProfileId | RoutingProfile = 'step-free',
  options?: RouteFinderOptions,
): RouteFinderResult {
  const started = performance.now();
  const algorithm: RoutingAlgorithm = options?.algorithm ?? 'dijkstra';
  const config = options?.bp344Config ?? BP344_CONFIG;
  const profile = resolveProfile(profileInput, config);

  const makeResult = (patch: Partial<RouteFinderResult>): RouteFinderResult => ({
    status: 'invalid',
    profile: profile?.id ?? String(profileInput),
    algorithm,
    path: [],
    edgeIds: [],
    distance: null,
    estimatedTime: null,
    steps: [],
    avoidedFeatures: [],
    advisories: [],
    reason: null,
    metrics: {
      computationMs: performance.now() - started,
      visitedNodes: 0,
      turnCount: 0,
    },
    ...patch,
  });

  if (!profile) {
    return makeResult({ reason: `Unknown routing profile: "${String(profileInput)}".` });
  }
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return makeResult({ reason: 'Invalid facility graph supplied.' });
  }
  if (!from || !to) {
    return makeResult({ reason: 'Choose both a starting point and a destination.' });
  }

  const nodeById = new Map<string, Node>(graph.nodes.map(n => [n.id, n]));
  const startNode = nodeById.get(from);
  const endNode = nodeById.get(to);
  if (!startNode) {
    return makeResult({ reason: `Unknown starting point: "${from}".` });
  }
  if (!endNode) {
    return makeResult({ reason: `Unknown destination: "${to}".` });
  }

  if (graph.clearanceGrids && (!nodeIsMapped(graph, startNode) || !nodeIsMapped(graph, endNode))) {
    return makeResult({
      reason: 'A selected location sits on an obstacle or outside the verified floor map.',
    });
  }

  const validation = validateFacilityGraph(graph, config);
  if (!validation.valid) {
    return makeResult({
      reason: `Graph validation failed: ${validation.errors[0].message}`,
    });
  }

  const edgeById = new Map<string, Edge>(graph.edges.map(e => [e.id, e]));
  const floors = options?.floors ?? graph.floors;

  const outcome = runCoreSearch(
    graph,
    nodeById,
    edgeById,
    from,
    to,
    profile,
    algorithm,
    options?.closedEdgeIds,
    config,
    options?.trace,
  );

  // Compare against unconstrained shortest path to explain avoided barriers (even when unreachable).
  let avoidedFeatures: string[] = [];
  if (profile.requiresAccessible) {
    const baseline = runCoreSearch(
      graph,
      nodeById,
      edgeById,
      from,
      to,
      SHORTEST_PROFILE,
      'dijkstra',
      options?.closedEdgeIds,
      config,
    );
    if (baseline.found) {
      const samePath =
        outcome.found &&
        baseline.edgeIds.length === outcome.edgeIds.length &&
        baseline.edgeIds.every((id, idx) => id === outcome.edgeIds[idx]);
      if (!samePath) {
        avoidedFeatures = describeAvoidedFeatures(baseline.edgeIds, edgeById, profile, config);
      }
    }
  }

  if (!outcome.found || outcome.distance === null) {
    const barrierSuffix =
      avoidedFeatures.length > 0 ? ` (shortest traversable path requires ${avoidedFeatures.join(', ')})` : '';
    const reason = profile.requiresAccessible
      ? `No BP 344 step-free route connects ${startNode.label} to ${endNode.label}${barrierSuffix}.`
      : `No traversable route connects ${startNode.label} to ${endNode.label}.`;
    return makeResult({
      status: 'unreachable',
      avoidedFeatures,
      reason,
      metrics: {
        computationMs: performance.now() - started,
        visitedNodes: outcome.visitedNodes,
        turnCount: 0,
      },
    });
  }

  const steps = generateSteps(outcome.nodeIds, outcome.edgeIds, nodeById, edgeById, floors);
  const turnCount = countTurns(outcome.nodeIds, outcome.edgeIds, nodeById, edgeById);
  const estimatedTime = estimateTravelTimeSec(outcome.distance, outcome.edgeIds, edgeById, profile);

  const advisorySet = new Set<string>();
  for (const edgeId of outcome.edgeIds) {
    const compliance = evaluateEdgeCompliance(edgeById.get(edgeId)!, config);
    for (const adv of compliance.advisories) advisorySet.add(adv.message);
  }

  return makeResult({
    status: 'found',
    path: outcome.nodeIds,
    edgeIds: outcome.edgeIds,
    distance: outcome.distance,
    estimatedTime,
    steps,
    avoidedFeatures,
    advisories: [...advisorySet],
    reason: from === to ? 'Already at destination.' : null,
    metrics: {
      computationMs: performance.now() - started,
      visitedNodes: outcome.visitedNodes,
      turnCount,
    },
  });
}
