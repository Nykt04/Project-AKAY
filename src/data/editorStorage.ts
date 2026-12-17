import type { Building, BuildingFloor } from '../buildings';
import type { Edge as LegacyEdge, HotelGraph, MapNode, PathKind } from '../types';
import { BP344_CONFIG, type Bp344Config } from './bp344Config';
import type { LoadedPlan, LoadedPlanFloor } from './samples/registry';
import {
  DOOR_TYPES,
  NODE_TYPES,
  SURFACE_TYPES,
  createGraph,
  type DoorType,
  type EdgeInput,
  type FacilityGraph,
  type Node,
  type NodeType,
  type SurfaceType,
} from './types';

export interface EditablePlan {
  id: string;
  name: string;
  updatedAt: string;
  status: 'draft' | 'ready';
  floors: LoadedPlanFloor[];
  nodes: Node[];
  edges: EdgeInput[];
}

export interface SerializedPlanV2 {
  schemaVersion: 2;
  exportedAt: string;
  id: string;
  name: string;
  status: 'draft' | 'ready';
  floors: LoadedPlanFloor[];
  nodes: Node[];
  edges: EdgeInput[];
}

/** Stored shape in IndexedDB `indoor-wayfinding` (preserves legacy `Building` + v2 metrics). */
export interface StoredBuildingRecord extends Building {
  v2Plan?: {
    schemaVersion: 2;
    nodes: Node[];
    edges: EdgeInput[];
  };
}

const VALID_NODE_TYPES = new Set<string>(NODE_TYPES);
const VALID_DOOR_TYPES = new Set<string>(DOOR_TYPES);
const VALID_SURFACE_TYPES = new Set<string>(SURFACE_TYPES);

/** Computes meters-per-pixel from two known blueprint points and a real-world distance (m). */
export function computeMetersPerPixel(
  p1: [number, number],
  p2: [number, number],
  realMeters: number,
): number | null {
  if (!Number.isFinite(realMeters) || realMeters <= 0) return null;
  const pxDist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  if (!Number.isFinite(pxDist) || pxDist < 2) return null;
  return Math.round((realMeters / pxDist) * 100000) / 100000;
}

