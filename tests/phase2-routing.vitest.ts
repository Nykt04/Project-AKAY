import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BP344_CONFIG,
  adaptLegacyBuilding,
  adaptLegacyGraph,
  createGraph,
  evaluateEdgeCompliance,
  resolveEdge,
  type EdgeInput,
  type FacilityGraph,
  type Node,
} from '../src/data';
import {
  LEAST_TURNS_PROFILE,
  STEP_FREE_LEAST_TURNS_PROFILE,
  routeFinder,
  validateFacilityGraph,
  type RoutingProfile,
} from '../src/routing/index';
import { hotel, floors as civicFloors } from '../src/environments/hotel';
import { METERS_PER_PIXEL, px } from '../src/environments/civicPlan';
import { mallBuilding } from '../src/environments/mallPlan';
import { campusBuilding } from '../src/environments/campusPlan';
import { findRoute as legacyFindRoute } from '../src/routing.ts';

const node = (
  id: string,
  label: string,
  x: number,
  y: number,
  opts?: Partial<Omit<Node, 'id' | 'label' | 'x' | 'y'>>,
): Node => ({
  id,
  label,
  type: opts?.type ?? 'junction',
  floor: opts?.floor ?? 0,
  building: opts?.building ?? 'Main',
  x,
  y,
  facility: opts?.facility,
});

const levelEdge = (from: string, to: string, distance: number, opts?: Partial<EdgeInput>): EdgeInput => ({
  from,
  to,
  distance,
  hasStairs: false,
  slope: 0,
  clearWidth: 1.8,
  doorType: 'none',
  elevator: false,
  surface: 'non-slip',
  ...opts,
});

