/**
 * ============================================================================
 * GRAPH DATA MODEL: G = (V, E, w, a)
 * - Nodes V (`MapNode`): rooms, entrances, junctions, stairs, and elevators.
 * - Edges E (`Edge`): walkable segments carrying metric weights w (`distance`
 *   in meters) and accessibility/status attributes a (`kind`, `accessible`,
 *   `traversable`, `reviewed`).
 * ============================================================================
 */

export type FloorId = number;
export type PathKind = 'corridor' | 'stairs' | 'ramp' | 'elevator';
export type RouteMode = 'shortest' | 'accessible';

export const NODE_CATEGORIES = [
  'facility',
  'reception',
  'dining',
  'restroom',
  'stairs',
  'elevator',
  'lounge',
  'conference',
  'room',
  'fitness',
  'entrance',
  'library',
  'office',
  'shop',
  'parking',
] as const;

export type NodeCategory = (typeof NODE_CATEGORIES)[number];

export interface MapNode {
  id: string;
  name: string;
  floor: FloorId;
  x: number;
  y: number;
  labelX?: number;
  labelY?: number;
  facility?: boolean;
  category?: NodeCategory;
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  /** Metric weight (meters) minimized by Dijkstra's algorithm. */
  distance: number;
  kind: PathKind;
  /** True only for BP 344 step-free paths (level corridors, 1:12 ramps, elevators). */
  accessible: boolean;
  /** False when blocked or temporarily closed by staff service closures. */
  traversable: boolean;
  /** Custom uploaded plans require explicit staff review before routing uses an edge. */
  reviewed?: boolean;
  /** Intermediate polyline vertices (pixels) keeping paths inside corridors and doorways. */
  via?: [number, number][];
}

export interface ClearanceGrid {
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  cells: number[];
}

export interface WalkableArea {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

// Internal name `HotelGraph` is retained from the initial prototype for compatibility across Civic Center, Mall, Campus, and custom maps.
export interface HotelGraph {
  nodes: MapNode[];
  edges: Edge[];
  walkableAreas?: Record<FloorId, WalkableArea[]>;
  clearanceGrids?: Record<FloorId, ClearanceGrid>;
}

export interface RouteResult {
  mode: RouteMode;
  status: 'found' | 'unreachable' | 'invalid';
  nodeIds: string[];
  edgeIds: string[];
  distance: number | null;
  computationMs: number;
  visitedNodes: number;
  message?: string;
}
