import type { ClearanceGrid, WalkableArea } from '../types';
import { BP344_CONFIG, evaluateEdgeCompliance, type Bp344Config, type EdgeCompliance } from './bp344Config';

export const NODE_TYPES = [
  'room',
  'corridor',
  'junction',
  'entrance',
  'exit',
  'stairs',
  'elevator',
  'ramp',
  'restroom',
  'reception',
  'dining',
  'lounge',
  'conference',
  'library',
  'office',
  'shop',
  'parking',
  'fitness',
  'facility',
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

export const DOOR_TYPES = [
  'none',
  'automatic',
  'sliding',
  'lever',
  'push-pull',
  'knob',
  'revolving',
  'turnstile',
] as const;

export type DoorType = (typeof DOOR_TYPES)[number];

export const SURFACE_TYPES = [
  'smooth',
  'non-slip',
  'tactile',
  'carpet-low',
  'carpet-thick',
  'cobblestone',
  'gravel',
  'uneven',
  'wet-slippery',
] as const;

export type SurfaceType = (typeof SURFACE_TYPES)[number];

export interface Node {
  id: string;
  label: string;
  type: NodeType;
  floor: number;
  building: string;
  x: number;
  y: number;
  labelX?: number;
  labelY?: number;
  facility?: boolean;
}

/**
 * Authored edge input. `accessible` is deliberately omitted so accessibility
 * is always derived from `BP344_CONFIG` via `resolveEdge` / `evaluateEdgeCompliance`.
 */
export interface EdgeInput {
  id?: string;
  from: string;
  to: string;
  /** Metric length in meters. */
  distance: number;
  hasStairs: boolean;
  /** Rise/run ratio (e.g., 0 = level, 1/12 ≈ 0.0833 = 1:12 ramp), or null if unmeasured. */
  slope: number | null;
  /** Minimum clear passage width in meters, or null if unmeasured. */
  clearWidth: number | null;
  doorType: DoorType;
  elevator: boolean;
  surface: SurfaceType;
  /** When true, edge is only traversable from `from` -> `to`. Defaults to false (bidirectional). */
  oneWay?: boolean;
  /** False when temporarily closed or blocked. Defaults to true. */
  traversable?: boolean;
  /** Custom uploaded/AI edges require staff review when clearance grids are active. */
  reviewed?: boolean;
  /** Intermediate polyline vertices in floor-plan coordinates. */
  via?: [number, number][];
  /** Optional door opening clear width (m) when distinct from corridor `clearWidth`. */
  doorWidthM?: number | null;
  /** Optional door/curb threshold height in mm. */
  thresholdMm?: number | null;
  /** Optional continuous ramp run length in meters before a level landing. */
  rampRunM?: number | null;
  /** Optional elevator car internal width (m). */
  elevatorCarWidthM?: number | null;
  /** Optional elevator car internal depth (m). */
  elevatorCarDepthM?: number | null;
  /** Fallback staff confirmation for unmeasured custom edges; never overrides measured BP 344 failures. */
  manualAccessible?: boolean;
}

export interface Edge extends EdgeInput {
  id: string;
  /** Derived from `BP344_CONFIG` via `evaluateEdgeCompliance`, never hand-typed. */
  readonly accessible: boolean;
  readonly compliance: EdgeCompliance;
}

export interface FloorMeta {
  id: number;
  name: string;
  short: string;
  building?: string;
  metersPerPixel?: number;
}

export interface FacilityGraphInput {
  id: string;
  name: string;
  nodes: Node[];
  edges: EdgeInput[];
  floors?: FloorMeta[];
  metersPerPixel?: number;
  walkableAreas?: Record<number, WalkableArea[]>;
  clearanceGrids?: Record<number, ClearanceGrid>;
}

export interface FacilityGraph {
  id: string;
  name: string;
  nodes: Node[];
  edges: Edge[];
  floors?: FloorMeta[];
  metersPerPixel?: number;
  walkableAreas?: Record<number, WalkableArea[]>;
  clearanceGrids?: Record<number, ClearanceGrid>;
}

export function resolveEdge(input: EdgeInput, config: Bp344Config = BP344_CONFIG): Edge {
  const compliance = evaluateEdgeCompliance(input, config);
  return {
    ...input,
    id: input.id ?? `${input.from}--${input.to}`,
    traversable: input.traversable ?? true,
    oneWay: input.oneWay ?? false,
    accessible: compliance.accessible,
    compliance,
  };
}

export function createGraph(input: FacilityGraphInput, config: Bp344Config = BP344_CONFIG): FacilityGraph {
  return {
    ...input,
    edges: input.edges.map(edge => resolveEdge(edge, config)),
  };
}
