import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  buildEditableFacilityGraph,
  computeMetersPerPixel,
  editableFromLoadedPlan,
  parsePlanJson,
  recalculateEdgeDistances,
  serializePlanJson,
  toStoredBuildingRecord,
  type EditablePlan,
} from '../src/data/editorStorage';
import { loadSamplePlan } from '../src/data/samples/registry';
import { routeFinder, validateFacilityGraph } from '../src/routing/index';
import { FloorPlanEditor } from '../src/ui/editor/FloorPlanEditor';

const sampleSvg = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E';

const customTwoFloor: EditablePlan = {
  id: 'clinic-custom',
  name: 'Community Health Annex',
  updatedAt: '2026-12-17T00:00:00Z',
  status: 'ready',
  floors: [
    { id: 0, name: 'Ground Floor', short: '1F', image: sampleSvg, width: 1000, height: 600, metersPerPixel: 0.05 },
    { id: 1, name: 'Second Floor', short: '2F', image: sampleSvg, width: 1000, height: 600, metersPerPixel: 0.05 },
  ],
  nodes: [
    { id: 'entry', label: 'Front Door', type: 'entrance', floor: 0, building: 'Annex', x: 100, y: 300, facility: true },
    { id: 'stairs-1', label: 'Stairs 1F', type: 'stairs', floor: 0, building: 'Annex', x: 300, y: 300, facility: false },
    { id: 'stairs-2', label: 'Stairs 2F', type: 'stairs', floor: 1, building: 'Annex', x: 300, y: 300, facility: false },
    { id: 'lift-1', label: 'Elevator 1F', type: 'elevator', floor: 0, building: 'Annex', x: 500, y: 300, facility: true },
    { id: 'lift-2', label: 'Elevator 2F', type: 'elevator', floor: 1, building: 'Annex', x: 500, y: 300, facility: true },
    { id: 'clinic', label: 'Checkup Room', type: 'office', floor: 1, building: 'Annex', x: 700, y: 300, facility: true },
  ],
  edges: [
    { id: 'e1', from: 'entry', to: 'stairs-1', distance: 10, hasStairs: false, slope: 0, clearWidth: 1.6, doorType: 'none', elevator: false, surface: 'non-slip' },
    { id: 'e2', from: 'stairs-1', to: 'stairs-2', distance: 6, hasStairs: true, slope: null, clearWidth: 1.2, doorType: 'none', elevator: false, surface: 'non-slip' },
    { id: 'e3', from: 'stairs-2', to: 'clinic', distance: 20, hasStairs: false, slope: 0, clearWidth: 1.6, doorType: 'lever', doorWidthM: 0.9, elevator: false, surface: 'non-slip' },
    { id: 'e4', from: 'entry', to: 'lift-1', distance: 20, hasStairs: false, slope: 1 / 12, clearWidth: 1.3, doorType: 'none', elevator: false, surface: 'non-slip' },
    { id: 'e5', from: 'lift-1', to: 'lift-2', distance: 9, hasStairs: false, slope: 0, clearWidth: 0.9, doorType: 'automatic', elevator: true, surface: 'smooth' },
    { id: 'e6', from: 'lift-2', to: 'clinic', distance: 10, hasStairs: false, slope: 0, clearWidth: 1.6, doorType: 'lever', doorWidthM: 0.9, elevator: false, surface: 'non-slip' },
  ],
};

