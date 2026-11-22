import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { App } from '../src/App';
import { HotelMap, pickMenuClasses } from '../src/HotelMap';
import { FloorPlanStudio } from '../src/FloorPlanStudio';
import { LocationPicker, nextListScrollTop, normalizeWheelDelta } from '../src/LocationPicker';
import { initialSetupStage, setupReadiness } from '../src/setupFlow';
import { ALL_BUILT_IN_SAMPLES, BuildingContext, isBuiltInSample, resolveBuiltInSample, sampleBuilding, mallBuilding, campusBuilding, type Building } from '../src/buildings';
import { NODE_CATEGORIES, type RouteResult } from '../src/types';
import { Workspace, SystemLoader, formatDocumentTitle } from '../src/Workspace';
import { ResearchView, buildResearchExport } from '../src/ResearchView';
import { StartPointSheet } from '../src/StaffTools';
import { parseTheme, resolveTheme, THEME_STORAGE_KEY } from '../src/theme';

const building:Building={id:'office',name:'Civic Center',status:'ready',updatedAt:'2026-10-14T00:00:00.000Z',floors:[{id:7,name:'East wing',short:'E',description:'Uploaded floor plan',image:'data:image/png;base64,fixture',width:900,height:300,metersPerPixel:.1}],graph:{nodes:[{id:'a',name:'Main entry',floor:7,x:50,y:50,facility:true,category:'entrance'},{id:'b',name:'Service desk',floor:7,x:150,y:50,facility:true,category:'reception'}],edges:[{id:'ab',from:'a',to:'b',kind:'corridor',distance:10,accessible:true,traversable:true,reviewed:true}]}};
test('default Civic Center sample renders 1200x1000 metric floor plan, Project AKAY brand and dynamic hero',()=>{
  const html=renderToStaticMarkup(createElement(App));
  assert.ok(html.includes('Project AKAY'));
  assert.ok(html.includes('Navigate Civic Center, step-free or shortest path.'));
  assert.ok(html.includes('Dijkstra'));
  assert.ok(html.includes('Main entrance'));
  assert.ok(html.includes('Public library'));
  assert.ok(html.includes('Souvenir shop'));
  assert.ok(html.includes('viewBox="0 0 1200 1000"'));
  assert.ok(html.includes('cta-arrow-badge'));
  assert.ok(!html.includes('demo-label')&&!html.includes('picker-selected-floor-tag'));
  assert.ok(!html.includes('Restaurant')&&!html.includes('Suite 201'));
});
test('guest UI renders supplied establishment, image dimensions and graph without sample destinations',()=>{
  const html=renderToStaticMarkup(createElement(BuildingContext.Provider,{value:building},createElement(App)));
  assert.ok(html.includes('Civic Center'));assert.ok(html.includes('Service desk'));
  assert.ok(html.includes('viewBox="0 0 900 300"'));assert.ok(html.includes('50,50 150,50'));
  assert.ok(!html.includes('Linden Hotel'));assert.ok(!html.includes('Suite 201'));
  for(const target of ['floor-map','route-directions']) {
    assert.ok(html.includes(`href="#${target}"`));
    assert.ok(html.includes(`id="${target}" tabindex="-1"`));
  }
});
test('an inaccessible custom connection is not rendered as a successful accessible route',()=>{
  const standardOnly={...building,graph:{...building.graph,edges:building.graph.edges.map(e=>({...e,accessible:false}))}};
  const html=renderToStaticMarkup(createElement(BuildingContext.Provider,{value:standardOnly},createElement(App)));
  assert.ok(html.includes('No accessible route available'));assert.ok(html.includes('some connections are not marked accessible'));
  assert.ok(!html.includes('class="selected-path"'));
  assert.ok(!html.includes('aria-label="Route shortcuts"'));
  assert.ok(!html.includes('id="route-directions"'));
});
test('map-check step exposes correction and calibration without competing upload or AI setup forms',()=>{
  const html=renderToStaticMarkup(createElement(FloorPlanStudio,{initial:{...building,status:'draft'},onSaved:()=>{},onUse:()=>{},onSaving:()=>{}}));
  for(const label of ['Mark two known points','Edit with coordinates','Continue to access review','Path corrections &amp; advanced tools'])assert.ok(html.includes(label),label);
  for(const label of ['aria-label="Upload floor plan"','Staff scan code','Scan with AI','Open visitor navigation','Confirm step-free access'])assert.ok(!html.includes(label),label);
});

