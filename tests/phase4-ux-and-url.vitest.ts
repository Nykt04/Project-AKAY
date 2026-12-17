import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SAMPLE_REGISTRY, loadSamplePlan, resolveSampleSlug } from '../src/data/samples/registry';
import { routeFinder } from '../src/routing/index';
import { buildWayfindingQuery, parseWayfindingUrl } from '../src/state/urlSync';
import { AkayApp } from '../src/ui/guest/AkayApp';

describe('Phase 4: URL state sync and backward-compatible deep links', () => {
  it('parses canonical and legacy deep links without data loss', () => {
    const legacy = parseWayfindingUrl('?from=main-entrance&to=library');
    expect(legacy.warnings).toEqual([]);
    expect(legacy.state).toEqual({
      from: 'main-entrance',
      to: 'library',
      mode: 'stepfree',
      floor: null,
      plan: 'civic',
      theme: null,
      view: 'guest',
    });

    const legacyMall = parseWayfindingUrl('?est=mall&mode=accessible&floor=2');
    expect(legacyMall.warnings).toEqual([]);
    expect(legacyMall.state.plan).toBe('mall');
    expect(legacyMall.state.mode).toBe('stepfree');
    expect(legacyMall.state.floor).toBe(2);

    const campusShortest = parseWayfindingUrl('?plan=campus&from=campus-pwd-parking&to=b2-computer-lab&mode=shortest&floor=1&theme=high-contrast');
    expect(campusShortest.warnings).toEqual([]);
    expect(campusShortest.state.plan).toBe('campus');
    expect(campusShortest.state.mode).toBe('shortest');
    expect(campusShortest.state.theme).toBe('high-contrast');

    const rebuilt = buildWayfindingQuery(campusShortest.state);
    expect(rebuilt).toContain('plan=campus');
    expect(rebuilt).toContain('from=campus-pwd-parking');
    expect(rebuilt).toContain('to=b2-computer-lab');
    expect(rebuilt).toContain('mode=shortest');
    expect(rebuilt).toContain('floor=1');
  });

  it('reports clear warnings for invalid query parameters instead of throwing', () => {
    const bad = parseWayfindingUrl('?mode=teleport&floor=banana&theme=neon');
    expect(bad.state.mode).toBe('stepfree');
    expect(bad.state.floor).toBeNull();
    expect(bad.state.theme).toBeNull();
    expect(bad.warnings.length).toBe(3);
  });

  it('resolves sample aliases cleanly', () => {
    expect(resolveSampleSlug('linden-sample')).toBe('civic');
    expect(resolveSampleSlug('grand-mall')).toBe('mall');
    expect(resolveSampleSlug('multi-building-campus-bp344')).toBe('campus');
    expect(resolveSampleSlug('custom-id-123')).toBeNull();
  });
});

describe('Phase 4: Mobile-first AkayApp screens and edge states', () => {
  it('renders Civic Center route comparison, flat SVG routes, turn-by-turn steps, and unique IDs', async () => {
    const civic = await loadSamplePlan('civic');
    const html = renderToStaticMarkup(
      React.createElement(AkayApp, {
        initialPlan: civic,
        initialSearch: '?from=main-entrance&to=library&mode=stepfree&floor=0&plan=civic',
      }),
    );

    expect(html).toContain('Project AKAY');
    expect(html).toContain('Step-free (BP 344)');
    expect(html).toContain('Shortest route');
    expect(html).toContain('91.5 m');
    expect(html).toContain('63 m');
    expect(html).toContain('Avoids 2 staircases');
    expect(html).toContain('Turn-by-turn directions');
    expect(html).toContain('Share route link');
    expect(html).toContain('stroke-dasharray="12 9"');

    // Verify no duplicate element IDs between mobile sheet and desktop panel.
    expect(html.match(/id="akay-from-input"/g)?.length).toBe(1);
    expect(html.match(/id="route-controls"/g)?.length).toBe(1);
  });

  it('renders unsupported draft floor plan recovery edge state cleanly', async () => {
    const civic = await loadSamplePlan('civic');
    const draftPlan = { ...civic, sample: false, status: 'draft' as const };
    const html = renderToStaticMarkup(
      React.createElement(AkayApp, {
        initialPlan: draftPlan,
        initialSearch: '?plan=custom-draft',
      }),
    );

    expect(html).toContain('Floor plan needs calibration');
    expect(html).toContain('Open Floor Plan Editor');
    expect(html).toContain('Switch to Civic Center');
  });

  it('verifies every SAMPLE_REGISTRY defaultFrom, defaultTo, and popularId routes cleanly in both modes', async () => {
    for (const entry of SAMPLE_REGISTRY) {
      const loaded = await loadSamplePlan(entry.slug);
      const nodeIds = new Set(loaded.graph.nodes.map(n => n.id));
      expect(nodeIds.has(loaded.defaultFrom), `${entry.slug} defaultFrom ${loaded.defaultFrom}`).toBe(true);
      expect(nodeIds.has(loaded.defaultTo), `${entry.slug} defaultTo ${loaded.defaultTo}`).toBe(true);
      expect(routeFinder(loaded.graph, loaded.defaultFrom, loaded.defaultTo, 'step-free').status).toBe('found');
      expect(routeFinder(loaded.graph, loaded.defaultFrom, loaded.defaultTo, 'shortest').status).toBe('found');
      for (const pop of loaded.popularIds) {
        expect(nodeIds.has(pop), `${entry.slug} popularId ${pop}`).toBe(true);
        expect(routeFinder(loaded.graph, loaded.defaultFrom, pop, 'step-free').status).toBe('found');
      }
    }
  });
});