describe('Phase 2: BP 344 configuration and derived edge accessibility', () => {
  it('stores source citations for every threshold and marks unverified 2024 items TODO', () => {
    expect(BP344_CONFIG.rampMaxSlope.enforced).toBeCloseTo(1 / 12, 6);
    expect(BP344_CONFIG.rampMaxSlope.preferred2024).toBeCloseTo(1 / 20, 6);
    expect(BP344_CONFIG.rampMaxSlope.source).toContain('MC No. 03');
    expect(BP344_CONFIG.doorMinClearWidthM.enforced).toBe(0.8);
    expect(BP344_CONFIG.corridorMinClearWidthM.enforced).toBe(1.2);
    expect(BP344_CONFIG.thresholdMaxMm.enforced).toBe(25);
    expect(BP344_CONFIG.thresholdMaxMm.preferred2024).toBeNull();
    expect(BP344_CONFIG.thresholdMaxMm.status).toBe('TODO');
  });

  it('derives accessible purely from BP 344 thresholds and flags 2024 RIRR advisories', () => {
    const stairs = resolveEdge(levelEdge('a', 'b', 5, { hasStairs: true, slope: null }));
    expect(stairs.accessible).toBe(false);
    expect(stairs.compliance.violations.map(v => v.code)).toContain('STAIRS');

    // 1:12 ramp passes interim baseline with a 2024 1:20 advisory.
    const ramp12 = resolveEdge(levelEdge('a', 'b', 6, { slope: 1 / 12, clearWidth: 1.2 }));
    expect(ramp12.accessible).toBe(true);
    expect(ramp12.compliance.advisories.map(a => a.code)).toContain('SLOPE_EXCEEDS_2024_ADVISORY');

    // 1:10 ramp fails BP 344 even if manualAccessible=true is passed.
    const steepRamp = resolveEdge(levelEdge('a', 'b', 6, { slope: 0.1, clearWidth: 1.5, manualAccessible: true }));
    expect(steepRamp.accessible).toBe(false);
    expect(steepRamp.compliance.violations.map(v => v.code)).toContain('SLOPE_EXCEEDS_BP344');

    // Ramp run > 6 m without landing fails BP 344 Appendix A E.1.
    const longRamp = resolveEdge(levelEdge('a', 'b', 8, { slope: 1 / 12, clearWidth: 1.2, rampRunM: 8 }));
    expect(longRamp.accessible).toBe(false);
    expect(longRamp.compliance.violations.map(v => v.code)).toContain('RAMP_RUN_EXCEEDS_BP344');

    // Door clear widths: 0.90 m passes clean, 0.85 m passes with 2024 advisory, 0.75 m fails.
    const door90 = resolveEdge(levelEdge('a', 'b', 2, { doorType: 'lever', clearWidth: 0.9 }));
    expect(door90.accessible).toBe(true);
    expect(door90.compliance.advisories).toHaveLength(0);

    const door85 = resolveEdge(levelEdge('a', 'b', 2, { doorType: 'lever', clearWidth: 0.85 }));
    expect(door85.accessible).toBe(true);
    expect(door85.compliance.advisories.map(a => a.code)).toContain('DOOR_BELOW_2024_ADVISORY');

    const door75 = resolveEdge(levelEdge('a', 'b', 2, { doorType: 'lever', clearWidth: 0.75 }));
    expect(door75.accessible).toBe(false);
    expect(door75.compliance.violations.map(v => v.code)).toContain('DOOR_NARROW');

    // Corridors: 1.20 m passes with 2024 1.50 m advisory, 1.00 m fails.
    const corr120 = resolveEdge(levelEdge('a', 'b', 5, { clearWidth: 1.2 }));
    expect(corr120.accessible).toBe(true);
    expect(corr120.compliance.advisories.map(a => a.code)).toContain('CORRIDOR_BELOW_2024_ADVISORY');

    const corr100 = resolveEdge(levelEdge('a', 'b', 5, { clearWidth: 1.0 }));
    expect(corr100.accessible).toBe(false);
    expect(corr100.compliance.violations.map(v => v.code)).toContain('CORRIDOR_NARROW');

    // Disallowed door types, surfaces, and high thresholds fail BP 344.
    expect(resolveEdge(levelEdge('a', 'b', 2, { doorType: 'revolving' })).accessible).toBe(false);
    expect(resolveEdge(levelEdge('a', 'b', 2, { doorType: 'knob' })).accessible).toBe(false);
    expect(resolveEdge(levelEdge('a', 'b', 5, { surface: 'gravel' })).accessible).toBe(false);
    expect(resolveEdge(levelEdge('a', 'b', 2, { thresholdMm: 30 })).accessible).toBe(false);
    expect(resolveEdge(levelEdge('a', 'b', 2, { thresholdMm: 20 })).accessible).toBe(true);

    // Undersized elevator car fails BP 344.
    const smallLift = resolveEdge(
      levelEdge('l0', 'l1', 6, {
        elevator: true,
        doorType: 'automatic',
        clearWidth: 0.9,
        elevatorCarWidthM: 0.95,
        elevatorCarDepthM: 1.2,
      }),
    );
    expect(smallLift.accessible).toBe(false);
    expect(smallLift.compliance.violations.map(v => v.code)).toContain('ELEVATOR_CAR_SMALL');
  });

  it('honors manualAccessible on unmeasured custom edges with advisory and fails closed when omitted', () => {
    const baseUnmeasured: EdgeInput = {
      from: 'a',
      to: 'b',
      distance: 10,
      hasStairs: false,
      slope: null,
      clearWidth: null,
      doorType: 'none',
      elevator: false,
      surface: 'smooth',
    };

    const confirmed = evaluateEdgeCompliance({ ...baseUnmeasured, manualAccessible: true });
    expect(confirmed.accessible).toBe(true);
    expect(confirmed.unmeasured).toBe(true);
    expect(confirmed.advisories.map(a => a.code)).toContain('UNMEASURED_CUSTOM_EDGE');

    const denied = evaluateEdgeCompliance({ ...baseUnmeasured, manualAccessible: false });
    expect(denied.accessible).toBe(false);

    const missing = evaluateEdgeCompliance(baseUnmeasured);
    expect(missing.accessible).toBe(false);
  });
});

