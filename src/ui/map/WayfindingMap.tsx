import { useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { ArrowsOutSimple } from '@phosphor-icons/react/dist/csr/ArrowsOutSimple';
import { FlagCheckered } from '@phosphor-icons/react/dist/csr/FlagCheckered';
import { MapPin } from '@phosphor-icons/react/dist/csr/MapPin';
import { Minus } from '@phosphor-icons/react/dist/csr/Minus';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { Tag } from '@phosphor-icons/react/dist/csr/Tag';
import { X } from '@phosphor-icons/react/dist/csr/X';
import type { LoadedPlanFloor } from '../../data/samples/registry';
import type { Edge, FacilityGraph, Node } from '../../data/types';
import type { RouteFinderResult, RouteStep } from '../../routing/index';
import { Button, IconButton } from '../components/Button';
import { FloorSwitcher, type FloorSwitcherItem } from '../components/FloorSwitcher';
import { Legend } from '../components/Legend';
import './map.css';

export interface WayfindingMapProps {
  graph: FacilityGraph;
  floors: readonly LoadedPlanFloor[];
  activeFloorId: number;
  onFloorChange: (floorId: number) => void;
  fromId: string | null;
  toId: string | null;
  activeMode: 'step-free' | 'shortest';
  stepFreeRoute: RouteFinderResult;
  shortestRoute: RouteFinderResult;
  activeStep?: RouteStep | null;
  closedEdgeIds?: ReadonlySet<string>;
  onPickStart: (nodeId: string) => void;
  onPickDestination: (nodeId: string) => void;
}

interface FloorSegment {
  key: string;
  points: string;
}

function edgeSegmentsOnFloor(
  route: RouteFinderResult,
  floorId: number,
  nodeById: ReadonlyMap<string, Node>,
  edgeById: ReadonlyMap<string, Edge>,
): FloorSegment[] {
  if (route.status !== 'found' || route.edgeIds.length === 0) return [];
  const segments: FloorSegment[] = [];
  for (let i = 0; i < route.edgeIds.length; i++) {
    const edge = edgeById.get(route.edgeIds[i]);
    const a = nodeById.get(route.path[i]);
    const b = nodeById.get(route.path[i + 1]);
    if (!edge || !a || !b) continue;
    if (a.floor !== floorId || b.floor !== floorId) continue;
    const forward = edge.from === a.id && edge.to === b.id;
    const via = edge.via ? (forward ? edge.via : [...edge.via].reverse()) : [];
    const pts = [[a.x, a.y], ...via, [b.x, b.y]].map(([x, y]) => `${x},${y}`).join(' ');
    segments.push({ key: `${edge.id}-${i}`, points: pts });
  }
  return segments;
}

export function WayfindingMap({
  graph,
  floors,
  activeFloorId,
  onFloorChange,
  fromId,
  toId,
  activeMode,
  stepFreeRoute,
  shortestRoute,
  activeStep,
  closedEdgeIds,
  onPickStart,
  onPickDestination,
}: WayfindingMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [pickedPinId, setPickedPinId] = useState<string | null>(null);

  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const dragOrigin = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinTriggerRef = useRef<HTMLButtonElement | null>(null);

  const floor = floors.find(f => f.id === activeFloorId) ?? floors[0];
  const nodeById = useMemo(() => new Map(graph.nodes.map(n => [n.id, n])), [graph.nodes]);
  const edgeById = useMemo(() => new Map(graph.edges.map(e => [e.id, e])), [graph.edges]);

  const activeRoute = activeMode === 'step-free' ? stepFreeRoute : shortestRoute;

  const routeFloors = useMemo(() => {
    const set = new Set<number>();
    if (activeRoute.status === 'found') {
      for (const id of activeRoute.path) {
        const n = nodeById.get(id);
        if (n) set.add(n.floor);
      }
    }
    return set;
  }, [activeRoute, nodeById]);

  const floorItems = useMemo<FloorSwitcherItem[]>(
    () =>
      floors.map(f => ({
        id: f.id,
        short: f.short,
        name: f.name,
        hasRoute: routeFloors.has(f.id),
      })),
    [floors, routeFloors],
  );

  // Reset pan/zoom cleanly when switching establishment or floor.
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPickedPinId(null);
  }, [graph.id, activeFloorId]);

  // Smoothly pan toward the active step when a user selects a step on this floor.
  useEffect(() => {
    if (!activeStep || !floor || activeStep.floor !== floor.id || activeStep.nodeIds.length === 0) return;
    const focusNode = nodeById.get(activeStep.nodeIds[0]);
    if (!focusNode) return;
    const normX = focusNode.x / floor.width - 0.5;
    const normY = focusNode.y / floor.height - 0.5;
    setZoom(z => Math.max(z, 1.35));
    setPan({ x: Math.round(-normX * 180), y: Math.round(-normY * 140) });
  }, [activeStep, floor, nodeById]);

  // Escape dismisses pin popover and restores focus to the pin button.
  useEffect(() => {
    if (!pickedPinId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickedPinId(null);
        pinTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickedPinId]);

  const stepFreeSegs = useMemo(
    () => (floor ? edgeSegmentsOnFloor(stepFreeRoute, floor.id, nodeById, edgeById) : []),
    [stepFreeRoute, floor, nodeById, edgeById],
  );
  const shortestSegs = useMemo(
    () => (floor ? edgeSegmentsOnFloor(shortestRoute, floor.id, nodeById, edgeById) : []),
    [shortestRoute, floor, nodeById, edgeById],
  );

  const focusSegs = useMemo<FloorSegment[]>(() => {
    if (!activeStep || !floor || activeStep.edgeIds.length === 0) return [];
    const segs: FloorSegment[] = [];
    for (const eid of activeStep.edgeIds) {
      const edge = edgeById.get(eid);
      if (!edge) continue;
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b || a.floor !== floor.id || b.floor !== floor.id) continue;
      const pts = [[a.x, a.y], ...(edge.via ?? []), [b.x, b.y]].map(([x, y]) => `${x},${y}`).join(' ');
      segs.push({ key: `focus-${eid}`, points: pts });
    }
    return segs;
  }, [activeStep, floor, edgeById, nodeById]);

  const closedSegs = useMemo<FloorSegment[]>(() => {
    if (!closedEdgeIds?.size || !floor) return [];
    const segs: FloorSegment[] = [];
    for (const eid of closedEdgeIds) {
      const edge = edgeById.get(eid);
      if (!edge) continue;
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b || a.floor !== floor.id || b.floor !== floor.id) continue;
      const pts = [[a.x, a.y], ...(edge.via ?? []), [b.x, b.y]].map(([x, y]) => `${x},${y}`).join(' ');
      segs.push({ key: `closed-${eid}`, points: pts });
    }
    return segs;
  }, [closedEdgeIds, floor, edgeById, nodeById]);

  // Declutter dense floors at 1x zoom so >= 44px pins stay usable on 375px screens.
  const visiblePins = useMemo(() => {
    if (!floor) return [];
    const all = graph.nodes.filter(n => n.facility && n.floor === floor.id);
    if (showLabels || zoom >= 1.4 || all.length <= 14) return all;
    const priorityTypes = new Set(['entrance', 'elevator', 'restroom', 'reception', 'library', 'parking']);
    return all.filter(
      n => n.id === fromId || n.id === toId || n.id === pickedPinId || priorityTypes.has(n.type),
    );
  }, [floor, graph.nodes, showLabels, zoom, fromId, toId, pickedPinId]);

  const clampZoom = (z: number) => Math.min(3, Math.max(1, Math.round(z * 100) / 100));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement | null)?.closest('button, nav, .akay-map__pin-bar')) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      const [p1, p2] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(p2.x - p1.x, p2.y - p1.y), zoom };
      dragOrigin.current = null;
    } else if (pointers.current.size === 1) {
      dragOrigin.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      setDragging(true);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      const [p1, p2] = [...pointers.current.values()];
      const curDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (pinchStart.current.dist > 10) {
        setZoom(clampZoom(pinchStart.current.zoom * (curDist / pinchStart.current.dist)));
      }
      return;
    }

    if (dragOrigin.current) {
      const dx = e.clientX - dragOrigin.current.x;
      const dy = e.clientY - dragOrigin.current.y;
      setPan({ x: dragOrigin.current.panX + dx, y: dragOrigin.current.panY + dy });
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) {
      dragOrigin.current = null;
      setDragging(false);
    }
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom(z => clampZoom(z * factor));
  };

  if (!floor) {
    return (
      <div className="akay-map" role="region" aria-label="Floor plan map">
        <div className="akay-map__viewport">
          <p className="akay-card__subtitle">No calibrated floor images found for this establishment.</p>
        </div>
      </div>
    );
  }

  const startNode = fromId ? nodeById.get(fromId) : undefined;
  const endNode = toId ? nodeById.get(toId) : undefined;
  const pickedNode = pickedPinId ? nodeById.get(pickedPinId) : undefined;
  const strokeBase = Math.max(5, Math.round(floor.width / 220));
  const haloWidth = strokeBase * 2 + 3;

  return (
    <div className="akay-map" role="region" aria-label={`Interactive floor plan map: ${floor.name}`}>
      <p className="akay-sr-only">
        Showing {floor.name} of {graph.name}.{' '}
        {activeRoute.status === 'found'
          ? `Active ${activeMode === 'step-free' ? 'step-free BP 344' : 'shortest'} route is ${activeRoute.distance} meters.`
          : 'No active route drawn.'}{' '}
        Full turn-by-turn text directions are available in the route panel.
      </p>

      {/* Top-left floating FloorSwitcher */}
      <div className="akay-map__hud-left">
        {floors.length > 1 && (
          <FloorSwitcher
            floors={floorItems}
            activeFloorId={floor.id}
            onChange={onFloorChange}
            label="Switch floor on map"
          />
        )}
      </div>

      {/* Top-right floating Zoom & Label controls (>= 44x44px) */}
      <div className="akay-map__controls" role="group" aria-label="Map zoom and label controls">
        <IconButton
          label="Zoom in map"
          icon={<Plus size={20} weight="bold" />}
          onClick={() => setZoom(z => clampZoom(z + 0.35))}
          disabled={zoom >= 3}
        />
        <IconButton
          label="Zoom out map"
          icon={<Minus size={20} weight="bold" />}
          onClick={() => setZoom(z => clampZoom(z - 0.35))}
          disabled={zoom <= 1}
        />
        <IconButton
          label="Reset map view"
          icon={<ArrowsOutSimple size={20} weight="bold" />}
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
        />
        <IconButton
          label={showLabels ? 'Hide map labels' : 'Show all map labels'}
          pressed={showLabels}
          icon={<Tag size={20} weight="bold" />}
          onClick={() => setShowLabels(v => !v)}
        />
      </div>

      {/* Interactive pan/zoom viewport */}
      <div
        className={['akay-map__viewport', dragging ? 'akay-map__viewport--panning' : ''].filter(Boolean).join(' ')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <div
          className={['akay-map__stage', dragging ? 'akay-map__stage--dragging' : ''].filter(Boolean).join(' ')}
          style={{
            aspectRatio: `${floor.width} / ${floor.height}`,
            width: 'min(100%, 960px)',
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <img
            src={floor.image}
            alt=""
            aria-hidden="true"
            className="akay-map__plan-img"
            width={floor.width}
            height={floor.height}
          />

          {/* Strictly FLAT, high-contrast, non-neumorphic SVG routes */}
          <svg
            className="akay-map__svg"
            viewBox={`0 0 ${floor.width} ${floor.height}`}
            aria-hidden="true"
          >
            {/* Closed edges */}
            {closedSegs.map(seg => (
              <g key={seg.key}>
                <polyline
                  points={seg.points}
                  fill="none"
                  stroke="var(--route-halo)"
                  strokeWidth={haloWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={seg.points}
                  fill="none"
                  stroke="var(--route-closed)"
                  strokeWidth={strokeBase}
                  strokeDasharray="4 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}

            {/* Secondary comparison route rendered first so active route stays crisp on top */}
            {(activeMode === 'step-free' ? shortestSegs : stepFreeSegs).map(seg => (
              <g key={`alt-${seg.key}`} opacity={0.78}>
                <polyline
                  data-route-layer="halo"
                  points={seg.points}
                  fill="none"
                  stroke="var(--route-halo)"
                  strokeWidth={haloWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  data-route-layer={activeMode === 'step-free' ? 'shortest' : 'step-free'}
                  points={seg.points}
                  fill="none"
                  stroke={activeMode === 'step-free' ? 'var(--route-shortest)' : 'var(--route-stepfree)'}
                  strokeWidth={strokeBase}
                  strokeDasharray={activeMode === 'step-free' ? '12 9' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}

            {/* Primary active route */}
            <g className="akay-map__route-active">
              {(activeMode === 'step-free' ? stepFreeSegs : shortestSegs).map(seg => (
                <g key={`pri-${seg.key}`}>
                  <polyline
                    data-route-layer="halo"
                    points={seg.points}
                    fill="none"
                    stroke="var(--route-halo)"
                    strokeWidth={haloWidth + 2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    data-route-layer={activeMode === 'step-free' ? 'step-free' : 'shortest'}
                    points={seg.points}
                    fill="none"
                    stroke={activeMode === 'step-free' ? 'var(--route-stepfree)' : 'var(--route-shortest)'}
                    strokeWidth={strokeBase + 1.5}
                    strokeDasharray={activeMode === 'step-free' ? undefined : '12 9'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}
            </g>

            {/* Active turn-by-turn step highlight */}
            {focusSegs.map(seg => (
              <polyline
                key={seg.key}
                points={seg.points}
                fill="none"
                stroke="var(--route-focus)"
                strokeWidth={strokeBase + 3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* Start / Destination high-contrast halos */}
            {startNode && startNode.floor === floor.id && (
              <circle
                cx={startNode.x}
                cy={startNode.y}
                r={strokeBase * 2.1}
                fill="var(--route-stepfree)"
                stroke="var(--route-halo)"
                strokeWidth={4}
              />
            )}
            {endNode && endNode.floor === floor.id && (
              <circle
                cx={endNode.x}
                cy={endNode.y}
                r={strokeBase * 2.1}
                fill="var(--route-focus)"
                stroke="var(--route-halo)"
                strokeWidth={4}
              />
            )}
          </svg>

          {/* Semantic keyboard-focusable >= 44x44px pins */}
          <div className="akay-map__pins">
            {visiblePins.map(pin => {
              const isStart = pin.id === fromId;
              const isEnd = pin.id === toId;
              const isPicked = pin.id === pickedPinId;
              return (
                <button
                  key={pin.id}
                  type="button"
                  className={[
                    'akay-map__pin',
                    isStart ? 'akay-map__pin--start' : '',
                    isEnd ? 'akay-map__pin--end' : '',
                    isPicked ? 'akay-map__pin--selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    left: `${(pin.x / floor.width) * 100}%`,
                    top: `${(pin.y / floor.height) * 100}%`,
                  }}
                  aria-label={`${pin.label} (${floor.short})${isStart ? ', current start' : ''}${isEnd ? ', current destination' : ''}`}
                  aria-pressed={isPicked}
                  onClick={e => {
                    pinTriggerRef.current = e.currentTarget;
                    setPickedPinId(cur => (cur === pin.id ? null : pin.id));
                  }}
                >
                  <span className="akay-map__pin-dot" aria-hidden="true">
                    {isStart ? 'Start' : isEnd ? 'Goal' : <MapPin size={14} weight="fill" />}
                  </span>
                  {(showLabels || isStart || isEnd || isPicked) && (
                    <span className="akay-map__pin-label">{pin.label}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop legend dock (mobile shows Legend inside the bottom sheet) */}
      {!pickedNode && (
        <div className="akay-map__legend-dock">
          <Legend showClosed={!!closedEdgeIds?.size} showActiveStep={focusSegs.length > 0} />
        </div>
      )}

      {/* Accessible pin action bar (Escape returns focus to pin) */}
      {pickedNode && (
        <div className="akay-map__pin-bar" role="region" aria-label={`Actions for ${pickedNode.label}`}>
          <span className="akay-map__pin-bar-title">
            {pickedNode.label} · {floor.short}
          </span>
          <div className="akay-map__pin-bar-actions">
            <Button
              icon={<MapPin size={18} weight="bold" />}
              onClick={() => {
                onPickStart(pickedNode.id);
                setPickedPinId(null);
                pinTriggerRef.current?.focus();
              }}
            >
              Set start
            </Button>
            <Button
              variant="primary"
              icon={<FlagCheckered size={18} weight="bold" />}
              onClick={() => {
                onPickDestination(pickedNode.id);
                setPickedPinId(null);
                pinTriggerRef.current?.focus();
              }}
            >
              Set destination
            </Button>
            <IconButton
              label="Close location actions"
              icon={<X size={18} weight="bold" />}
              onClick={() => {
                setPickedPinId(null);
                pinTriggerRef.current?.focus();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
