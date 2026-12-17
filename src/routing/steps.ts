import { BP344_CONFIG, evaluateEdgeCompliance, type Bp344Config } from '../data/bp344Config';
import type { Edge, FloorMeta, Node } from '../data/types';
import type { RoutingProfile } from './profiles';

export type StepAction =
  | 'start'
  | 'straight'
  | 'slight-left'
  | 'left'
  | 'slight-right'
  | 'right'
  | 'u-turn'
  | 'ramp'
  | 'stairs'
  | 'elevator'
  | 'arrive';

export interface RouteStep {
  action: StepAction;
  instruction: string;
  floor: number;
  toFloor?: number;
  building: string;
  distance: number;
  landmark?: string;
  edgeIds: string[];
  nodeIds: string[];
}

export interface TurnInfo {
  angleDeg: number;
  direction: 'straight' | 'slight-left' | 'left' | 'slight-right' | 'right' | 'u-turn';
}

function orientedPoints(edge: Edge, from: Node, to: Node): [number, number][] {
  const forward = edge.from === from.id && edge.to === to.id;
  const via = edge.via ? (forward ? edge.via : [...edge.via].reverse()) : [];
  return [[from.x, from.y], ...via, [to.x, to.y]];
}

function incomingVector(edge: Edge, from: Node, to: Node): [number, number] {
  const pts = orientedPoints(edge, from, to);
  const end = pts[pts.length - 1];
  for (let i = pts.length - 2; i >= 0; i--) {
    const dx = end[0] - pts[i][0];
    const dy = end[1] - pts[i][1];
    if (Math.hypot(dx, dy) > 1e-6) return [dx, dy];
  }
  return [0, 0];
}

function outgoingVector(edge: Edge, from: Node, to: Node): [number, number] {
  const pts = orientedPoints(edge, from, to);
  const start = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - start[0];
    const dy = pts[i][1] - start[1];
    if (Math.hypot(dx, dy) > 1e-6) return [dx, dy];
  }
  return [0, 0];
}

/**
 * Computes turn angle and left/right direction in blueprint coordinates (+x East, +y South).
 * Cross product < 0 is a left turn; > 0 is a right turn.
 */
export function computeTurn(
  edgeIn: Edge,
  edgeOut: Edge,
  prev: Node,
  via: Node,
  next: Node,
): TurnInfo {
  if (prev.floor !== via.floor || via.floor !== next.floor) {
    return { angleDeg: 0, direction: 'straight' };
  }
  const [vx1, vy1] = incomingVector(edgeIn, prev, via);
  const [vx2, vy2] = outgoingVector(edgeOut, via, next);
  if (Math.hypot(vx1, vy1) < 1e-6 || Math.hypot(vx2, vy2) < 1e-6) {
    return { angleDeg: 0, direction: 'straight' };
  }

  const cross = vx1 * vy2 - vy1 * vx2;
  const dot = vx1 * vx2 + vy1 * vy2;
  const angleDeg = (Math.atan2(Math.abs(cross), dot) * 180) / Math.PI;

  if (angleDeg < 25) return { angleDeg, direction: 'straight' };
  if (angleDeg > 135) return { angleDeg, direction: 'u-turn' };
  if (angleDeg < 60) return { angleDeg, direction: cross < 0 ? 'slight-left' : 'slight-right' };
  return { angleDeg, direction: cross < 0 ? 'left' : 'right' };
}