test('a removed location leaves a recoverable selection instead of crashing the picker',()=>{
  const html=renderToStaticMarkup(createElement(BuildingContext.Provider,{value:building},
    createElement(LocationPicker,{label:'Destination',value:'removed-node',invalid:true,onChange:()=>{}})));
  assert.ok(html.includes('Choose a location'));
  assert.ok(html.includes('aria-invalid="true"'));
});

test('review screen keeps activation blocked until every connection is reviewed',()=>{
  const draft:Building={...building,status:'draft',graph:{...building.graph,edges:building.graph.edges.map(e=>({...e,reviewed:false}))}};
  const html=renderToStaticMarkup(createElement(FloorPlanStudio,{initial:{...draft,status:'ready'},onSaved:()=>{},onUse:()=>{},onSaving:()=>{}}));
  assert.ok(html.includes('1 connections still need review'));
  assert.ok(html.includes('Review every connection'));
  assert.match(html,/<button class="primary-button" disabled="">Open visitor navigation/);
  assert.ok(html.includes('Confirm step-free access'));
});

test('an empty establishment starts with upload guidance and no completion claim',()=>{
  const empty:Building={...building,status:'draft',floors:[],graph:{nodes:[],edges:[]}};
  const html=renderToStaticMarkup(createElement(FloorPlanStudio,{initial:empty,onSaved:()=>{},onUse:()=>{},onSaving:()=>{}}));
  assert.ok(html.includes('Start with your place.'));
  assert.ok(html.includes('aria-label="Upload floor plan"'));
  assert.match(html,/<button class="primary-button" disabled="">Continue to paths/);
  for(const label of ['Staff scan code','Mark two known points','Confirm step-free access','editor-toolbar','Open visitor navigation'])assert.ok(!html.includes(label),label);
});

test('scan step provides consent and no-key alternative without exposing editing or access review',()=>{
  const initial:Building={...building,status:'draft',graph:{nodes:[],edges:[]}};
  const html=renderToStaticMarkup(createElement(FloorPlanStudio,{initial,onSaved:()=>{},onUse:()=>{},onSaving:()=>{}}));
  for(const label of ['Staff scan code','Send this floor image to Google','Local scan','Draw paths myself instead'])assert.ok(html.includes(label),label);
  assert.match(html,/<button class="primary-button scan-button"[^>]*disabled=""/);
  assert.ok(!html.includes('Mark two known points'));
  assert.ok(!html.includes('Confirm step-free access'));
});

test('setup readiness requires named floors, paths, scale on every floor and destinations',()=>{
  const draft:Building={...building,status:'draft'};
  assert.equal(initialSetupStage({...draft,name:''}),0);
  assert.equal(initialSetupStage({...draft,graph:{nodes:[],edges:[]}}),1);
  assert.equal(initialSetupStage(draft),2);
  assert.equal(initialSetupStage(building),3);
  assert.equal(setupReadiness(draft).canReview,true);
  assert.equal(setupReadiness({...draft,floors:[...draft.floors,{...draft.floors[0],id:8,name:'Upper floor',metersPerPixel:undefined}]}).canReview,false);
  assert.equal(setupReadiness({...draft,graph:{...draft.graph,nodes:draft.graph.nodes.map(n=>({...n,facility:false}))}}).canReview,false);
  assert.equal(setupReadiness({...draft,floors:draft.floors.map(f=>({...f,name:''}))}).canReview,false);
});

test('rejected draft connections are explained and inspectable without drawing misleading wall-crossing lines',()=>{
  const initial:Building={...building,status:'draft',graph:{...building.graph,edges:building.graph.edges.map(e=>({...e,reviewed:false,traversable:false}))}};
  const html=renderToStaticMarkup(createElement(FloorPlanStudio,{initial,onSaved:()=>{},onUse:()=>{},onSaving:()=>{}}));
  assert.ok(html.includes('Trace draft paths around walls'));
  assert.ok(html.includes('Show rejected connections (1)'));
  assert.ok(html.includes('connections are blocked, not usable paths'));
  assert.ok(html.includes('Main entry → Service desk'),'rejected edge stays available in the inspector');
  assert.ok(!html.includes('class="editor-edge blocked'));
});


