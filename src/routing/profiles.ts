import { BP344_CONFIG, evaluateEdgeCompliance, type Bp344Config } from '../data/bp344Config';
import type { Edge, Node } from '../data/types';

export interface EdgeEvalContext {
  edge: Edge;
  from: Node;
  to: Node;
  closedEdgeIds?: ReadonlySet<string>;
  hasClearanceGrids?: boolean;
  bp344Config: Bp344Config;
}

export interface RoutingProfile {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  /** True when this profile enforces BP 344 step-free accessibility. */
  readonly requiresAccessible: boolean;
  /** Nominal indoor travel speed in m/s used for ETA estimation. */
  readonly walkingSpeedMps: number;
  allowEdge(ctx: EdgeEvalContext): boolean;
  edgeWeight(ctx: EdgeEvalContext): number;
  /** Optional extra cost (meters-equivalent) per same-floor turn at angleDeg (0..180). */
  turnPenalty?(angleDeg: number, prev: Node, via: Node, next: Node): number;
}

export type BuiltInProfileId = 'shortest' | 'step-free' | 'least-turns' | 'step-free-least-turns';

/** Shared base traversability & staff-review safety gate across all profiles. */
export function isBaseTraversable(ctx: EdgeEvalContext): boolean {
  const { edge, closedEdgeIds, hasClearanceGrids } = ctx;
  if (edge.traversable === false) return false;
  if (closedEdgeIds?.has(edge.id)) return false;
  if (edge.reviewed === false) return false;
  if (hasClearanceGrids && edge.reviewed !== true) return false;
  return true;
}

/** Always derives BP 344 compliance from `bp344Config` rather than trusting hand-typed booleans. */
export function isBp344Accessible(ctx: EdgeEvalContext): boolean {
  return evaluateEdgeCompliance(ctx.edge, ctx.bp344Config).accessible;
}

export const SHORTEST_PROFILE: RoutingProfile = {
  id: 'shortest',
  label: 'Shortest route',
  description: 'Minimum traversable distance in meters (may include stairs or non-compliant features).',
  requiresAccessible: false,
  walkingSpeedMps: 1.25,
  allowEdge: isBaseTraversable,
  edgeWeight: ctx => ctx.edge.distance,
};

export const STEP_FREE_PROFILE: RoutingProfile = {
  id: 'step-free',
  label: 'Step-free (BP 344)',
  description: 'Minimum distance restricted to BP 344 compliant step-free corridors, ramps, and elevators.',
  requiresAccessible: true,
  walkingSpeedMps: 0.95,
  allowEdge: ctx => isBaseTraversable(ctx) && isBp344Accessible(ctx),
  edgeWeight: ctx => ctx.edge.distance,
};

/** Creates a turn-minimizing profile, optionally combined with BP 344 step-free filtering. */
export function createLeastTurnsProfile(options?: {
  stepFree?: boolean;
  turnPenaltyMeters?: number;
  turnThresholdDeg?: number;
}): RoutingProfile {
  const stepFree = options?.stepFree ?? false;
  const penalty = options?.turnPenaltyMeters ?? 4.0;
  const threshold = options?.turnThresholdDeg ?? 35;

  return {
    id: stepFree ? 'step-free-least-turns' : 'least-turns',
    label: stepFree ? 'Step-free · Least turns' : 'Least turns',
    description: stepFree
      ? 'BP 344 step-free route penalized for turns to reduce complex maneuvers.'
      : 'Traversable route penalized for turns to favor straight corridors.',
    requiresAccessible: stepFree,
    walkingSpeedMps: stepFree ? 0.95 : 1.25,
    allowEdge: ctx => isBaseTraversable(ctx) && (!stepFree || isBp344Accessible(ctx)),
    edgeWeight: ctx => ctx.edge.distance,
    turnPenalty: angleDeg => (angleDeg >= threshold ? penalty : 0),
  };
}

export const LEAST_TURNS_PROFILE: RoutingProfile = createLeastTurnsProfile({ stepFree: false });
export const STEP_FREE_LEAST_TURNS_PROFILE: RoutingProfile = createLeastTurnsProfile({ stepFree: true });

export const BUILT_IN_PROFILES: Readonly<Record<BuiltInProfileId, RoutingProfile>> = {
  shortest: SHORTEST_PROFILE,
  'step-free': STEP_FREE_PROFILE,
  'least-turns': LEAST_TURNS_PROFILE,
  'step-free-least-turns': STEP_FREE_LEAST_TURNS_PROFILE,
};

export function resolveProfile(
  profile: BuiltInProfileId | RoutingProfile,
  _config: Bp344Config = BP344_CONFIG,
): RoutingProfile | null {
  if (typeof profile === 'string') {
    return BUILT_IN_PROFILES[profile as BuiltInProfileId] ?? null;
  }
  if (
    profile &&
    typeof profile === 'object' &&
    typeof profile.id === 'string' &&
    typeof profile.allowEdge === 'function' &&
    typeof profile.edgeWeight === 'function'
  ) {
    return profile;
  }
  return null;
}