describe('Phase 2: Shortest vs. Step-Free divergence, unreachable, multi-floor, ties, and profiles', () => {
  const twoFloorGraph = createGraph({
    id: 'test-two-floor',
    name: 'Test Center',
    metersPerPixel: 1,
    floors: [
      { id: 0, name: '1st floor', short: '1F' },
      { id: 1, name: '2nd floor', short: '2F' },
    ],
    nodes: [
      node('entry', 'Main Entrance', 0, 10, { type: 'entrance', facility: true }),
      node('cafe', 'Cafe', 0, 0, { type: 'dining', facility: true }),
      node('stairs-1', 'Central Stairs', 10, 0, { type: 'stairs' }),
      node('stairs-2', 'Central Stairs', 10, 0, { type: 'stairs', floor: 1 }),
      node('elev-b-1', 'Elevator B', -10, 0, { type: 'elevator' }),
      node('elev-b-2', 'Elevator B', -10, 0, { type: 'elevator', floor: 1 }),
      node('hall-2', '2F Hallway', 0, 0, { type: 'corridor', floor: 1 }),
      node('clinic', 'Health Clinic', 0, -10, { type: 'office', floor: 1, facility: true }),
      node('locked', 'Mechanical Vault', 30, 30, { type: 'office', floor: 0, facility: true }),
    ],
    edges: [
      levelEdge('entry', 'cafe', 10),
      levelEdge('cafe', 'stairs-1', 10),
      levelEdge('stairs-1', 'stairs-2', 8, { hasStairs: true, slope: null }),
      levelEdge('stairs-2', 'hall-2', 10),
      levelEdge('cafe', 'elev-b-1', 10),
      levelEdge('elev-b-1', 'elev-b-2', 14, { elevator: true, doorType: 'automatic', clearWidth: 0.9 }),
      levelEdge('elev-b-2', 'hall-2', 10),
      levelEdge('hall-2', 'clinic', 10, { doorType: 'lever', doorWidthM: 0.95 }),
    ],
  });

  it('diverges between shortest (via stairs) and step-free (via Elevator B) and generates turn-by-turn steps', () => {
    const shortest = routeFinder(twoFloorGraph, 'entry', 'clinic', 'shortest');
    const stepFree = routeFinder(twoFloorGraph, 'entry', 'clinic', 'step-free');

    expect(shortest.status).toBe('found');
    expect(shortest.distance).toBe(48);
    expect(shortest.path).toContain('stairs-1');
    expect(shortest.avoidedFeatures).toEqual([]);

    expect(stepFree.status).toBe('found');
    expect(stepFree.distance).toBe(54);
    expect(stepFree.path).toContain('elev-b-1');
    expect(stepFree.avoidedFeatures).toEqual(['1 staircase']);
    expect(stepFree.estimatedTime).toBeGreaterThan(shortest.estimatedTime!);
    expect(stepFree.reason).toBeNull();

    // Verify human-readable turn direction ("Turn left at Cafe") and Elevator B floor transfer.
    const instructions = stepFree.steps.map(s => s.instruction).join(' | ');
    expect(instructions).toContain('Turn left at Cafe');
    expect(instructions).toContain('Take Elevator B from 1st floor to 2nd floor');
    expect(stepFree.steps.flatMap(s => s.edgeIds)).toEqual(stepFree.edgeIds);
  });

  it('reports clear unreachable status and avoided barriers without throwing', () => {
    // Disconnected destination.
    const isolated = routeFinder(twoFloorGraph, 'entry', 'locked', 'step-free');
    expect(isolated.status).toBe('unreachable');
    expect(isolated.path).toEqual([]);
    expect(isolated.distance).toBeNull();
    expect(isolated.estimatedTime).toBeNull();
    expect(isolated.reason).toContain('Mechanical Vault');

    // Close the elevator dynamically without cloning graph edges.
    const noLift = routeFinder(twoFloorGraph, 'entry', 'clinic', 'step-free', {
      closedEdgeIds: new Set(['elev-b-1--elev-b-2']),
    });
    expect(noLift.status).toBe('unreachable');
    expect(noLift.avoidedFeatures).toEqual(['1 staircase']);
    expect(noLift.reason).toContain('1 staircase');

    // Shortest still succeeds when elevator is closed.
    const shortestStillWorks = routeFinder(twoFloorGraph, 'entry', 'clinic', 'shortest', {
      closedEdgeIds: new Set(['elev-b-1--elev-b-2']),
    });
    expect(shortestStillWorks.status).toBe('found');
    expect(shortestStillWorks.distance).toBe(48);
  });

  it('handles invalid inputs and same-node routes gracefully without throwing', () => {
    expect(routeFinder(null, 'a', 'b', 'shortest').status).toBe('invalid');
    expect(routeFinder(twoFloorGraph, '', 'clinic', 'shortest').status).toBe('invalid');
    expect(routeFinder(twoFloorGraph, 'ghost', 'clinic', 'shortest').status).toBe('invalid');
    expect(routeFinder(twoFloorGraph, 'entry', 'ghost', 'step-free').status).toBe('invalid');
    expect(routeFinder(twoFloorGraph, 'entry', 'clinic', 'unknown-profile' as never).status).toBe('invalid');

    const same = routeFinder(twoFloorGraph, 'entry', 'entry', 'step-free');
    expect(same.status).toBe('found');
    expect(same.distance).toBe(0);
    expect(same.estimatedTime).toBe(0);
    expect(same.path).toEqual(['entry']);
    expect(same.reason).toBe('Already at destination.');
  });

  it('breaks equal-cost ties deterministically and handles floating-point drift', () => {
    const tieGraph = createGraph({
      id: 'ties',
      name: 'Ties',
      nodes: [
        node('s', 'Start', 0, 0),
        node('b', 'Branch B', 5, 5),
        node('a', 'Branch A', 5, -5),
        node('t', 'Target', 10, 0),
      ],
      // Insert Branch B before Branch A to prove tie-break does not depend on input order.
      edges: [
        levelEdge('s', 'b', 5),
        levelEdge('b', 't', 5),
        levelEdge('s', 'a', 5),
        levelEdge('a', 't', 5),
      ],
    });
    const r = routeFinder(tieGraph, 's', 't', 'shortest');
    expect(r.status).toBe('found');
    expect(r.distance).toBe(10);
    expect(r.path).toEqual(['s', 'a', 't']);

    const driftGraph = createGraph({
      id: 'drift',
      name: 'Drift',
      nodes: [node('a', 'A', 0, 0), node('b', 'B', 1, 0), node('c', 'C', 2, 0)],
      edges: [levelEdge('a', 'b', 0.1), levelEdge('b', 'c', 0.2), levelEdge('a', 'c', 0.3)],
    });
    const drift = routeFinder(driftGraph, 'a', 'c', 'shortest');
    expect(drift.status).toBe('found');
    expect(drift.distance).toBe(0.3);
  });

  it('supports extensible profiles (least-turns, step-free-least-turns, and custom profiles)', () => {
    // Shared junction `mid`: entering `mid` from zig-zag is shorter (6 m) than straight (8 m),
    // but continuing straight to `goal` avoids two 90-degree turns.
    const turnGraph = createGraph({
      id: 'turns',
      name: 'Turn Test',
      nodes: [
        node('start', 'Start', 0, 0),
        node('zig', 'Zig', 0, 3),
        node('mid', 'Mid Junction', 4, 3),
        node('straight-entry', 'Straight Entry', 4, 0),
        node('goal', 'Goal', 4, 10),
      ],
      edges: [
        // Path 1 (zig-zag): start(0,0) -> zig(0,3) -> mid(4,3) -> goal(4,10) = 3 + 3 + 7 = 13 m (2 turns)
        levelEdge('start', 'zig', 3),
        levelEdge('zig', 'mid', 3),
        // Path 2 (straight into mid): start(0,0) -> straight-entry(4,0) -> mid(4,3) -> goal(4,10) = 4 + 3.5 + 7 = 14.5 m (1 turn)
        levelEdge('start', 'straight-entry', 4),
        levelEdge('straight-entry', 'mid', 3.5),
        levelEdge('mid', 'goal', 7),
      ],
    });

    const shortest = routeFinder(turnGraph, 'start', 'goal', 'shortest');
    expect(shortest.path).toEqual(['start', 'zig', 'mid', 'goal']);
    expect(shortest.metrics.turnCount).toBe(2);

    const leastTurns = routeFinder(turnGraph, 'start', 'goal', LEAST_TURNS_PROFILE);
    expect(leastTurns.status).toBe('found');
    expect(leastTurns.path).toEqual(['start', 'straight-entry', 'mid', 'goal']);
    expect(leastTurns.metrics.turnCount).toBe(1);

    const stepFreeLeastTurns = routeFinder(turnGraph, 'start', 'goal', STEP_FREE_LEAST_TURNS_PROFILE);
    expect(stepFreeLeastTurns.path).toEqual(['start', 'straight-entry', 'mid', 'goal']);

    // Custom profile avoiding a specific surface (e.g. avoid carpet-low).
    const noCarpet: RoutingProfile = {
      id: 'no-carpet',
      label: 'No carpet',
      description: 'Custom profile',
      requiresAccessible: false,
      walkingSpeedMps: 1.1,
      allowEdge: ctx => ctx.edge.surface !== 'carpet-low',
      edgeWeight: ctx => ctx.edge.distance,
    };
    expect(routeFinder(turnGraph, 'start', 'goal', noCarpet).status).toBe('found');
  });

  it('prevents terminal rooms from being used as intermediate corridor shortcuts', () => {
    const roomGraph = createGraph({
      id: 'room-barrier',
      name: 'Room Barrier',
      nodes: [
        node('a', 'West Hall', 0, 0, { type: 'corridor' }),
        node('room1', 'Private Suite', 5, 0, { type: 'room' }),
        node('b', 'East Hall', 10, 0, { type: 'corridor' }),
        node('corr', 'Public Bypass', 5, 5, { type: 'corridor' }),
      ],
      edges: [
        levelEdge('a', 'room1', 2),
        levelEdge('room1', 'b', 2),
        levelEdge('a', 'corr', 6),
        levelEdge('corr', 'b', 6),
      ],
    });
    const res = routeFinder(roomGraph, 'a', 'b', 'shortest');
    expect(res.path).toEqual(['a', 'corr', 'b']);
    expect(res.distance).toBe(12);
    // Starting inside the room itself is still allowed.
    expect(routeFinder(roomGraph, 'room1', 'b', 'shortest').path).toEqual(['room1', 'b']);
  });
});