test('Project AKAY workspace and preloader present general multi-establishment chrome without Civic-only loader floors', () => {
  const loaderHtml = renderToStaticMarkup(createElement(SystemLoader, { buildingName: '', exiting: false, onSkip: () => {} }));
  assert.ok(loaderHtml.includes('Project AKAY'));
  assert.ok(loaderHtml.includes('Accessibility-Aware Indoor Facility Finder'));
  assert.ok(loaderHtml.includes('Dijkstra Shortest Path'));
  assert.ok(!loaderHtml.includes('Rescue &amp; fire truck bays'));

  const workspaceHtml = renderToStaticMarkup(createElement(Workspace));
  assert.ok(workspaceHtml.includes('Project AKAY'));
  assert.ok(workspaceHtml.includes('optgroup label="Built-in samples"'));
  assert.ok(workspaceHtml.includes('aria-label="New establishment"'));
});


test('guest UI adapts hero dynamically for arbitrary establishments and falls back cleanly on blank names', () => {
  const custom: Building = { ...building, name: 'St. Luke Medical Pavilion' };
  const customHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: custom }, createElement(App)));
  assert.ok(customHtml.includes('Project AKAY'));
  assert.ok(customHtml.includes('Navigate St. Luke Medical Pavilion, step-free or shortest path.'));
  assert.ok(!customHtml.includes('Civic Center'));

  const unnamed: Building = { ...building, name: '   ' };
  const unnamedHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: unnamed }, createElement(App)));
  assert.ok(unnamedHtml.includes('Navigate this establishment, step-free or shortest path.'));
});


test('ResearchView labels samples generically and exports Project AKAY metadata for the active facility', () => {
  const campusSample: Building = { ...building, id: 'multi-building-campus', name: 'Multi-Building Campus (BP 344)', sample: true };
  const sampleHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: campusSample },
    createElement(ResearchView, { routes: null, onBack: () => {} })));
  assert.ok(sampleHtml.includes('Project AKAY'));
  assert.ok(sampleHtml.includes('built-in sample establishment'));
  assert.ok(!sampleHtml.includes('sample civic facility'));

  const exported = buildResearchExport('Multi-Building Campus (BP 344)', []);
  assert.equal(exported.filename, 'project-akay-routing-results.json');
  assert.equal(exported.payload.system, 'Project AKAY — Accessibility-Aware Indoor Facility Finder System Using Dijkstra’s Algorithm');
  assert.equal(exported.payload.facility, 'Multi-Building Campus (BP 344)');
  assert.equal(exported.payload.benchmarkSample, 'Civic Center');
});

test('document title helper trims whitespace-only establishment names to Project AKAY fallback', () => {
  assert.equal(formatDocumentTitle(''), 'New establishment · Project AKAY');
  assert.equal(formatDocumentTitle('   '), 'New establishment · Project AKAY');
  assert.equal(formatDocumentTitle('North Wing'), 'North Wing · Project AKAY');
});

test('map renders compact label markup, edge alignment classes and Labels toggle off by default in guest view', () => {
  const edgeBuilding: Building = {
    ...building,
    floors: [{ ...building.floors[0], width: 1000, height: 500 }],
    graph: {
      nodes: [
        { id: 'north', name: 'North Gate', floor: 7, x: 50, y: 25, facility: true, category: 'entrance' },
        { id: 'east', name: 'East Gate', floor: 7, x: 950, y: 250, facility: true, category: 'entrance' },
      ],
      edges: [{ id: 'ne', from: 'north', to: 'east', kind: 'corridor', distance: 10, accessible: true, traversable: true, reviewed: true }],
    },
  };
  const guestHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: edgeBuilding },
    createElement(HotelMap, { floor: 7, onFloor: () => {}, route: null, alternative: null, onDestination: () => {} })));
  assert.ok(guestHtml.includes('class="labels-toggle"'));
  assert.ok(guestHtml.includes('aria-pressed="false"'));
  assert.ok(!guestHtml.includes('show-all-labels'));
  assert.ok(guestHtml.includes('class="map-label-text">North Gate</span>'));
  assert.ok(guestHtml.includes('flip-below'));
  assert.ok(guestHtml.includes('align-left'));
  assert.ok(guestHtml.includes('align-right'));

  const researchHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: edgeBuilding },
    createElement(HotelMap, { floor: 7, onFloor: () => {}, route: null, alternative: null, onDestination: () => {}, research: true })));
  assert.ok(!researchHtml.includes('labels-toggle'));
  assert.ok(!researchHtml.includes('class="map-label '));
});

