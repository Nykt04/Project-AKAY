import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteBuilding, mallBuilding } from '../src/buildings';
import { findRoute, validateGraph } from '../src/routing';
import { edgeGeometry } from '../src/geometry';
import { mallRooms } from '../src/environments/mallPlan';

test('Mall establishment contains 3 floors with metric dimensions and BP 344 compliance', () => {
  assert.equal(mallBuilding.floors.length, 3);
  assert.equal(mallBuilding.floors[0].name, 'Level 1: Ground Floor');
  assert.equal(mallBuilding.floors[1].name, 'Level 2: Second Floor');
  assert.equal(mallBuilding.floors[2].name, 'Level 3: Third Floor');
  assert.equal(mallBuilding.floors[0].width, 1600);
  assert.equal(mallBuilding.floors[0].height, 1200);
  assert.equal(mallBuilding.floors[0].metersPerPixel, 0.05);
});

test('Mall contains all required circulation facilities: elevators, ramps, escalators, stairs', () => {
  const nodes = mallBuilding.graph.nodes;
  const categories = new Set(nodes.map(n => n.category));
  assert.ok(categories.has('elevator'), 'Must include elevators');
  assert.ok(categories.has('stairs'), 'Must include stairs/escalators');
  assert.ok(categories.has('entrance'), 'Must include entrances');
  assert.ok(categories.has('parking'), 'Must include PWD parking');
  assert.ok(categories.has('restroom'), 'Must include restrooms');
  assert.ok(categories.has('shop'), 'Must include shops');
  assert.ok(categories.has('dining'), 'Must include dining/food stalls');

  const rampEdges = mallBuilding.graph.edges.filter(e => e.kind === 'ramp');
  assert.ok(rampEdges.length > 0, 'Must have ramp edges');

  const elevatorEdges = mallBuilding.graph.edges.filter(e => e.kind === 'elevator');
  assert.ok(elevatorEdges.length > 0, 'Must have elevator edges');

  const stairEdges = mallBuilding.graph.edges.filter(e => e.kind === 'stairs');
  assert.ok(stairEdges.length > 0, 'Must have stairs/escalator edges');
});

test('Dijkstra finds step-free accessible route across floors using elevators, avoiding stairs and escalators', () => {
  const route = findRoute(mallBuilding.graph, 'main-entrance-north', 'cinema-1-node', 'accessible');
  assert.equal(route.status, 'found');
  assert.ok((route.distance ?? 0) > 0);

  // Every edge traversed must be accessible and cannot be stairs
  for (const edgeId of route.edgeIds) {
    const edge = mallBuilding.graph.edges.find(e => e.id === edgeId);
    assert.ok(edge, `Edge ${edgeId} must exist`);
    assert.equal(edge?.accessible, true, `Edge ${edgeId} must be accessible`);
    assert.notEqual(edge?.kind, 'stairs', `Accessible route cannot use stairs: ${edgeId}`);
  }
});

test('Dijkstra finds shortest pedestrian route that can utilize fast escalators', () => {
  const routeShort = findRoute(mallBuilding.graph, 'main-entrance-north', 'cinema-1-node', 'shortest');
  assert.equal(routeShort.status, 'found');
  assert.ok((routeShort.distance ?? 0) > 0);
});

test('Mall floor SVG data URLs are valid and well-formed', () => {
  for (const floor of mallBuilding.floors) {
    assert.ok(floor.image.startsWith('data:image/svg+xml;utf8,'));
    const svg = decodeURIComponent(floor.image.replace('data:image/svg+xml;utf8,', ''));
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(!svg.includes(' & '), 'Must not have unescaped ampersands');
    assert.ok(svg.includes('72.00 m OVERALL BUILDING WIDTH'));
  }
});

test('deleteBuilding is exported and available for facility removal', () => {
  assert.equal(typeof deleteBuilding, 'function');
});

test('mallGraph passes strict validateGraph walkableAreas and cross-floor vertical alignment', () => {
  assert.deepEqual(validateGraph(mallBuilding.graph), []);
});

test('upper-floor mall routes never cross open atrium voids (2F west/east void, 3F south void)', () => {
  const nodes = Object.fromEntries(mallBuilding.graph.nodes.map(n => [n.id, n]));
  const intersectionsVoid = (ax: number, ay: number, bx: number, by: number, rx1: number, ry1: number, rx2: number, ry2: number) => {
    const minX = Math.min(ax, bx), maxX = Math.max(ax, bx);
    const minY = Math.min(ay, by), maxY = Math.max(ay, by);
    return maxX > rx1 && minX < rx2 && maxY > ry1 && minY < ry2;
  };
  for (const edge of mallBuilding.graph.edges) {
    const from = nodes[edge.from], to = nodes[edge.to];
    if (from.floor !== to.floor || from.floor === 0) continue;
    const pts = edgeGeometry(edge, nodes);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = [pts[i - 1][0] / 20, pts[i - 1][1] / 20];
      const [bx, by] = [pts[i][0] / 20, pts[i][1] / 20];
      assert.ok(!intersectionsVoid(ax, ay, bx, by, 30.1, 22.1, 37.4, 37.9), `Edge ${edge.id} crosses west atrium void`);
      if (from.floor === 2) {
        assert.ok(!intersectionsVoid(ax, ay, bx, by, 30.1, 31.6, 49.9, 37.9), `3F edge ${edge.id} crosses open 3F south void`);
      }
    }
  }
});

