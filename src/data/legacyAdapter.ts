import type { Edge as LegacyEdge, HotelGraph, MapNode } from '../types';
import { BP344_CONFIG, type Bp344Config } from './bp344Config';
import {
  createGraph,
  type DoorType,
  type EdgeInput,
  type FacilityGraph,
  type FloorMeta,
  type Node,
  type NodeType,
} from './types';

export interface LegacyFloorLike {
  id: number;
  name: string;
  short: string;
  metersPerPixel?: number;
}

export interface LegacyBuildingLike {
  id: string;
  name: string;
  floors: readonly LegacyFloorLike[];
  graph: HotelGraph;
  sample?: boolean;
}

function inferBuildingName(node: MapNode, facilityId: string, facilityName: string): string {
  if (facilityId === 'multi-building-campus-bp344') {
    if (node.id.startsWith('b1-')) return 'Building 1';
    if (node.id.startsWith('b2-')) return 'Building 2';
    return 'Campus Grounds';
  }
  return facilityName;
}

function mapNodeType(node: MapNode): NodeType {
  return node.category ?? 'junction';
}

function adaptLegacyEdge(
  edge: LegacyEdge,
  nodeById: ReadonlyMap<string, MapNode>,
  isSample: boolean,
): EdgeInput {
  const from = nodeById.get(edge.from);
  const to = nodeById.get(edge.to);
  const isStairs = edge.kind === 'stairs';
  const isElevator = edge.kind === 'elevator';
  const isRamp = edge.kind === 'ramp';

  // Built-in BP 344 sample establishments encode exact architectural dimensions in their floor plans.
  if (isSample) {
    const entersRestroom = from?.category === 'restroom' || to?.category === 'restroom';
    const entersEntrance = from?.category === 'entrance' || to?.category === 'entrance';
    const entersRoom =
      !isElevator &&
      !isStairs &&
      !isRamp &&
      ((from?.facility && from.category !== 'parking' && from.category !== 'stairs' && from.category !== 'elevator') ||
        (to?.facility && to.category !== 'parking' && to.category !== 'stairs' && to.category !== 'elevator'));

    let doorType: DoorType = 'none';
    let doorWidthM: number | null = null;
    if (isElevator) {
      doorType = 'automatic';
      doorWidthM = 0.9;
    } else if (entersEntrance) {
      doorType = 'automatic';
      doorWidthM = 2.0;
    } else if (entersRestroom) {
      doorType = 'lever';
      doorWidthM = 0.9;
    } else if (entersRoom) {
      doorType = 'lever';
      doorWidthM = 1.2;
    }

    return {
      id: edge.id,
      from: edge.from,
      to: edge.to,
      distance: edge.distance,
      hasStairs: isStairs,
      slope: isStairs ? null : isRamp ? 1 / 12 : 0,
      clearWidth: isElevator ? 0.9 : isRamp ? 1.2 : 3.0,
      doorType,
      doorWidthM,
      elevator: isElevator,
      elevatorCarWidthM: isElevator ? 1.5 : null,
      elevatorCarDepthM: isElevator ? 1.4 : null,
      surface: isElevator ? 'smooth' : 'non-slip',
      thresholdMm: isStairs ? null : 0,
      traversable: edge.traversable,
      reviewed: edge.reviewed,
      via: edge.via,
      // Preserve explicit non-accessible marks on sample edges that are not stairs.
      manualAccessible: !isStairs && !edge.accessible ? false : undefined,
    };
  }

  // Custom / AI-scanned plans have no measured slope or width yet: preserve manual staff flag per Decision A2.
  return {
    id: edge.id,
    from: edge.from,
    to: edge.to,
    distance: edge.distance,
    hasStairs: isStairs,
    slope: null,
    clearWidth: null,
    doorType: isElevator ? 'automatic' : 'none',
    elevator: isElevator,
    surface: 'smooth',
    traversable: edge.traversable,
    reviewed: edge.reviewed,
    via: edge.via,
    manualAccessible: edge.accessible,
  };
}

/** Converts a legacy `HotelGraph` (and metadata) into a Phase 2 `FacilityGraph` with BP 344-derived edges. */
export function adaptLegacyGraph(
  graph: HotelGraph,
  meta: {
    id: string;
    name: string;
    floors?: readonly LegacyFloorLike[];
    sample?: boolean;
  },
  config: Bp344Config = BP344_CONFIG,
): FacilityGraph {
  const nodeById = new Map<string, MapNode>(graph.nodes.map(n => [n.id, n]));
  const nodes: Node[] = graph.nodes.map(n => ({
    id: n.id,
    label: n.name,
    type: mapNodeType(n),
    floor: n.floor,
    building: inferBuildingName(n, meta.id, meta.name),
    x: n.x,
    y: n.y,
    ...(n.labelX !== undefined ? { labelX: n.labelX } : {}),
    ...(n.labelY !== undefined ? { labelY: n.labelY } : {}),
    ...(n.facility !== undefined ? { facility: n.facility } : {}),
  }));

  const edges = graph.edges.map(edge => adaptLegacyEdge(edge, nodeById, meta.sample === true));
  const floors: FloorMeta[] | undefined = meta.floors?.map(f => ({
    id: f.id,
    name: f.name,
    short: f.short,
    metersPerPixel: f.metersPerPixel,
  }));
  const metersPerPixel = meta.floors?.find(f => typeof f.metersPerPixel === 'number')?.metersPerPixel;

  return createGraph(
    {
      id: meta.id,
      name: meta.name,
      nodes,
      edges,
      floors,
      metersPerPixel,
      walkableAreas: graph.walkableAreas,
      clearanceGrids: graph.clearanceGrids,
    },
    config,
  );
}

/** Convenience wrapper adapting a legacy `Building` object directly into a `FacilityGraph`. */
export function adaptLegacyBuilding(
  building: LegacyBuildingLike,
  config: Bp344Config = BP344_CONFIG,
): FacilityGraph {
  return adaptLegacyGraph(
    building.graph,
    {
      id: building.id,
      name: building.name,
      floors: building.floors,
      sample: building.sample,
    },
    config,
  );
}