test('nearby start and destination endpoints separate horizontally so pills do not overlap', () => {
  const closeBuilding: Building = {
    ...building,
    floors: [{ ...building.floors[0], width: 1000, height: 600 }],
    graph: {
      nodes: [
        { id: 's', name: 'Scenic Glass Elevator', floor: 7, x: 460, y: 300, labelX: 460, labelY: 280, facility: true, category: 'elevator' },
        { id: 'e', name: 'Criss-Cross Escalator Bank', floor: 7, x: 400, y: 280, labelX: 400, labelY: 260, facility: true, category: 'stairs' },
      ],
      edges: [{ id: 'se', from: 's', to: 'e', kind: 'corridor', distance: 6, accessible: true, traversable: true, reviewed: true }],
    },
  };
  const html = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: closeBuilding },
    createElement(HotelMap, {
      floor: 7,
      onFloor: () => {},
      route: { status: 'found', mode: 'accessible', nodeIds: ['s', 'e'], edgeIds: ['se'], distance: 6, computationMs: 0, visitedNodes: 2 },
      alternative: null,
      onDestination: () => {},
    })));
  assert.match(html, /class="map-label endpoint-label is-destination-label align-right"/);
  assert.match(html, /class="map-label endpoint-label align-left"/);
});

test('border-adjacent close endpoints fall back to vertical separation instead of overlapping into each other', () => {
  const borderClose: Building = {
    ...building,
    floors: [{ ...building.floors[0], width: 1000, height: 600 }],
    graph: {
      nodes: [
        { id: 'lw', name: 'West Lift', floor: 7, x: 106, y: 260, facility: true, category: 'elevator' },
        { id: 'sw', name: 'West Stairs', floor: 7, x: 156, y: 260, facility: true, category: 'stairs' },
        { id: 'au', name: 'Audio Studio', floor: 7, x: 813, y: 200, facility: true, category: 'shop' },
        { id: 'ca', name: 'Camera Lab', floor: 7, x: 887, y: 200, facility: true, category: 'shop' },
      ],
      edges: [
        { id: 'ls', from: 'lw', to: 'sw', kind: 'corridor', distance: 5, accessible: true, traversable: true, reviewed: true },
        { id: 'ac', from: 'au', to: 'ca', kind: 'corridor', distance: 7, accessible: true, traversable: true, reviewed: true },
      ],
    },
  };
  const leftHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: borderClose },
    createElement(HotelMap, {
      floor: 7,
      onFloor: () => {},
      route: { status: 'found', mode: 'shortest', nodeIds: ['lw', 'sw'], edgeIds: ['ls'], distance: 5, computationMs: 0, visitedNodes: 2 },
      alternative: null,
      onDestination: () => {},
    })));
  assert.ok(leftHtml.includes('is-destination-label flip-below'));
  assert.ok(!leftHtml.includes('is-destination-label align-left'));

  const rightHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: borderClose },
    createElement(HotelMap, {
      floor: 7,
      onFloor: () => {},
      route: { status: 'found', mode: 'accessible', nodeIds: ['au', 'ca'], edgeIds: ['ac'], distance: 7, computationMs: 0, visitedNodes: 2 },
      alternative: null,
      onDestination: () => {},
    })));
  assert.ok(rightHtml.includes('is-destination-label flip-below'));
});

test('pickMenuClasses adds canvas-edge alignment and flip-above guards, and CSS composes label transforms cleanly', () => {
  assert.equal(pickMenuClasses({ x: 25, y: 560 }, { width: 1000, height: 600 }), 'map-pick-menu align-left flip-above');
  assert.equal(pickMenuClasses({ x: 960, y: 300 }, { width: 1000, height: 600 }), 'map-pick-menu align-right');
  assert.equal(pickMenuClasses({ x: 500, y: 300 }, { width: 1000, height: 600 }), 'map-pick-menu');

  const css = readFileSync(new URL('../src/concierge.css', import.meta.url), 'utf8');
  assert.ok(css.includes('--label-tx') && css.includes('--label-ty'));
  assert.ok(css.includes('.map-pick-menu.flip-above'));
  const scrollRule = css.match(/\.map-scroll\s*\{[^}]*\}/)?.[0] ?? '';
  assert.ok(scrollRule && !scrollRule.includes('justify-content: center'), '.map-scroll must use margin:auto instead of justify-content:center to avoid negative overflow');
  const canvasRule = css.match(/\.map-canvas\s*\{[^}]*\}/)?.[0] ?? '';
  assert.ok(canvasRule.includes('flex-shrink: 0'), '.map-canvas must set flex-shrink: 0 when zoomed inside flex .map-scroll');
});