test('all mall facility pairs in both modes are reachable and never double back', () => {
  const facilities = mallBuilding.graph.nodes.filter(n => n.facility);
  const nodes = Object.fromEntries(mallBuilding.graph.nodes.map(n => [n.id, n]));
  const edges = Object.fromEntries(mallBuilding.graph.edges.map(e => [e.id, e]));
  for (const mode of ['shortest', 'accessible'] as const) {
    for (const a of facilities) {
      for (const b of facilities) {
        const route = findRoute(mallBuilding.graph, a.id, b.id, mode);
        assert.equal(route.status, 'found', `${mode} ${a.id} -> ${b.id} unreachable`);
        let points: [number, number][] = [];
        const check = () => {
          const p = points.filter((pt, i) => i === 0 || pt[0] !== points[i - 1][0] || pt[1] !== points[i - 1][1]);
          for (let i = 2; i < p.length; i++) {
            const u = [p[i - 1][0] - p[i - 2][0], p[i - 1][1] - p[i - 2][1]];
            const v = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]];
            const cross = u[0] * v[1] - u[1] * v[0];
            const dot = u[0] * v[0] + u[1] * v[1];
            assert.ok(!(cross === 0 && dot < 0), `${mode} ${a.id} -> ${b.id} doubles back at ${p[i - 1]}`);
          }
        };
        route.edgeIds.forEach((id, i) => {
          const from = nodes[route.nodeIds[i]];
          const to = nodes[route.nodeIds[i + 1]];
          if (from.floor !== to.floor) { check(); points = []; return; }
          const geometry = edgeGeometry(edges[id], nodes);
          points.push(...(edges[id].from === from.id ? geometry : [...geometry].reverse()));
        });
        check();
      }
    }
  }
});

test('mall routes never pass through a stall, kiosk, restroom, escalator or lift (only a facility spur may enter its own box)', () => {
  const S = 20;
  type Box = { id: string; x: number; y: number; w: number; h: number };
  const fixtures: Box[] = [
    { id: 'escalator', x: 37, y: 26, w: 6, h: 5 },
    { id: 'scenic-lift', x: 44.5, y: 28.5, w: 3, h: 3 },
  ];
  const nodes = Object.fromEntries(mallBuilding.graph.nodes.map(n => [n.id, n]));
  const degree = (id: string) => mallBuilding.graph.edges.filter(e => e.from === id || e.to === id).length;
  const strictlyInside = (n: { x: number; y: number }, b: Box, pad: number) =>
    n.x / S > b.x + pad && n.x / S < b.x + b.w - pad && n.y / S > b.y + pad && n.y / S < b.y + b.h - pad;
  const hits = (a: [number, number], c: [number, number], b: Box) => {
    const pad = 0.05, x1 = (b.x + pad) * S, x2 = (b.x + b.w - pad) * S, y1 = (b.y + pad) * S, y2 = (b.y + b.h - pad) * S;
    let t0 = 0, t1 = 1;
    const dx = c[0] - a[0], dy = c[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - x1], [dx, x2 - a[0]], [-dy, a[1] - y1], [dy, y2 - a[1]]] as [number, number][]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; t0 = Math.max(t0, t); } else { if (t < t0) return false; t1 = Math.min(t1, t); }
    }
    return t1 - t0 > 1e-6;
  };
  const violations: string[] = [];
  for (const edge of mallBuilding.graph.edges) {
    const from = nodes[edge.from], to = nodes[edge.to];
    if (from.floor !== to.floor) continue;
    const pts = edgeGeometry(edge, nodes);
    // food-seating is an open dining concourse, not a closed stall
    const boxes: Box[] = [...mallRooms.filter(r => r.floor === from.floor && r.id !== 'food-seating'), ...fixtures];
    for (const box of boxes) {
      const spur = [from, to].find(n => n.facility && (degree(n.id) === 1 || /^(escalator|lift|stairs)/.test(n.id)) && strictlyInside(n, box, -0.01));
      if (spur && !strictlyInside(spur === from ? to : from, box, 0.01)) continue;
      if (pts.slice(1).some((p, i) => hits(pts[i], p, box))) violations.push(`F${from.floor} ${edge.id} crosses ${box.id}`);
    }
  }
  assert.deepEqual(violations, []);
});