describe('Phase 2: Graph validator', () => {
  it('detects disconnected nodes, dangling edges, missing attributes, one-way traps, and geometry errors', () => {
    const broken: FacilityGraph = {
      id: 'broken',
      name: 'Broken Map',
      nodes: [
        node('a', 'Entrance', 0, 0, { type: 'entrance' }),
        node('b', 'Hallway', 10, 0, { type: 'corridor' }),
        node('b', 'Duplicate B', 10, 0),
        node('trap', 'Dead-end Alcove', 20, 0, { type: 'corridor' }),
        node('isolated', 'Orphan Room', 50, 50, { type: 'room' }),
        node('island-1', 'Island 1', 80, 0),
        node('island-2', 'Island 2', 90, 0),
        node('bad-coords', '', Number.NaN, 0, { building: '' }),
      ],
      edges: [
        resolveEdge(levelEdge('a', 'b', 10)),
        resolveEdge(levelEdge('b', 'trap', 10, { oneWay: true })),
        resolveEdge(levelEdge('a', 'missing-node', 5)),
        resolveEdge(levelEdge('a', 'a', 1)),
        resolveEdge(levelEdge('a', 'b', -4, { id: 'neg-dist', slope: 2.5, clearWidth: -1 })),
        resolveEdge(levelEdge('island-1', 'island-2', 10)),
        resolveEdge(levelEdge('a', 'b', 6, { id: 'one-way-lift', elevator: true, oneWay: true })),
      ],
    };

    const report = validateFacilityGraph(broken);
    const codes = new Set(report.issues.map(i => i.code));

    expect(report.valid).toBe(false);
    expect(codes.has('DUPLICATE_NODE_ID')).toBe(true);
    expect(codes.has('DANGLING_EDGE')).toBe(true);
    expect(codes.has('SELF_LOOP')).toBe(true);
    expect(codes.has('MISSING_NODE_ATTRIBUTE')).toBe(true);
    expect(codes.has('INVALID_COORDINATES')).toBe(true);
    expect(codes.has('INVALID_DISTANCE')).toBe(true);
    expect(codes.has('INVALID_SLOPE')).toBe(true);
    expect(codes.has('INVALID_CLEAR_WIDTH')).toBe(true);
    expect(codes.has('DISCONNECTED_NODE')).toBe(true);
    expect(codes.has('DISCONNECTED_COMPONENT')).toBe(true);
    expect(codes.has('ONE_WAY_TRAP')).toBe(true);
    expect(codes.has('ONE_WAY_ELEVATOR')).toBe(true);

    // Routing on a graph with blocking errors returns invalid cleanly.
    expect(routeFinder(broken, 'a', 'b', 'shortest').status).toBe('invalid');
  });

  it('rejects wall crossings when walkableAreas are present', () => {
    const civic = adaptLegacyGraph(hotel, {
      id: 'linden-sample',
      name: 'Civic Center',
      floors: civicFloors.map(f => ({ ...f, metersPerPixel: METERS_PER_PIXEL })),
      sample: true,
    });
    expect(validateFacilityGraph(civic).valid).toBe(true);

    const wallCrossing: FacilityGraph = {
      ...civic,
      edges: civic.edges.map(e =>
        e.to === 'souvenir-shop' ? { ...e, via: [[px(34), px(17.5)]] as [number, number][] } : e,
      ),
    };
    const report = validateFacilityGraph(wallCrossing);
    expect(report.valid).toBe(false);
    expect(report.errors.some(e => e.code === 'GEOMETRY_ERROR')).toBe(true);
    expect(routeFinder(wallCrossing, 'main-entrance', 'souvenir-shop', 'step-free').status).toBe('invalid');
  });
});