function fmtMeters(m: number): string {
  const rounded = Math.round(m * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} m` : `${rounded.toFixed(1)} m`;
}

function floorLabel(floor: number, floors?: readonly FloorMeta[]): string {
  const match = floors?.find(f => f.id === floor);
  if (match) return match.name;
  const n = floor + 1;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `Floor ${n}`;
  if (n % 10 === 1) return `${n}st floor`;
  if (n % 10 === 2) return `${n}nd floor`;
  if (n % 10 === 3) return `${n}rd floor`;
  return `Floor ${n}`;
}

function edgeMotionKind(edge: Edge): 'elevator' | 'stairs' | 'ramp' | 'corridor' {
  if (edge.elevator) return 'elevator';
  if (edge.hasStairs) return 'stairs';
  if (edge.slope !== null && edge.slope > 1e-6) return 'ramp';
  return 'corridor';
}

function turnPhrase(direction: TurnInfo['direction'], landmark?: string): string {
  const at = landmark ? ` at ${landmark}` : '';
  switch (direction) {
    case 'left':
      return `Turn left${at}`;
    case 'right':
      return `Turn right${at}`;
    case 'slight-left':
      return `Bear left${at}`;
    case 'slight-right':
      return `Bear right${at}`;
    case 'u-turn':
      return `Turn around${at}`;
    case 'straight':
    default:
      return 'Continue straight';
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Generates human-readable turn-by-turn steps from a settled route.
 * Collapses collinear corridor runs and multi-floor vertical rides, while
 * calling out real turns with nearby landmarks and floor/building transitions.
 */
export function generateSteps(
  nodeIds: readonly string[],
  edgeIds: readonly string[],
  nodeById: ReadonlyMap<string, Node>,
  edgeById: ReadonlyMap<string, Edge>,
  floors?: readonly FloorMeta[],
): RouteStep[] {
  if (nodeIds.length === 0) return [];
  const start = nodeById.get(nodeIds[0]);
  const end = nodeById.get(nodeIds[nodeIds.length - 1]);
  if (!start || !end) return [];

  if (edgeIds.length === 0) {
    return [
      {
        action: 'arrive',
        instruction: `You are already at ${end.label} (${floorLabel(end.floor, floors)}).`,
        floor: end.floor,
        building: end.building,
        distance: 0,
        landmark: end.label,
        edgeIds: [],
        nodeIds: [end.id],
      },
    ];
  }

  const steps: RouteStep[] = [
    {
      action: 'start',
      instruction: `Start at ${start.label} (${floorLabel(start.floor, floors)}).`,
      floor: start.floor,
      building: start.building,
      distance: 0,
      landmark: start.label,
      edgeIds: [],
      nodeIds: [start.id],
    },
  ];

  // Track an active straight/corridor run so collinear segments merge cleanly.
  let run: {
    action: Exclude<StepAction, 'start' | 'arrive' | 'elevator' | 'stairs' | 'ramp'>;
    landmark?: string;
    floor: number;
    building: string;
    distance: number;
    edgeIds: string[];
    nodeIds: string[];
  } | null = null;

  const flushRun = () => {
    if (!run) return;
    const dest = nodeById.get(run.nodeIds[run.nodeIds.length - 1])!;
    const lead = turnPhrase(run.action, run.landmark);
    const dist = fmtMeters(run.distance);
    const instruction =
      run.action === 'straight'
        ? `Continue straight ${dist} to ${dest.label}.`
        : `${lead} and continue ${dist} to ${dest.label}.`;
    steps.push({
      action: run.action,
      instruction,
      floor: run.floor,
      building: run.building,
      distance: round2(run.distance),
      landmark: run.landmark ?? dest.label,
      edgeIds: run.edgeIds,
      nodeIds: run.nodeIds,
    });
    run = null;
  };

  // Track consecutive vertical rides (e.g. Elevator 1F -> 2F -> 3F) to collapse into one step.
  let vertical: {
    kind: 'elevator' | 'stairs';
    startNode: Node;
    endNode: Node;
    distance: number;
    edgeIds: string[];
    nodeIds: string[];
  } | null = null;

  const flushVertical = () => {
    if (!vertical) return;
    const { kind, startNode, endNode, distance, edgeIds: vEdges, nodeIds: vNodes } = vertical;
    const name = startNode.label || (kind === 'elevator' ? 'the elevator' : 'the stairs');
    const fromF = floorLabel(startNode.floor, floors);
    const toF = floorLabel(endNode.floor, floors);
    const instruction =
      startNode.floor !== endNode.floor
        ? `Take ${name} from ${fromF} to ${toF} (${fmtMeters(distance)}).`
        : kind === 'stairs'
          ? `Use the steps at ${name} (${fmtMeters(distance)}).`
          : `Take ${name} (${fmtMeters(distance)}).`;
    steps.push({
      action: kind,
      instruction,
      floor: startNode.floor,
      toFloor: endNode.floor,
      building: endNode.building,
      distance: round2(distance),
      landmark: name,
      edgeIds: vEdges,
      nodeIds: vNodes,
    });
    vertical = null;
  };

  for (let i = 0; i < edgeIds.length; i++) {
    const edge = edgeById.get(edgeIds[i])!;
    const from = nodeById.get(nodeIds[i])!;
    const to = nodeById.get(nodeIds[i + 1])!;
    const kind = edgeMotionKind(edge);

    const turn: TurnInfo =
      i > 0
        ? computeTurn(edgeById.get(edgeIds[i - 1])!, edge, nodeById.get(nodeIds[i - 1])!, from, to)
        : { angleDeg: 0, direction: 'straight' };

    if (kind === 'elevator' || kind === 'stairs') {
      flushRun();
      const crossFloor = from.floor !== to.floor;
      if (crossFloor && vertical && vertical.kind === kind && vertical.endNode.id === from.id) {
        vertical.endNode = to;
        vertical.distance += edge.distance;
        vertical.edgeIds.push(edge.id);
        vertical.nodeIds.push(to.id);
        continue;
      }
      flushVertical();
      if (crossFloor) {
        vertical = {
          kind,
          startNode: from,
          endNode: to,
          distance: edge.distance,
          edgeIds: [edge.id],
          nodeIds: [from.id, to.id],
        };
      } else {
        const turnPrefix = turn.direction !== 'straight' ? `${turnPhrase(turn.direction, from.label)}, then ` : '';
        const actionText =
          kind === 'stairs'
            ? `use the steps to ${to.label} (${fmtMeters(edge.distance)})`
            : `take ${from.label} to ${to.label} (${fmtMeters(edge.distance)})`;
        const sentence = turnPrefix ? `${turnPrefix}${actionText}.` : `${actionText[0].toUpperCase()}${actionText.slice(1)}.`;
        steps.push({
          action: kind,
          instruction: sentence,
          floor: from.floor,
          building: to.building,
          distance: round2(edge.distance),
          landmark: from.label,
          edgeIds: [edge.id],
          nodeIds: [from.id, to.id],
        });
      }
      continue;
    }

    flushVertical();

    if (kind === 'ramp') {
      flushRun();
      const turnPrefix = turn.direction !== 'straight' ? `${turnPhrase(turn.direction, from.label)}, then ` : '';
      const slopeTag = edge.slope ? ` (${Math.round(edge.slope * 1000) / 10}% slope)` : '';
      const rampText = `take the ramp${slopeTag} ${fmtMeters(edge.distance)} to ${to.label}`;
      const instruction = turnPrefix ? `${turnPrefix}${rampText}.` : `${rampText[0].toUpperCase()}${rampText.slice(1)}.`;
      steps.push({
        action: 'ramp',
        instruction,
        floor: from.floor,
        building: to.building,
        distance: round2(edge.distance),
        landmark: from.label,
        edgeIds: [edge.id],
        nodeIds: [from.id, to.id],
      });
      continue;
    }

    // Corridor segment: merge with active run if straight and same floor/building.
    const sameBuilding = from.building === to.building;
    if (run && turn.direction === 'straight' && run.floor === from.floor && sameBuilding) {
      run.distance += edge.distance;
      run.edgeIds.push(edge.id);
      run.nodeIds.push(to.id);
    } else {
      flushRun();
      run = {
        action: turn.direction,
        landmark: turn.direction !== 'straight' ? from.label : undefined,
        floor: from.floor,
        building: to.building,
        distance: edge.distance,
        edgeIds: [edge.id],
        nodeIds: [from.id, to.id],
      };
    }
  }

  flushRun();
  flushVertical();

  steps.push({
    action: 'arrive',
    instruction: `Arrive at ${end.label} (${floorLabel(end.floor, floors)}).`,
    floor: end.floor,
    building: end.building,
    distance: 0,
    landmark: end.label,
    edgeIds: [],
    nodeIds: [end.id],
  });

  return steps;
}

/** Counts significant turns (>= 35 deg) along a route for comparison metrics. */
export function countTurns(
  nodeIds: readonly string[],
  edgeIds: readonly string[],
  nodeById: ReadonlyMap<string, Node>,
  edgeById: ReadonlyMap<string, Edge>,
  thresholdDeg = 35,
): number {
  let turns = 0;
  for (let i = 1; i < edgeIds.length; i++) {
    const info = computeTurn(
      edgeById.get(edgeIds[i - 1])!,
      edgeById.get(edgeIds[i])!,
      nodeById.get(nodeIds[i - 1])!,
      nodeById.get(nodeIds[i])!,
      nodeById.get(nodeIds[i + 1])!,
    );
    if (info.angleDeg >= thresholdDeg) turns++;
  }
  return turns;
}

/** Summarizes barriers present on the shortest path that the active profile avoided. */
export function describeAvoidedFeatures(
  shortestEdgeIds: readonly string[],
  edgeById: ReadonlyMap<string, Edge>,
  profile: RoutingProfile,
  config: Bp344Config = BP344_CONFIG,
): string[] {
  if (!profile.requiresAccessible) return [];

  let stairRuns = 0;
  let inStairs = false;
  const other = new Set<string>();

  for (const id of shortestEdgeIds) {
    const edge = edgeById.get(id);
    if (!edge) continue;
    const compliance = evaluateEdgeCompliance(edge, config);
    if (compliance.accessible) {
      inStairs = false;
      continue;
    }

    let hasStairsViolation = false;
    for (const v of compliance.violations) {
      switch (v.code) {
        case 'STAIRS':
          hasStairsViolation = true;
          break;
        case 'SLOPE_EXCEEDS_BP344':
          other.add('steep ramp (> 1:12)');
          break;
        case 'RAMP_RUN_EXCEEDS_BP344':
          other.add('long ramp run without landing');
          break;
        case 'DOOR_NARROW':
          other.add('narrow doorway (< 0.80 m)');
          break;
        case 'CORRIDOR_NARROW':
          other.add('narrow corridor (< 1.20 m)');
          break;
        case 'DOOR_TYPE_BARRIER':
          other.add(`inaccessible door (${edge.doorType})`);
          break;
        case 'ELEVATOR_DOOR_NARROW':
        case 'ELEVATOR_CAR_SMALL':
          other.add('non-compliant elevator');
          break;
        case 'SURFACE_BARRIER':
          other.add(`inaccessible surface (${edge.surface})`);
          break;
        case 'THRESHOLD_HIGH':
          other.add('high threshold (> 25 mm)');
          break;
        case 'MANUAL_INACCESSIBLE':
          other.add('non-accessible passage');
          break;
      }
    }

    if (hasStairsViolation) {
      if (!inStairs) stairRuns++;
      inStairs = true;
    } else {
      inStairs = false;
    }
  }

  const features: string[] = [];
  if (stairRuns > 0) {
    features.push(stairRuns === 1 ? '1 staircase' : `${stairRuns} staircases`);
  }
  features.push(...other);
  return features;
}

/** Estimates travel duration in seconds based on profile speed + elevator transfer time. */
export function estimateTravelTimeSec(
  distance: number,
  edgeIds: readonly string[],
  edgeById: ReadonlyMap<string, Edge>,
  profile: RoutingProfile,
): number {
  if (distance <= 0) return 0;
  let elevatorTransfers = 0;
  let inElevator = false;
  for (const id of edgeIds) {
    const isLift = edgeById.get(id)?.elevator === true;
    if (isLift && !inElevator) elevatorTransfers++;
    inElevator = isLift;
  }
  const speed = profile.walkingSpeedMps > 0 ? profile.walkingSpeedMps : 1.0;
  return Math.round(distance / speed + elevatorTransfers * 15);
}