/** Recomputes same-floor edge distances from calibrated `metersPerPixel`, preserving cross-floor vertical distances. */
export function recalculateEdgeDistances(
  nodes: readonly Node[],
  edges: readonly EdgeInput[],
  floors: readonly LoadedPlanFloor[],
): EdgeInput[] {
  const nodeById = new Map(nodes.map(n => [n.id, n]));
  const scaleByFloor = new Map(floors.map(f => [f.id, f.metersPerPixel]));

  return edges.map(edge => {
    const a = nodeById.get(edge.from);
    const b = nodeById.get(edge.to);
    if (!a || !b || a.floor !== b.floor) return edge;
    const mpp = scaleByFloor.get(a.floor);
    if (!mpp || !Number.isFinite(mpp) || mpp <= 0) return edge;
    const pts: [number, number][] = [[a.x, a.y], ...(edge.via ?? []), [b.x, b.y]];
    let pxLen = 0;
    for (let i = 1; i < pts.length; i++) {
      pxLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    const distance = Math.max(0.1, Math.round(pxLen * mpp * 100) / 100);
    return { ...edge, distance };
  });
}

/** Builds a resolved Phase 2 `FacilityGraph` from an `EditablePlan`, always deriving `accessible` from `BP344_CONFIG`. */
export function buildEditableFacilityGraph(
  plan: EditablePlan,
  config: Bp344Config = BP344_CONFIG,
): FacilityGraph {
  const metersPerPixel = plan.floors.find(f => typeof f.metersPerPixel === 'number')?.metersPerPixel;
  return createGraph(
    {
      id: plan.id,
      name: plan.name || 'Untitled Facility',
      nodes: plan.nodes,
      edges: plan.edges,
      floors: plan.floors.map(f => ({
        id: f.id,
        name: f.name,
        short: f.short,
        metersPerPixel: f.metersPerPixel,
      })),
      metersPerPixel,
    },
    config,
  );
}

/** Converts a `LoadedPlan` (built-in sample or saved custom map) into an editable copy. */
export function editableFromLoadedPlan(plan: LoadedPlan, copyAsNew = false): EditablePlan {
  const id = copyAsNew ? `custom-${Date.now().toString(36)}` : plan.id;
  const name = copyAsNew ? `${plan.name} (Custom Copy)` : plan.name;
  return {
    id,
    name,
    updatedAt: new Date().toISOString(),
    status: plan.status,
    floors: plan.floors.map(f => ({ ...f })),
    nodes: plan.graph.nodes.map(n => ({ ...n })),
    edges: plan.graph.edges.map(e => ({
      id: e.id,
      from: e.from,
      to: e.to,
      distance: e.distance,
      hasStairs: e.hasStairs,
      slope: e.slope,
      clearWidth: e.clearWidth,
      doorType: e.doorType,
      elevator: e.elevator,
      surface: e.surface,
      oneWay: e.oneWay,
      traversable: e.traversable,
      reviewed: e.reviewed ?? true,
      via: e.via ? e.via.map(p => [p[0], p[1]] as [number, number]) : undefined,
      doorWidthM: e.doorWidthM,
      thresholdMm: e.thresholdMm,
      rampRunM: e.rampRunM,
      elevatorCarWidthM: e.elevatorCarWidthM,
      elevatorCarDepthM: e.elevatorCarDepthM,
      manualAccessible: e.manualAccessible,
    })),
  };
}

/** Serializes an `EditablePlan` to JSON without hand-typed `accessible` booleans. */
export function serializePlanJson(plan: EditablePlan): string {
  const payload: SerializedPlanV2 = {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    id: plan.id,
    name: plan.name,
    status: plan.status,
    floors: plan.floors,
    nodes: plan.nodes,
    edges: plan.edges.map(e => {
      // Strip any stray runtime `accessible`/`compliance` fields so JSON stays pure input.
      const clean: EdgeInput = {
        id: e.id,
        from: e.from,
        to: e.to,
        distance: e.distance,
        hasStairs: e.hasStairs,
        slope: e.slope,
        clearWidth: e.clearWidth,
        doorType: e.doorType,
        elevator: e.elevator,
        surface: e.surface,
        ...(e.oneWay ? { oneWay: true } : {}),
        ...(e.traversable === false ? { traversable: false } : {}),
        ...(e.reviewed !== undefined ? { reviewed: e.reviewed } : {}),
        ...(e.via?.length ? { via: e.via } : {}),
        ...(e.doorWidthM !== undefined && e.doorWidthM !== null ? { doorWidthM: e.doorWidthM } : {}),
        ...(e.thresholdMm !== undefined && e.thresholdMm !== null ? { thresholdMm: e.thresholdMm } : {}),
        ...(e.rampRunM !== undefined && e.rampRunM !== null ? { rampRunM: e.rampRunM } : {}),
        ...(e.elevatorCarWidthM !== undefined && e.elevatorCarWidthM !== null ? { elevatorCarWidthM: e.elevatorCarWidthM } : {}),
        ...(e.elevatorCarDepthM !== undefined && e.elevatorCarDepthM !== null ? { elevatorCarDepthM: e.elevatorCarDepthM } : {}),
        ...(e.manualAccessible !== undefined ? { manualAccessible: e.manualAccessible } : {}),
      };
      return clean;
    }),
  };
  return JSON.stringify(payload, null, 2);
}

function isSafeImageSrc(src: unknown): src is string {
  if (typeof src !== 'string' || !src.trim()) return false;
  return /^data:image\/(png|jpeg|jpg|webp|svg\+xml)[;,]/i.test(src) || src.startsWith('/');
}

/** Validates and parses an imported JSON floor plan, rejecting unsafe URLs and ignoring hand-typed `accessible`. */
export function parsePlanJson(
  raw: string,
): { ok: true; plan: EditablePlan } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'JSON root must be an object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) {
    return { ok: false, error: 'Plan JSON is missing a facility "name".' };
  }
  if (!Array.isArray(obj.floors) || !Array.isArray(obj.nodes) || !Array.isArray(obj.edges)) {
    return { ok: false, error: 'Plan JSON must include "floors", "nodes", and "edges" arrays.' };
  }

  const floors: LoadedPlanFloor[] = [];
  for (let i = 0; i < obj.floors.length; i++) {
    const f = obj.floors[i] as Record<string, unknown>;
    if (!f || typeof f !== 'object') return { ok: false, error: `Invalid floor entry at index ${i}.` };
    if (!Number.isInteger(f.id) || typeof f.name !== 'string' || !f.name.trim()) {
      return { ok: false, error: `Floor at index ${i} must have integer "id" and non-empty "name".` };
    }
    if (!isSafeImageSrc(f.image)) {
      return {
        ok: false,
        error: `Floor "${f.name}" has an unsupported image source (only uploaded data:image/* or local paths allowed).`,
      };
    }
    const width = Number(f.width);
    const height = Number(f.height);
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      return { ok: false, error: `Floor "${f.name}" has invalid width/height dimensions.` };
    }
    const mpp = f.metersPerPixel === undefined || f.metersPerPixel === null ? undefined : Number(f.metersPerPixel);
    if (mpp !== undefined && (!Number.isFinite(mpp) || mpp <= 0)) {
      return { ok: false, error: `Floor "${f.name}" has invalid metersPerPixel scale.` };
    }
    floors.push({
      id: Number(f.id),
      name: f.name.trim(),
      short: typeof f.short === 'string' && f.short.trim() ? f.short.trim() : `${Number(f.id) + 1}F`,
      description: typeof f.description === 'string' ? f.description : '',
      image: f.image,
      width,
      height,
      ...(mpp !== undefined ? { metersPerPixel: mpp } : {}),
    });
  }

  const nodes: Node[] = [];
  for (let i = 0; i < obj.nodes.length; i++) {
    const n = obj.nodes[i] as Record<string, unknown>;
    if (!n || typeof n !== 'object') return { ok: false, error: `Invalid node at index ${i}.` };
    const id = typeof n.id === 'string' ? n.id.trim() : '';
    const label = typeof n.label === 'string' ? n.label.trim() : '';
    const type = typeof n.type === 'string' && VALID_NODE_TYPES.has(n.type) ? (n.type as NodeType) : 'junction';
    const floor = Number(n.floor);
    const x = Number(n.x);
    const y = Number(n.y);
    const building = typeof n.building === 'string' && n.building.trim() ? n.building.trim() : obj.name.trim();
    if (!id || !label || !Number.isInteger(floor) || !Number.isFinite(x) || !Number.isFinite(y)) {
      return { ok: false, error: `Node at index ${i} is missing valid id, label, floor, x, or y.` };
    }
    nodes.push({
      id,
      label,
      type,
      floor,
      building,
      x,
      y,
      facility: typeof n.facility === 'boolean' ? n.facility : type !== 'junction' && type !== 'corridor',
    });
  }

  const edges: EdgeInput[] = [];
  for (let i = 0; i < obj.edges.length; i++) {
    const e = obj.edges[i] as Record<string, unknown>;
    if (!e || typeof e !== 'object') return { ok: false, error: `Invalid edge at index ${i}.` };
    const from = typeof e.from === 'string' ? e.from.trim() : '';
    const to = typeof e.to === 'string' ? e.to.trim() : '';
    const distance = Number(e.distance);
    if (!from || !to || !Number.isFinite(distance) || distance < 0) {
      return { ok: false, error: `Edge at index ${i} must have valid from, to, and non-negative distance.` };
    }
    const doorType: DoorType =
      typeof e.doorType === 'string' && VALID_DOOR_TYPES.has(e.doorType) ? (e.doorType as DoorType) : 'none';
    const surface: SurfaceType =
      typeof e.surface === 'string' && VALID_SURFACE_TYPES.has(e.surface) ? (e.surface as SurfaceType) : 'non-slip';

    const numOrNull = (val: unknown): number | null => {
      if (val === null || val === undefined || val === '') return null;
      const num = Number(val);
      return Number.isFinite(num) ? num : null;
    };

    // Never trust imported `accessible`; compliance is derived strictly from physical attributes.
    edges.push({
      id: typeof e.id === 'string' && e.id.trim() ? e.id.trim() : `${from}--${to}`,
      from,
      to,
      distance,
      hasStairs: Boolean(e.hasStairs),
      slope: numOrNull(e.slope),
      clearWidth: numOrNull(e.clearWidth),
      doorType,
      elevator: Boolean(e.elevator),
      surface,
      oneWay: Boolean(e.oneWay),
      traversable: e.traversable !== false,
      reviewed: typeof e.reviewed === 'boolean' ? e.reviewed : true,
      doorWidthM: numOrNull(e.doorWidthM),
      thresholdMm: numOrNull(e.thresholdMm),
      rampRunM: numOrNull(e.rampRunM),
      elevatorCarWidthM: numOrNull(e.elevatorCarWidthM),
      elevatorCarDepthM: numOrNull(e.elevatorCarDepthM),
      manualAccessible: typeof e.manualAccessible === 'boolean' ? e.manualAccessible : undefined,
    });
  }

  return {
    ok: true,
    plan: {
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `custom-${Date.now().toString(36)}`,
      name: obj.name.trim(),
      updatedAt: new Date().toISOString(),
      status: obj.status === 'ready' ? 'ready' : 'draft',
      floors,
      nodes,
      edges,
    },
  };
}

