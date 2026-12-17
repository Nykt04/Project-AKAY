import type { StoredBuildingRecord } from '../editorStorage';
import { adaptLegacyBuilding, adaptLegacyGraph } from '../legacyAdapter';
import { createGraph, type FacilityGraph } from '../types';

export type SampleSlug = 'civic' | 'mall' | 'campus';

export interface SampleRegistryEntry {
  slug: SampleSlug;
  id: string;
  name: string;
  shortName: string;
  aliases: readonly string[];
  floorCount: number;
  summary: string;
  defaultFrom: string;
  defaultTo: string;
  popularIds: readonly string[];
}

export const SAMPLE_REGISTRY: readonly SampleRegistryEntry[] = [
  {
    slug: 'civic',
    id: 'linden-sample',
    name: 'Civic Center',
    shortName: 'Civic Center',
    aliases: ['civic', 'linden-sample', 'sample'],
    floorCount: 3,
    summary: '3-storey civic hall with BP 344 parking, 1:12 ramps, library & function halls',
    defaultFrom: 'main-entrance',
    defaultTo: 'library',
    popularIds: ['library', 'restroom-1', 'info-desk', 'hall-1'],
  },
  {
    slug: 'mall',
    id: 'grand-mall',
    name: 'Regional Shopping Mall (BP 344 Compliant)',
    shortName: 'Regional Mall',
    aliases: ['mall', 'grand-mall'],
    floorCount: 3,
    summary: '3-storey shopping mall with scenic lift, escalators, Cyberzone & cinema bays',
    defaultFrom: 'main-entrance-north',
    defaultTo: 'cinema-1-node',
    popularIds: ['concierge-node', 'supermarket-node', 'cinema-1-node', 'pwd-toilet-west-0'],
  },
  {
    slug: 'campus',
    id: 'multi-building-campus-bp344',
    name: 'Multi-Building Campus (BP 344)',
    shortName: 'Campus (B1 & B2)',
    aliases: ['campus', 'multi-building-campus-bp344'],
    floorCount: 4,
    summary: 'Two academic buildings linked by an accessible ground promenade & stacked lifts',
    defaultFrom: 'campus-pwd-parking',
    defaultTo: 'b2-computer-lab',
    popularIds: ['b1-registrar', 'b2-computer-lab', 'b1-cafeteria-dining', 'b1-roof-garden'],
  },
];

export interface LoadedPlanFloor {
  id: number;
  name: string;
  short: string;
  description?: string;
  image: string;
  width: number;
  height: number;
  metersPerPixel?: number;
}

export interface LoadedPlan {
  id: string;
  slug: string;
  name: string;
  sample: boolean;
  status: 'ready' | 'draft';
  floors: LoadedPlanFloor[];
  graph: FacilityGraph;
  defaultFrom: string;
  defaultTo: string;
  popularIds: readonly string[];
}

export function resolveSampleSlug(raw: string | null | undefined): SampleSlug | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  const match = SAMPLE_REGISTRY.find(s => s.aliases.includes(clean));
  return match?.slug ?? null;
}

const planCache = new Map<SampleSlug, LoadedPlan>();

/** Dynamically loads only the requested built-in establishment chunk. */
export async function loadSamplePlan(slug: SampleSlug): Promise<LoadedPlan> {
  const cached = planCache.get(slug);
  if (cached) return cached;

  const meta = SAMPLE_REGISTRY.find(s => s.slug === slug)!;
  let loaded: LoadedPlan;

  if (slug === 'civic') {
    const [{ hotel, floors }, { floorSvgDataUrl, METERS_PER_PIXEL, PLAN_HEIGHT, PLAN_WIDTH }] =
      await Promise.all([import('../../environments/hotel'), import('../../environments/civicPlan')]);
    const builtFloors: LoadedPlanFloor[] = floors.map(f => ({
      id: f.id,
      name: f.name,
      short: f.short,
      description: f.description,
      image: floorSvgDataUrl(f.id),
      width: PLAN_WIDTH,
      height: PLAN_HEIGHT,
      metersPerPixel: METERS_PER_PIXEL,
    }));
    loaded = {
      id: meta.id,
      slug,
      name: meta.name,
      sample: true,
      status: 'ready',
      floors: builtFloors,
      graph: adaptLegacyGraph(hotel, { id: meta.id, name: meta.name, floors: builtFloors, sample: true }),
      defaultFrom: meta.defaultFrom,
      defaultTo: meta.defaultTo,
      popularIds: meta.popularIds,
    };
  } else if (slug === 'mall') {
    const { mallBuilding } = await import('../../environments/mallPlan');
    loaded = {
      id: mallBuilding.id,
      slug,
      name: mallBuilding.name,
      sample: true,
      status: mallBuilding.status,
      floors: mallBuilding.floors,
      graph: adaptLegacyBuilding(mallBuilding),
      defaultFrom: meta.defaultFrom,
      defaultTo: meta.defaultTo,
      popularIds: meta.popularIds,
    };
  } else {
    const { campusBuilding } = await import('../../environments/campusPlan');
    loaded = {
      id: campusBuilding.id,
      slug,
      name: campusBuilding.name,
      sample: true,
      status: campusBuilding.status,
      floors: campusBuilding.floors,
      graph: adaptLegacyBuilding(campusBuilding),
      defaultFrom: meta.defaultFrom,
      defaultTo: meta.defaultTo,
      popularIds: meta.popularIds,
    };
  }

  planCache.set(slug, loaded);
  return loaded;
}

/** Reads custom calibrated establishments saved locally in IndexedDB `indoor-wayfinding`. */
export async function loadCustomPlans(): Promise<LoadedPlan[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('indoor-wayfinding', 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('buildings')) {
          req.result.createObjectStore('buildings', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    const records = await new Promise<StoredBuildingRecord[]>((resolve, reject) => {
      const tx = db.transaction('buildings', 'readonly');
      const req = tx.objectStore('buildings').getAll();
      req.onsuccess = () => resolve((req.result as StoredBuildingRecord[]) ?? []);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });

    return records
      .filter(b => b && b.id && !resolveSampleSlug(b.id))
      .map(b => {
        const floors = b.floors ?? [];
        const graph = b.v2Plan?.schemaVersion === 2
          ? createGraph({
              id: b.id,
              name: b.name || 'Custom Floor Plan',
              nodes: b.v2Plan.nodes,
              edges: b.v2Plan.edges,
              floors: floors.map(f => ({ id: f.id, name: f.name, short: f.short, metersPerPixel: f.metersPerPixel })),
              metersPerPixel: floors.find(f => typeof f.metersPerPixel === 'number')?.metersPerPixel,
            })
          : adaptLegacyBuilding(b);
        const facilities = graph.nodes.filter(n => n.facility);
        const defaultFrom = facilities.find(n => n.type === 'entrance')?.id ?? facilities[0]?.id ?? '';
        const defaultTo = facilities.find(n => n.id !== defaultFrom)?.id ?? '';
        return {
          id: b.id,
          slug: b.id,
          name: b.name || 'Custom Floor Plan',
          sample: false,
          status: b.status ?? 'draft',
          floors,
          graph,
          defaultFrom,
          defaultTo,
          popularIds: facilities.slice(0, 4).map(n => n.id),
        };
      });
  } catch {
    return [];
  }
}