test('NODE_CATEGORIES includes library, office, shop, parking and Workspace honors ?est deterministically', () => {
  for (const cat of ['library', 'office', 'shop', 'parking'] as const) {
    assert.ok(NODE_CATEGORIES.includes(cat));
  }
  assert.equal(resolveBuiltInSample('mall', [])?.id, mallBuilding.id);
  assert.equal(resolveBuiltInSample('mall', [mallBuilding.id]), undefined);
  assert.equal(resolveBuiltInSample('campus', [mallBuilding.id])?.id, campusBuilding.id);
});

test('ResearchView falls back to shortest connections when accessible is empty, StartPointSheet hides disconnected rooms, and ALL_BUILT_IN_SAMPLES includes sampleBuilding', () => {
  const shortestFound: RouteResult = { mode: 'shortest', status: 'found', nodeIds: ['a', 'b'], edgeIds: ['ab'], distance: 10, computationMs: 0, visitedNodes: 2 };
  const accessibleBlocked: RouteResult = { mode: 'accessible', status: 'unreachable', nodeIds: [], edgeIds: [], distance: null, computationMs: 0, visitedNodes: 1 };
  const accessibleFound: RouteResult = { mode: 'accessible', status: 'found', nodeIds: ['a', 'b'], edgeIds: ['ab'], distance: 10, computationMs: 0, visitedNodes: 2 };

  const fallbackHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: building },
    createElement(ResearchView, { routes: { shortest: shortestFound, accessible: accessibleBlocked }, mode: 'accessible', onBack: () => {} })));
  assert.ok(fallbackHtml.includes('Inspect the selected route connections (Shortest route)'));
  assert.ok(fallbackHtml.includes('<td>Main entry</td><td>Service desk</td>'));

  const explicitShortestHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: building },
    createElement(ResearchView, { routes: { shortest: shortestFound, accessible: accessibleFound }, mode: 'shortest', onBack: () => {} })));
  assert.ok(explicitShortestHtml.includes('Inspect the selected route connections (Shortest route)'));

  const qrHtml = renderToStaticMarkup(createElement(StartPointSheet, { building: sampleBuilding, onClose: () => {} }));
  assert.ok(qrHtml.includes('Main entrance'));
  assert.ok(qrHtml.includes('Public library'));
  assert.ok(!qrHtml.includes('Records room'));

  for (const b of [sampleBuilding, mallBuilding, campusBuilding]) {
    assert.ok(ALL_BUILT_IN_SAMPLES.some(s => s.id === b.id));
    assert.equal(isBuiltInSample(b.id), true);
  }
  assert.equal(isBuiltInSample('custom-building'), false);
  assert.equal(resolveBuiltInSample('sample', [])?.id, sampleBuilding.id);
});

test('theme helpers resolve light/dark defaults, Workspace exposes Dark mode toggle, and anti-FOUC + dark CSS exist', () => {
  assert.equal(THEME_STORAGE_KEY, 'project-akay-theme');
  assert.equal(parseTheme('light'), 'light');
  assert.equal(parseTheme('dark'), 'dark');
  for (const invalid of ['', 'auto', null, undefined, 123]) {
    assert.equal(parseTheme(invalid), null);
  }

  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
  assert.equal(resolveTheme('invalid', true), 'dark');

  const workspaceHtml = renderToStaticMarkup(createElement(Workspace));
  assert.ok(workspaceHtml.includes('class="workspace-theme-btn"'));
  assert.ok(workspaceHtml.includes('aria-label="Dark mode"'));
  assert.ok(workspaceHtml.includes('aria-pressed="false"'));

  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(indexHtml.includes('project-akay-theme'));
  assert.ok(indexHtml.includes('name="color-scheme" content="light dark"'));

  const themeCss = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.ok(themeCss.includes(':root[data-theme="dark"]'));
  assert.ok(themeCss.includes('color-scheme: dark'));
});

test('LocationPicker scroll helpers keep dropdown list navigation self-contained and CSS contains overscroll', () => {
  assert.equal(normalizeWheelDelta(120, 0, 240), 120);
  assert.equal(normalizeWheelDelta(3, 1, 240), 48);
  assert.equal(normalizeWheelDelta(1, 2, 240), 240);

  assert.equal(nextListScrollTop(100, 240, 150, 45), 100);
  assert.equal(nextListScrollTop(100, 240, 60, 45), 60);
  assert.equal(nextListScrollTop(100, 240, 320, 45), 125);

  const css = readFileSync(new URL('../src/concierge.css', import.meta.url), 'utf8');
  const listRule = css.match(/\.location-list\s*\{[^}]*\}/)?.[0] ?? '';
  assert.ok(listRule.includes('overflow-y: auto'));
  assert.ok(listRule.includes('overscroll-behavior: contain'));
});