/** Converts an `EditablePlan` into a dual-compatible IndexedDB `StoredBuildingRecord`. */
export function toStoredBuildingRecord(plan: EditablePlan, config: Bp344Config = BP344_CONFIG): StoredBuildingRecord {
  const resolved = buildEditableFacilityGraph(plan, config);
  const legacyNodes: MapNode[] = resolved.nodes.map(n => ({
    id: n.id,
    name: n.label,
    floor: n.floor,
    x: n.x,
    y: n.y,
    facility: n.facility ?? true,
    category: (n.type === 'junction' || n.type === 'corridor' || n.type === 'exit' || n.type === 'ramp'
      ? undefined
      : n.type) as MapNode['category'],
  }));

  const legacyEdges: LegacyEdge[] = resolved.edges.map(e => {
    const kind: PathKind = e.elevator ? 'elevator' : e.hasStairs ? 'stairs' : e.slope && e.slope > 0 ? 'ramp' : 'corridor';
    return {
      id: e.id,
      from: e.from,
      to: e.to,
      distance: e.distance,
      kind,
      accessible: e.accessible,
      traversable: e.traversable !== false,
      reviewed: e.reviewed ?? true,
      via: e.via,
    };
  });

  const legacyGraph: HotelGraph = { nodes: legacyNodes, edges: legacyEdges };
  const legacyFloors: BuildingFloor[] = plan.floors.map(f => ({
    id: f.id,
    name: f.name,
    short: f.short,
    description: f.description ?? '',
    image: f.image,
    width: f.width,
    height: f.height,
    metersPerPixel: f.metersPerPixel,
  }));

  return {
    id: plan.id,
    name: plan.name,
    status: plan.status,
    updatedAt: new Date().toISOString(),
    sample: false,
    floors: legacyFloors,
    graph: legacyGraph,
    v2Plan: {
      schemaVersion: 2,
      nodes: plan.nodes,
      edges: plan.edges,
    },
  };
}

function openWayfindingDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open('indoor-wayfinding', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('buildings')) {
        req.result.createObjectStore('buildings', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open browser storage.'));
  });
}

/** Saves a custom floor plan to IndexedDB with explicit QuotaExceededError handling. */
export async function saveEditablePlan(plan: EditablePlan): Promise<void> {
  const record = toStoredBuildingRecord(plan);
  const db = await openWayfindingDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('buildings', 'readwrite');
    tx.objectStore('buildings').put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onabort = tx.onerror = () => {
      const err = tx.error;
      db.close();
      if (err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message))) {
        reject(new Error('Browser storage quota exceeded. Try using smaller floor images or export JSON instead.'));
      } else {
        reject(err ?? new Error('Could not save this floor plan to browser storage.'));
      }
    };
  });
}

export async function deleteEditablePlan(id: string): Promise<void> {
  const db = await openWayfindingDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('buildings', 'readwrite');
    tx.objectStore('buildings').delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onabort = tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Could not delete this floor plan.'));
    };
  });
}