describe('Phase 5: Scale calibration, JSON import/export, and IndexedDB serialization', () => {
  it('computes metersPerPixel accurately and recalculates same-floor edges while preserving vertical distances', () => {
    expect(computeMetersPerPixel([100, 100], [300, 100], 10)).toBe(0.05);
    expect(computeMetersPerPixel([100, 100], [100, 100], 10)).toBeNull();
    expect(computeMetersPerPixel([0, 0], [100, 0], -5)).toBeNull();

    const scaledFloors = customTwoFloor.floors.map(f => ({ ...f, metersPerPixel: 0.1 }));
    const recalculated = recalculateEdgeDistances(customTwoFloor.nodes, customTwoFloor.edges, scaledFloors);
    // Same-floor entry (100,300) -> stairs-1 (300,300) = 200 px * 0.1 = 20 m
    expect(recalculated.find(e => e.id === 'e1')?.distance).toBe(20);
    // Cross-floor stairs-1 -> stairs-2 retains vertical distance 6 m
    expect(recalculated.find(e => e.id === 'e2')?.distance).toBe(6);
    expect(recalculated.find(e => e.id === 'e5')?.distance).toBe(9);
  });

  it('round-trips JSON cleanly, strips/ignores forged accessible flags, and rejects unsafe image URLs', () => {
    const json = serializePlanJson(customTwoFloor);
    expect(json).toContain('"schemaVersion": 2');
    expect(json).not.toContain('"accessible"');

    const imported = parsePlanJson(json);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.plan.nodes).toHaveLength(6);
    expect(imported.plan.edges).toHaveLength(6);

    // Forged `"accessible": true` on a steep 0.15 ramp in raw JSON must STILL derive accessible = false.
    const spoofedRaw = JSON.stringify({
      ...JSON.parse(json),
      edges: [
        {
          id: 'steep',
          from: 'entry',
          to: 'lift-1',
          distance: 10,
          hasStairs: false,
          slope: 0.15,
          clearWidth: 1.5,
          doorType: 'none',
          elevator: false,
          surface: 'non-slip',
          accessible: true,
        },
      ],
    });
    const spoofed = parsePlanJson(spoofedRaw);
    expect(spoofed.ok).toBe(true);
    if (spoofed.ok) {
      const g = buildEditableFacilityGraph(spoofed.plan);
      expect(g.edges[0].accessible).toBe(false);
    }

    // Rejects unsafe external/script image sources and invalid JSON.
    expect(parsePlanJson('{not-json').ok).toBe(false);
    const badImg = parsePlanJson(
      JSON.stringify({
        ...JSON.parse(json),
        floors: [{ id: 0, name: '1F', short: '1F', image: 'javascript:alert(1)', width: 100, height: 100 }],
      }),
    );
    expect(badImg.ok).toBe(false);
  });

  it('validates and previews shortest vs. step-free divergence on an edited custom plan', () => {
    const graph = buildEditableFacilityGraph(customTwoFloor);
    expect(validateFacilityGraph(graph).valid).toBe(true);

    const shortest = routeFinder(graph, 'entry', 'clinic', 'shortest');
    const stepFree = routeFinder(graph, 'entry', 'clinic', 'step-free');
    expect(shortest.status).toBe('found');
    expect(shortest.distance).toBe(36);
    expect(stepFree.status).toBe('found');
    expect(stepFree.distance).toBe(39);
    expect(stepFree.avoidedFeatures).toEqual(['1 staircase']);

    const stored = toStoredBuildingRecord(customTwoFloor);
    expect(stored.v2Plan?.schemaVersion).toBe(2);
    expect(stored.graph.edges.find(e => e.id === 'e2')?.accessible).toBe(false);
    expect(stored.graph.edges.find(e => e.id === 'e5')?.accessible).toBe(true);
  });

  it('renders FloorPlanEditor cleanly in empty and loaded states', async () => {
    const emptyHtml = renderToStaticMarkup(React.createElement(FloorPlanEditor, {}));
    expect(emptyHtml).toContain('Start building an accessible floor plan');
    expect(emptyHtml).toContain('Upload floor image');
    expect(emptyHtml).toContain('Load Civic Center copy');
    expect(emptyHtml).toContain('Import JSON');
    expect(emptyHtml).toContain('Export JSON');

    const civic = await loadSamplePlan('civic');
    const editableCivic = editableFromLoadedPlan(civic, true);
    const loadedHtml = renderToStaticMarkup(React.createElement(FloorPlanEditor, { initialPlan: editableCivic }));
    expect(loadedHtml).toContain('Civic Center (Custom Copy)');
    expect(loadedHtml).toContain('Calibrate');
    expect(loadedHtml).toContain('Validate');
    expect(loadedHtml).toContain('Preview');
    expect(loadedHtml).toContain('Scale: 20.0 px/m');
  });
});