describe('Phase 2: Built-in sample parity (Civic Center, Mall, Campus) and A* vs. Dijkstra', () => {
  const civic = adaptLegacyGraph(hotel, {
    id: 'linden-sample',
    name: 'Civic Center',
    floors: civicFloors.map(f => ({ ...f, metersPerPixel: METERS_PER_PIXEL })),
    sample: true,
  });
  const mall = adaptLegacyBuilding(mallBuilding);
  const campus = adaptLegacyBuilding(campusBuilding);

  it('matches legacy Dijkstra distances on Civic Center, Regional Shopping Mall, and Multi-Building Campus', () => {
    const cases: { name: string; graph: FacilityGraph; legacy: typeof hotel; from: string; to: string }[] = [
      { name: 'Civic Center outdoor parking -> entrance', graph: civic, legacy: hotel, from: 'parking-lot', to: 'main-entrance' },
      { name: 'Civic Center 1F -> 2F library', graph: civic, legacy: hotel, from: 'main-entrance', to: 'library' },
      { name: 'Civic Center 1F -> 3F hall 2', graph: civic, legacy: hotel, from: 'pwd-parking', to: 'hall-2' },
      { name: 'Mall 1F north entrance -> 3F cinema 1', graph: mall, legacy: mallBuilding.graph, from: 'main-entrance-north', to: 'cinema-1-node' },
      { name: 'Mall 1F west entrance -> 2F flagship pc', graph: mall, legacy: mallBuilding.graph, from: 'entrance-west', to: 'flagship-pc-node' },
      { name: 'Campus B1 Registrar -> B2 Computer Lab', graph: campus, legacy: campusBuilding.graph, from: 'b1-registrar', to: 'b2-computer-lab' },
      { name: 'Campus PWD Parking -> B1 4F Rooftop Garden', graph: campus, legacy: campusBuilding.graph, from: 'campus-pwd-parking', to: 'b1-roof-garden' },
    ];

    for (const c of cases) {
      expect(validateFacilityGraph(c.graph).valid, `${c.name} must pass validation`).toBe(true);

      for (const [profile, legacyMode] of [
        ['shortest', 'shortest'],
        ['step-free', 'accessible'],
      ] as const) {
        const legacy = legacyFindRoute(c.legacy, c.from, c.to, legacyMode);
        const dijkstra = routeFinder(c.graph, c.from, c.to, profile, { algorithm: 'dijkstra' });
        const astar = routeFinder(c.graph, c.from, c.to, profile, { algorithm: 'astar' });

        expect(dijkstra.status, `${c.name} (${profile})`).toBe('found');
        expect(dijkstra.status, `${c.name} (${profile})`).toBe(legacy.status);
        expect(dijkstra.distance!, `${c.name} (${profile})`).toBeCloseTo(legacy.distance!, 6);
        expect(astar.status, `${c.name} A* (${profile})`).toBe(dijkstra.status);
        expect(astar.distance, `${c.name} A* (${profile})`).toBe(dijkstra.distance);
      }
    }

    // Confirm step-free avoids stairs on Civic Center 1F -> 2F and collapses 1F -> 3F elevator ride.
    const toHall2 = routeFinder(civic, 'main-entrance', 'hall-2', 'step-free');
    expect(toHall2.avoidedFeatures).toEqual(['2 staircases']);
    expect(toHall2.steps.some(s => s.action === 'elevator' && s.instruction.includes('1st floor to 3rd floor'))).toBe(true);
  });

  it('A* expands no more nodes than Dijkstra on same-floor Mall routing and matches all Civic Center facility pairs', () => {
    const d = routeFinder(mall, 'pharmacy-node', 'electronics-node', 'step-free', { algorithm: 'dijkstra' });
    const a = routeFinder(mall, 'pharmacy-node', 'electronics-node', 'step-free', { algorithm: 'astar' });
    expect(d.status).toBe('found');
    expect(a.distance).toBe(d.distance);
    expect(a.metrics.visitedNodes).toBeLessThanOrEqual(d.metrics.visitedNodes);

    // Exhaustive all-pairs parity on Civic Center facilities (shortest & step-free, Dijkstra & A*).
    const civicFacilities = civic.nodes.filter(n => n.facility);
    for (const from of civicFacilities) {
      for (const to of civicFacilities) {
        for (const [profile, legacyMode] of [
          ['shortest', 'shortest'],
          ['step-free', 'accessible'],
        ] as const) {
          const leg = legacyFindRoute(hotel, from.id, to.id, legacyMode);
          const dij = routeFinder(civic, from.id, to.id, profile, { algorithm: 'dijkstra' });
          const ast = routeFinder(civic, from.id, to.id, profile, { algorithm: 'astar' });
          expect(dij.status).toBe(leg.status);
          expect(dij.distance).toBe(leg.distance);
          expect(ast.status).toBe(dij.status);
          expect(ast.distance).toBe(dij.distance);
        }
      }
    }
  });

  it('respects one-way edges, non-stair BP 344 barriers, custom unmeasured graphs, and non-Euclidean A*', () => {
    // 1. One-way corridor + non-stair BP 344 barrier (steep ramp + revolving door).
    const barrierGraph = createGraph({
      id: 'barriers',
      name: 'Barrier Test',
      nodes: [
        node('start', 'Lobby', 0, 0, { type: 'entrance' }),
        node('short-mid', 'Revolving Vestibule', 100, 0, { type: 'corridor' }),
        node('alt-mid', 'Side Ramp Hall', 50, 80, { type: 'corridor' }),
        node('end', 'Atrium', 200, 0, { type: 'lounge' }),
      ],
      edges: [
        // Deliberately non-Euclidean weights (distance << pixel distance) to test A* auto-scaling admissibility.
        levelEdge('start', 'short-mid', 4, { doorType: 'revolving', oneWay: true }),
        levelEdge('short-mid', 'end', 4, { slope: 0.12 }),
        levelEdge('start', 'alt-mid', 7, { slope: 1 / 12, clearWidth: 1.3 }),
        levelEdge('alt-mid', 'end', 7),
      ],
    });

    const sf = routeFinder(barrierGraph, 'start', 'end', 'step-free');
    expect(sf.status).toBe('found');
    expect(sf.distance).toBe(14);
    expect(sf.avoidedFeatures).toContain('inaccessible door (revolving)');
    expect(sf.avoidedFeatures).toContain('steep ramp (> 1:12)');
    expect(sf.advisories.some(a => a.includes('1:20'))).toBe(true);

    // One-way directionality: short-mid -> start cannot traverse start -> short-mid backward.
    const reverseShort = routeFinder(barrierGraph, 'short-mid', 'start', 'shortest');
    expect(reverseShort.path).toEqual(['short-mid', 'end', 'alt-mid', 'start']);

    // A* on non-Euclidean graph still returns exact optimal distance.
    const astarShort = routeFinder(barrierGraph, 'start', 'end', 'shortest', { algorithm: 'astar' });
    expect(astarShort.distance).toBe(8);

    // 2. Custom unmeasured plan adapted via legacyAdapter honors clearanceGrids fail-closed + unmeasured advisory.
    const custom = adaptLegacyGraph(
      {
        nodes: [
          { id: 'c1', name: 'Door', floor: 0, x: 10, y: 10, facility: true, category: 'entrance' },
          { id: 'c2', name: 'Desk', floor: 0, x: 50, y: 10, facility: true, category: 'reception' },
        ],
        edges: [
          { id: 'e1', from: 'c1', to: 'c2', distance: 5, kind: 'corridor', accessible: true, traversable: true, reviewed: false },
        ],
        clearanceGrids: {
          0: { width: 10, height: 10, imageWidth: 100, imageHeight: 100, cells: Array(100).fill(1) },
        },
      },
      { id: 'custom-1', name: 'Custom Site', sample: false },
    );
    expect(routeFinder(custom, 'c1', 'c2', 'step-free').status).toBe('unreachable');

    const customReviewed: FacilityGraph = {
      ...custom,
      edges: custom.edges.map(e => ({ ...e, reviewed: true })),
    };
    const ok = routeFinder(customReviewed, 'c1', 'c2', 'step-free');
    expect(ok.status).toBe('found');
    expect(ok.advisories.some(a => a.toLowerCase().includes('unmeasured'))).toBe(true);
  });

  it('keeps src/routing/ 100% pure with zero React or DOM imports', () => {
    const routingDir = path.resolve(process.cwd(), 'src/routing');
    const files = fs.readdirSync(routingDir).filter(f => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      const content = fs.readFileSync(path.join(routingDir, file), 'utf8');
      expect(content).not.toMatch(/from ['"]react/);
      expect(content).not.toMatch(/\b(window|document|localStorage|indexedDB)\b/);
    }
  });
});
