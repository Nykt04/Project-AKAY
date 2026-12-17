import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '../themes/tokens.css';
import '../themes/components.css';
import './editor.css';

import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { CircleHalf } from '@phosphor-icons/react/dist/csr/CircleHalf';
import { Cursor } from '@phosphor-icons/react/dist/csr/Cursor';
import { DownloadSimple } from '@phosphor-icons/react/dist/csr/DownloadSimple';
import { FloppyDisk } from '@phosphor-icons/react/dist/csr/FloppyDisk';
import { GitBranch } from '@phosphor-icons/react/dist/csr/GitBranch';
import { MapPinPlus } from '@phosphor-icons/react/dist/csr/MapPinPlus';
import { Moon } from '@phosphor-icons/react/dist/csr/Moon';
import { NavigationArrow } from '@phosphor-icons/react/dist/csr/NavigationArrow';
import { Path } from '@phosphor-icons/react/dist/csr/Path';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { Ruler } from '@phosphor-icons/react/dist/csr/Ruler';
import { Sun } from '@phosphor-icons/react/dist/csr/Sun';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { Warning } from '@phosphor-icons/react/dist/csr/Warning';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';

import {
  buildEditableFacilityGraph,
  computeMetersPerPixel,
  editableFromLoadedPlan,
  parsePlanJson,
  recalculateEdgeDistances,
  saveEditablePlan,
  serializePlanJson,
  type EditablePlan,
} from '../../data/editorStorage';
import { evaluateEdgeCompliance } from '../../data/bp344Config';
import {
  loadCustomPlans,
  loadSamplePlan,
  resolveSampleSlug,
} from '../../data/samples/registry';
import {
  DOOR_TYPES,
  NODE_TYPES,
  SURFACE_TYPES,
  type DoorType,
  type EdgeInput,
  type Node,
  type NodeType,
  type SurfaceType,
} from '../../data/types';
import { routeFinder, validateFacilityGraph } from '../../routing/index';
import type { AkayTheme } from '../themes/palette';
import { applyAkayTheme, readInitialAkayTheme } from '../themes/themeController';
import {
  Button,
  Card,
  FloorSwitcher,
  IconButton,
  Legend,
  RouteCard,
  SegmentedToggle,
  StepList,
  Toast,
} from '../components/index';

type EditorTool = 'select' | 'add-node' | 'connect' | 'calibrate' | 'preview';
type InspectorTab = 'inspect' | 'validate' | 'preview';

const THEME_CYCLE: readonly AkayTheme[] = ['light', 'dark', 'high-contrast'];

function blankEditablePlan(): EditablePlan {
  return {
    id: `custom-${Date.now().toString(36)}`,
    name: 'Untitled Facility',
    updatedAt: new Date().toISOString(),
    status: 'draft',
    floors: [],
    nodes: [],
    edges: [],
  };
}

export interface FloorPlanEditorProps {
  initialPlan?: EditablePlan;
}

export function FloorPlanEditor({ initialPlan }: FloorPlanEditorProps) {
  const [theme, setTheme] = useState<AkayTheme>(readInitialAkayTheme);
  const [plan, setPlan] = useState<EditablePlan>(() => initialPlan ?? blankEditablePlan());
  const [activeFloorId, setActiveFloorId] = useState<number>(() => initialPlan?.floors[0]?.id ?? 0);
  const [tool, setTool] = useState<EditorTool>('select');
  const [tab, setTab] = useState<InspectorTab>('inspect');

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);

  // 2-point scale calibration state
  const [calP1, setCalP1] = useState<[number, number] | null>(null);
  const [calP2, setCalP2] = useState<[number, number] | null>(null);
  const [calMeters, setCalMeters] = useState<string>('10');

  // Dual-route preview state
  const [previewFrom, setPreviewFrom] = useState<string>('');
  const [previewTo, setPreviewTo] = useState<string>('');
  const [previewMode, setPreviewMode] = useState<'step-free' | 'shortest'>('step-free');

  const [toast, setToast] = useState<{ tone: 'info' | 'success' | 'warning' | 'danger'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    applyAkayTheme(theme, true);
    document.title = `${plan.name || 'Floor Plan Editor'} · Editor · Project AKAY`;
  }, [theme, plan.name]);

  // If ?est=<id> or ?plan=<id> is in URL on mount, load that saved custom or sample template.
  useEffect(() => {
    if (initialPlan || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get('plan') ?? params.get('est');
    if (!targetId) return;

    let cancelled = false;
    (async () => {
      const sampleSlug = resolveSampleSlug(targetId);
      if (sampleSlug) {
        const sample = await loadSamplePlan(sampleSlug);
        if (!cancelled) {
          const editable = editableFromLoadedPlan(sample, true);
          setPlan(editable);
          setActiveFloorId(editable.floors[0]?.id ?? 0);
          setPreviewFrom(sample.defaultFrom);
          setPreviewTo(sample.defaultTo);
        }
        return;
      }
      const locals = await loadCustomPlans();
      const match = locals.find(c => c.id === targetId || c.slug === targetId);
      if (match && !cancelled) {
        const editable = editableFromLoadedPlan(match, false);
        setPlan(editable);
        setActiveFloorId(editable.floors[0]?.id ?? 0);
        setPreviewFrom(match.defaultFrom);
        setPreviewTo(match.defaultTo);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialPlan]);

  const resolvedGraph = useMemo(() => buildEditableFacilityGraph(plan), [plan]);
  const validation = useMemo(() => validateFacilityGraph(resolvedGraph), [resolvedGraph]);
  const activeFloor = plan.floors.find(f => f.id === activeFloorId) ?? plan.floors[0] ?? null;

  const nodeById = useMemo(() => new Map(resolvedGraph.nodes.map(n => [n.id, n])), [resolvedGraph.nodes]);
  const edgeById = useMemo(() => new Map(resolvedGraph.edges.map(e => [e.id, e])), [resolvedGraph.edges]);

  const selectedNode = selectedNodeId ? plan.nodes.find(n => n.id === selectedNodeId) ?? null : null;
  const selectedEdge = selectedEdgeId ? plan.edges.find(e => (e.id ?? `${e.from}--${e.to}`) === selectedEdgeId) ?? null : null;
  const selectedEdgeCompliance = useMemo(
    () => (selectedEdge ? evaluateEdgeCompliance(selectedEdge) : null),
    [selectedEdge],
  );

  // Auto-populate preview endpoints when nodes exist.
  useEffect(() => {
    if (!previewFrom && plan.nodes.length >= 1) setPreviewFrom(plan.nodes[0].id);
    if (!previewTo && plan.nodes.length >= 2) setPreviewTo(plan.nodes[plan.nodes.length - 1].id);
  }, [plan.nodes, previewFrom, previewTo]);

  const previewStepFree = useMemo(
    () => (previewFrom && previewTo ? routeFinder(resolvedGraph, previewFrom, previewTo, 'step-free') : null),
    [resolvedGraph, previewFrom, previewTo],
  );
  const previewShortest = useMemo(
    () => (previewFrom && previewTo ? routeFinder(resolvedGraph, previewFrom, previewTo, 'shortest') : null),
    [resolvedGraph, previewFrom, previewTo],
  );

  const handleLoadTemplate = useCallback(async (slug: 'civic' | 'mall' | 'campus') => {
    const loaded = await loadSamplePlan(slug);
    const editable = editableFromLoadedPlan(loaded, true);
    setPlan(editable);
    setActiveFloorId(editable.floors[0]?.id ?? 0);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setPreviewFrom(loaded.defaultFrom);
    setPreviewTo(loaded.defaultTo);
    setToast({ tone: 'success', text: `Loaded editable copy of ${loaded.name}.` });
  }, []);

  const handleUploadFloorImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) {
      setToast({ tone: 'danger', text: 'Upload a PNG, JPG, WebP, or SVG floor plan image.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const img = new Image();
      img.onload = () => {
        const width = img.naturalWidth || 1200;
        const height = img.naturalHeight || 800;
        setPlan(prev => {
          const existing = prev.floors.find(f => f.id === activeFloorId);
          if (existing) {
            return {
              ...prev,
              floors: prev.floors.map(f =>
                f.id === activeFloorId ? { ...f, image: dataUrl, width, height } : f,
              ),
            };
          }
          const nextId = prev.floors.length;
          setActiveFloorId(nextId);
          return {
            ...prev,
            floors: [
              ...prev.floors,
              {
                id: nextId,
                name: `${nextId + 1}F Floor`,
                short: `${nextId + 1}F`,
                description: file.name,
                image: dataUrl,
                width,
                height,
              },
            ],
          };
        });
        setToast({ tone: 'success', text: `Uploaded ${file.name} (${width}×${height}px). Now calibrate scale.` });
      };
      img.onerror = () => setToast({ tone: 'danger', text: 'Could not read image dimensions.' });
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleAddFloor = () => {
    const nextId = plan.floors.length > 0 ? Math.max(...plan.floors.map(f => f.id)) + 1 : 0;
    const base = activeFloor;
    const placeholderSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800"><rect width="1200" height="800" fill="#F8FAFC"/><rect x="40" y="40" width="1120" height="720" fill="#FFFFFF" stroke="#64748B" stroke-width="3" stroke-dasharray="10 8"/><text x="600" y="400" text-anchor="middle" font-family="system-ui" font-size="24" fill="#334155">Floor ${nextId + 1} Blueprint — Upload image or place nodes directly</text></svg>`,
    )}`;
    setPlan(prev => ({
      ...prev,
      floors: [
        ...prev.floors,
        {
          id: nextId,
          name: `Floor ${nextId + 1}`,
          short: `${nextId + 1}F`,
          description: '',
          image: placeholderSvg,
          width: base?.width ?? 1200,
          height: base?.height ?? 800,
          metersPerPixel: base?.metersPerPixel ?? 0.05,
        },
      ],
    }));
    setActiveFloorId(nextId);
    setToast({ tone: 'info', text: `Added Floor ${nextId + 1}. Upload a floor image or add nodes.` });
  };

  const handleStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!activeFloor || !stageRef.current) return;
    if ((e.target as HTMLElement).closest('button')) return;

    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.round(((e.clientX - rect.left) / rect.width) * activeFloor.width);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * activeFloor.height);

    if (tool === 'calibrate') {
      if (!calP1 || (calP1 && calP2)) {
        setCalP1([x, y]);
        setCalP2(null);
      } else {
        setCalP2([x, y]);
      }
      return;
    }

    if (tool === 'add-node') {
      const id = `node-${Date.now().toString(36)}-${plan.nodes.length + 1}`;
      const newNode: Node = {
        id,
        label: `Point ${plan.nodes.length + 1}`,
        type: 'junction',
        floor: activeFloor.id,
        building: plan.name || 'Main Building',
        x,
        y,
        facility: true,
      };
      setPlan(prev => ({ ...prev, nodes: [...prev.nodes, newNode] }));
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
      setTab('inspect');
      setToast({ tone: 'success', text: `Added ${newNode.label} at (${x}, ${y}).` });
    }
  };

  const handleNodeClick = (node: Node) => {
    if (tool === 'connect') {
      if (!connectSourceId) {
        setConnectSourceId(node.id);
        setSelectedNodeId(node.id);
        setToast({ tone: 'info', text: `Connecting from ${node.label}. Click a destination node.` });
        return;
      }
      if (connectSourceId === node.id) {
        setConnectSourceId(null);
        return;
      }
      const fromNode = plan.nodes.find(n => n.id === connectSourceId);
      if (!fromNode) {
        setConnectSourceId(null);
        return;
      }
      const crossFloor = fromNode.floor !== node.floor;
      const mpp = activeFloor?.metersPerPixel ?? 0.05;
      const distance = crossFloor
        ? 8.0
        : Math.max(0.5, Math.round(Math.hypot(node.x - fromNode.x, node.y - fromNode.y) * mpp * 100) / 100);
      const isLift = crossFloor && (fromNode.type === 'elevator' || node.type === 'elevator');
      const isStair = crossFloor && !isLift;
      const edgeId = `${fromNode.id}--${node.id}`;

      if (plan.edges.some(e => (e.id ?? `${e.from}--${e.to}`) === edgeId)) {
        setToast({ tone: 'warning', text: 'An edge already connects these two nodes.' });
        setConnectSourceId(null);
        return;
      }

      const newEdge: EdgeInput = {
        id: edgeId,
        from: fromNode.id,
        to: node.id,
        distance,
        hasStairs: isStair,
        slope: isStair ? null : 0,
        clearWidth: isLift ? 0.9 : 1.5,
        doorType: isLift ? 'automatic' : 'none',
        elevator: isLift,
        surface: 'non-slip',
        traversable: true,
        reviewed: true,
      };
      setPlan(prev => ({ ...prev, edges: [...prev.edges, newEdge] }));
      setConnectSourceId(null);
      setSelectedNodeId(null);
      setSelectedEdgeId(edgeId);
      setTab('inspect');
      setToast({ tone: 'success', text: `Connected ${fromNode.label} ↔ ${node.label} (${distance} m).` });
      return;
    }

    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    setTab('inspect');
  };

  const handleApplyCalibration = () => {
    if (!activeFloor || !calP1 || !calP2) return;
    const realM = Number(calMeters);
    const mpp = computeMetersPerPixel(calP1, calP2, realM);
    if (!mpp) {
      setToast({ tone: 'danger', text: 'Pick two distinct points and enter a positive real distance in meters.' });
      return;
    }
    setPlan(prev => {
      const nextFloors = prev.floors.map(f => (f.id === activeFloor.id ? { ...f, metersPerPixel: mpp } : f));
      const nextEdges = recalculateEdgeDistances(prev.nodes, prev.edges, nextFloors);
      return { ...prev, floors: nextFloors, edges: nextEdges };
    });
    setCalP1(null);
    setCalP2(null);
    setTool('select');
    setToast({
      tone: 'success',
      text: `Calibrated ${activeFloor.short} to ${(1 / mpp).toFixed(1)} px/m and updated floor distances.`,
    });
  };

  const updateSelectedNode = (patch: Partial<Node>) => {
    if (!selectedNodeId) return;
    setPlan(prev => ({
      ...prev,
      nodes: prev.nodes.map(n => (n.id === selectedNodeId ? { ...n, ...patch } : n)),
    }));
  };

  const deleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setPlan(prev => ({
      ...prev,
      nodes: prev.nodes.filter(n => n.id !== selectedNodeId),
      edges: prev.edges.filter(e => e.from !== selectedNodeId && e.to !== selectedNodeId),
    }));
    setSelectedNodeId(null);
    setToast({ tone: 'info', text: 'Deleted node and its connected edges.' });
  };

  const updateSelectedEdge = (patch: Partial<EdgeInput>) => {
    if (!selectedEdgeId) return;
    setPlan(prev => ({
      ...prev,
      edges: prev.edges.map(e => ((e.id ?? `${e.from}--${e.to}`) === selectedEdgeId ? { ...e, ...patch } : e)),
    }));
  };

  const deleteSelectedEdge = () => {
    if (!selectedEdgeId) return;
    setPlan(prev => ({
      ...prev,
      edges: prev.edges.filter(e => (e.id ?? `${e.from}--${e.to}`) !== selectedEdgeId),
    }));
    setSelectedEdgeId(null);
    setToast({ tone: 'info', text: 'Deleted connection.' });
  };

  const handleExportJson = () => {
    const json = serializePlanJson(plan);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(plan.name || 'project-akay-plan').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ tone: 'success', text: 'Exported floor plan JSON (schema v2).' });
  };

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parsePlanJson(String(reader.result ?? ''));
      if (!res.ok) {
        setToast({ tone: 'danger', text: res.error });
        return;
      }
      setPlan(res.plan);
      setActiveFloorId(res.plan.floors[0]?.id ?? 0);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setToast({ tone: 'success', text: `Imported "${res.plan.name}" (${res.plan.nodes.length} nodes, ${res.plan.edges.length} edges).` });
    };
    reader.readAsText(file);
  };

  const handleSave = async () => {
    if (!plan.name.trim()) {
      setToast({ tone: 'danger', text: 'Enter a facility name before saving.' });
      return;
    }
    const allCalibrated = plan.floors.length > 0 && plan.floors.every(f => (f.metersPerPixel ?? 0) > 0);
    const ready = validation.valid && allCalibrated && plan.nodes.length >= 2 && plan.edges.length >= 1;
    const toSave: EditablePlan = { ...plan, status: ready ? 'ready' : 'draft', updatedAt: new Date().toISOString() };
    setSaving(true);
    try {
      await saveEditablePlan(toSave);
      setPlan(toSave);
      setToast({
        tone: ready ? 'success' : 'warning',
        text: ready
          ? 'Saved ready plan to browser storage. You can open it in the wayfinder now.'
          : 'Saved as draft (calibrate all floors and resolve validation errors to enable guest wayfinding).',
      });
    } catch (err) {
      setToast({ tone: 'danger', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const floorNodes = useMemo(
    () => (activeFloor ? plan.nodes.filter(n => n.floor === activeFloor.id) : []),
    [plan.nodes, activeFloor],
  );
  const floorEdges = useMemo(
    () =>
      activeFloor
        ? resolvedGraph.edges.filter(e => {
            const a = nodeById.get(e.from);
            const b = nodeById.get(e.to);
            return a && b && a.floor === activeFloor.id && b.floor === activeFloor.id;
          })
        : [],
    [resolvedGraph.edges, nodeById, activeFloor],
  );

  const previewSegments = useCallback(
    (route: typeof previewStepFree) => {
      if (!route || route.status !== 'found' || !activeFloor) return [];
      const segs: { key: string; points: string }[] = [];
      for (let i = 0; i < route.edgeIds.length; i++) {
        const edge = edgeById.get(route.edgeIds[i]);
        const a = nodeById.get(route.path[i]);
        const b = nodeById.get(route.path[i + 1]);
        if (!edge || !a || !b || a.floor !== activeFloor.id || b.floor !== activeFloor.id) continue;
        const fwd = edge.from === a.id;
        const via = edge.via ? (fwd ? edge.via : [...edge.via].reverse()) : [];
        segs.push({ key: `${edge.id}-${i}`, points: [[a.x, a.y], ...via, [b.x, b.y]].map(([x, y]) => `${x},${y}`).join(' ') });
      }
      return segs;
    },
    [activeFloor, edgeById, nodeById],
  );

  const cycleTheme = () => setTheme(t => THEME_CYCLE[(THEME_CYCLE.indexOf(t) + 1) % THEME_CYCLE.length]);
  const themeIcon =
    theme === 'light' ? <Sun size={20} weight="bold" /> : theme === 'dark' ? <Moon size={20} weight="bold" /> : <CircleHalf size={20} weight="bold" />;

  const compliantCount = resolvedGraph.edges.filter(e => e.accessible).length;

  return (
    <div className="akay-ds akay-ed" data-akay-theme={theme}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="akay-sr-only"
        aria-label="Upload floor plan image"
        onChange={handleUploadFloorImage}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept="application/json,.json"
        className="akay-sr-only"
        aria-label="Import floor plan JSON"
        onChange={handleImportJson}
      />

      {/* Top Editor Header */}
      <header className="akay-ed__header">
        <h1 className="akay-sr-only">Project AKAY Floor Plan Editor</h1>
        <div className="akay-ed__brand">
          <Button
            icon={<ArrowLeft size={18} weight="bold" />}
            onClick={() => {
              window.location.href = '/';
            }}
          >
            Wayfinder
          </Button>
          <label htmlFor="akay-editor-name" className="akay-sr-only">
            Facility name
          </label>
          <input
            id="akay-editor-name"
            type="text"
            className="akay-ed__name-input"
            value={plan.name}
            placeholder="Facility name…"
            onChange={e => setPlan(prev => ({ ...prev, name: e.target.value }))}
          />
          <span className={`akay-ed__pill ${plan.status === 'ready' ? 'akay-ed__pill--ok' : 'akay-ed__pill--warn'}`}>
            {plan.status === 'ready' ? 'Ready' : 'Draft'}
          </span>
        </div>

        <div className="akay-ed__actions">
          <Button icon={<UploadSimple size={18} weight="bold" />} onClick={() => jsonInputRef.current?.click()}>
            Import JSON
          </Button>
          <Button icon={<DownloadSimple size={18} weight="bold" />} onClick={handleExportJson}>
            Export JSON
          </Button>
          <Button variant="primary" loading={saving} icon={<FloppyDisk size={18} weight="bold" />} onClick={handleSave}>
            Save
          </Button>
          {plan.status === 'ready' && (
            <Button
              icon={<NavigationArrow size={18} weight="bold" />}
              onClick={() => {
                window.location.href = `/?plan=${encodeURIComponent(plan.id)}`;
              }}
            >
              Test Live
            </Button>
          )}
          <IconButton label="Switch editor theme" icon={themeIcon} onClick={cycleTheme} />
        </div>
      </header>

      {/* Mode Toolbar + Floor Bar */}
      <div className="akay-ed__toolbar">
        <SegmentedToggle
          label="Editor tool"
          options={[
            { value: 'select', label: 'Select', icon: <Cursor size={18} weight="bold" /> },
            { value: 'add-node', label: 'Add Node', icon: <MapPinPlus size={18} weight="bold" /> },
            { value: 'connect', label: 'Connect', icon: <GitBranch size={18} weight="bold" /> },
            { value: 'calibrate', label: 'Calibrate', icon: <Ruler size={18} weight="bold" /> },
            { value: 'preview', label: 'Preview', icon: <Path size={18} weight="bold" /> },
          ]}
          value={tool}
          onChange={next => {
            setTool(next);
            setConnectSourceId(null);
            if (next === 'preview') setTab('preview');
          }}
        />

        <div className="akay-ed__floor-bar">
          {plan.floors.length > 0 && (
            <FloorSwitcher
              floors={plan.floors.map(f => ({ id: f.id, short: f.short, name: f.name }))}
              activeFloorId={activeFloor?.id ?? 0}
              onChange={id => {
                setActiveFloorId(id);
                setCalP1(null);
                setCalP2(null);
              }}
              label="Editor floor switcher"
            />
          )}
          <Button icon={<Plus size={18} weight="bold" />} onClick={handleAddFloor}>
            Add Floor
          </Button>
          <Button icon={<UploadSimple size={18} weight="bold" />} onClick={() => imageInputRef.current?.click()}>
            Upload Image
          </Button>
          {activeFloor && (
            <span className={`akay-ed__pill akay-tabular ${activeFloor.metersPerPixel ? 'akay-ed__pill--ok' : 'akay-ed__pill--warn'}`}>
              {activeFloor.metersPerPixel
                ? `Scale: ${(1 / activeFloor.metersPerPixel).toFixed(1)} px/m`
                : 'Uncalibrated'}
            </span>
          )}
        </div>
      </div>

      {/* Main 2-Pane Editor Workspace */}
      <main className="akay-ed__workspace">
        {/* Left: Interactive Floor Canvas */}
        <section className="akay-ed__canvas-col" aria-label="Floor plan editing canvas">
          {toast && <Toast tone={toast.tone} message={toast.text} onDismiss={() => setToast(null)} />}

          {tool === 'calibrate' && activeFloor && (
            <div className="akay-ed__cal-bar" role="region" aria-label="Scale calibration bar">
              <div className="akay-ed__field" style={{ flex: '1 1 200px' }}>
                <span className="akay-ed__label">
                  {!calP1
                    ? 'Step 1: Click Point A on the floor plan.'
                    : !calP2
                      ? `Point A (${calP1[0]}, ${calP1[1]}) set. Step 2: Click Point B.`
                      : `Span: ${Math.round(Math.hypot(calP2[0] - calP1[0], calP2[1] - calP1[1]))} px between A and B.`}
                </span>
              </div>
              <div className="akay-ed__field" style={{ width: 150 }}>
                <label htmlFor="akay-cal-meters" className="akay-ed__label">
                  Real distance (m)
                </label>
                <input
                  id="akay-cal-meters"
                  type="number"
                  min="0.1"
                  step="0.1"
                  className="akay-ed__input akay-tabular"
                  value={calMeters}
                  onChange={e => setCalMeters(e.target.value)}
                />
              </div>
              <Button
                variant="primary"
                icon={<Check size={18} weight="bold" />}
                disabled={!calP1 || !calP2}
                onClick={handleApplyCalibration}
              >
                Apply scale
              </Button>
              <Button
                onClick={() => {
                  setCalP1(null);
                  setCalP2(null);
                }}
              >
                Reset points
              </Button>
            </div>
          )}

          <div className="akay-ed__stage-wrap">
            {!activeFloor ? (
              <div className="akay-ed__empty-canvas">
                <h2 className="akay-card__title">Start building an accessible floor plan</h2>
                <p className="akay-card__subtitle">
                  Upload a blueprint image, import a Project AKAY JSON file, or load an editable copy of a built-in BP 344 sample.
                </p>
                <div className="akay-ed__actions" style={{ justifyContent: 'center' }}>
                  <Button variant="primary" icon={<UploadSimple size={18} weight="bold" />} onClick={() => imageInputRef.current?.click()}>
                    Upload floor image
                  </Button>
                  <Button onClick={() => handleLoadTemplate('civic')}>Load Civic Center copy</Button>
                  <Button onClick={handleAddFloor}>Start blank grid</Button>
                </div>
              </div>
            ) : (
              <div
                ref={stageRef}
                className={['akay-ed__stage', tool === 'add-node' || tool === 'calibrate' ? 'akay-ed__stage--crosshair' : ''].filter(Boolean).join(' ')}
                onClick={handleStageClick}
              >
                <img
                  src={activeFloor.image}
                  alt={`${activeFloor.name} blueprint`}
                  className="akay-ed__img"
                  width={activeFloor.width}
                  height={activeFloor.height}
                />

                <svg className="akay-ed__svg" viewBox={`0 0 ${activeFloor.width} ${activeFloor.height}`}>
                  {/* Editable graph edges */}
                  {floorEdges.map(edge => {
                    const a = nodeById.get(edge.from)!;
                    const b = nodeById.get(edge.to)!;
                    const pts = [[a.x, a.y], ...(edge.via ?? []), [b.x, b.y]].map(([x, y]) => `${x},${y}`).join(' ');
                    const isSelected = selectedEdgeId === edge.id;
                    const color = isSelected
                      ? 'var(--route-focus)'
                      : edge.accessible
                        ? 'var(--route-stepfree)'
                        : 'var(--route-closed)';
                    return (
                      <g key={edge.id}>
                        <polyline
                          points={pts}
                          fill="none"
                          stroke="var(--route-halo)"
                          strokeWidth={isSelected ? 12 : 9}
                          strokeLinecap="round"
                        />
                        <polyline
                          points={pts}
                          fill="none"
                          stroke={color}
                          strokeWidth={isSelected ? 6 : 4}
                          strokeDasharray={edge.accessible ? undefined : '10 6'}
                          strokeLinecap="round"
                        />
                        {/* Wide transparent click target for easy tablet tapping */}
                        <polyline
                          points={pts}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={24}
                          className="akay-ed__svg-hit"
                          onClick={ev => {
                            ev.stopPropagation();
                            setSelectedEdgeId(edge.id);
                            setSelectedNodeId(null);
                            setTab('inspect');
                          }}
                        />
                      </g>
                    );
                  })}

                  {/* Dual-route preview overlay */}
                  {tool === 'preview' &&
                    previewSegments(previewShortest).map(seg => (
                      <g key={`prev-s-${seg.key}`}>
                        <polyline points={seg.points} fill="none" stroke="var(--route-halo)" strokeWidth={13} strokeLinecap="round" />
                        <polyline
                          points={seg.points}
                          fill="none"
                          stroke="var(--route-shortest)"
                          strokeWidth={6}
                          strokeDasharray="12 8"
                          strokeLinecap="round"
                        />
                      </g>
                    ))}
                  {tool === 'preview' &&
                    previewSegments(previewStepFree).map(seg => (
                      <g key={`prev-a-${seg.key}`}>
                        <polyline points={seg.points} fill="none" stroke="var(--route-halo)" strokeWidth={13} strokeLinecap="round" />
                        <polyline points={seg.points} fill="none" stroke="var(--route-stepfree)" strokeWidth={6.5} strokeLinecap="round" />
                      </g>
                    ))}

                  {/* Scale calibration caliper overlay */}
                  {calP1 && (
                    <circle cx={calP1[0]} cy={calP1[1]} r={11} fill="var(--focus-ring)" stroke="#FFFFFF" strokeWidth={3} />
                  )}
                  {calP1 && calP2 && (
                    <>
                      <line
                        x1={calP1[0]}
                        y1={calP1[1]}
                        x2={calP2[0]}
                        y2={calP2[1]}
                        stroke="var(--focus-ring)"
                        strokeWidth={5}
                        strokeDasharray="10 6"
                      />
                      <circle cx={calP2[0]} cy={calP2[1]} r={11} fill="var(--focus-ring)" stroke="#FFFFFF" strokeWidth={3} />
                    </>
                  )}
                </svg>

                {/* Interactive node markers */}
                <div className="akay-ed__nodes-layer">
                  {floorNodes.map(node => {
                    const isSelected = selectedNodeId === node.id;
                    const isPending = connectSourceId === node.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={[
                          'akay-ed__node-btn',
                          isSelected ? 'akay-ed__node-btn--selected' : '',
                          isPending ? 'akay-ed__node-btn--pending' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={{
                          left: `${(node.x / activeFloor.width) * 100}%`,
                          top: `${(node.y / activeFloor.height) * 100}%`,
                        }}
                        aria-label={`Node ${node.label} (${node.type})`}
                        aria-pressed={isSelected}
                        onClick={ev => {
                          ev.stopPropagation();
                          handleNodeClick(node);
                        }}
                      >
                        <span className="akay-ed__node-dot">{node.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Legend showClosed={false} showActiveStep={false} />
        </section>

        {/* Right: Inspector / Validator / Preview Panel */}
        <aside className="akay-ed__inspector" aria-label="Editor inspector and validation">
          <SegmentedToggle
            label="Inspector panel"
            options={[
              { value: 'inspect', label: 'Inspect' },
              {
                value: 'validate',
                label: `Validate (${validation.errors.length + validation.warnings.length})`,
              },
              { value: 'preview', label: 'Preview' },
            ]}
            value={tab}
            onChange={next => {
              setTab(next);
              if (next === 'preview') setTool('preview');
            }}
            fullWidth
          />

          {/* TAB 1: INSPECTOR */}
          {tab === 'inspect' && (
            <>
              {selectedNode && (
                <Card
                  title={`Node: ${selectedNode.label}`}
                  subtitle={`ID: ${selectedNode.id}`}
                  headerAction={
                    <IconButton variant="danger" label="Delete node" icon={<Trash size={18} weight="bold" />} onClick={deleteSelectedNode} />
                  }
                >
                  <div className="akay-ed__form">
                    <div className="akay-ed__field">
                      <label htmlFor="ed-node-label" className="akay-ed__label">Label</label>
                      <input
                        id="ed-node-label"
                        className="akay-ed__input"
                        value={selectedNode.label}
                        onChange={e => updateSelectedNode({ label: e.target.value })}
                      />
                    </div>
                    <div className="akay-ed__row">
                      <div className="akay-ed__field">
                        <label htmlFor="ed-node-type" className="akay-ed__label">Type</label>
                        <select
                          id="ed-node-type"
                          className="akay-ed__select"
                          value={selectedNode.type}
                          onChange={e => updateSelectedNode({ type: e.target.value as NodeType })}
                        >
                          {NODE_TYPES.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                      <div className="akay-ed__field">
                        <label htmlFor="ed-node-building" className="akay-ed__label">Building</label>
                        <input
                          id="ed-node-building"
                          className="akay-ed__input"
                          value={selectedNode.building}
                          onChange={e => updateSelectedNode({ building: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="akay-ed__row">
                      <div className="akay-ed__field">
                        <label htmlFor="ed-node-x" className="akay-ed__label">X (px)</label>
                        <input
                          id="ed-node-x"
                          type="number"
                          className="akay-ed__input akay-tabular"
                          value={selectedNode.x}
                          onChange={e => updateSelectedNode({ x: Number(e.target.value) })}
                        />
                      </div>
                      <div className="akay-ed__field">
                        <label htmlFor="ed-node-y" className="akay-ed__label">Y (px)</label>
                        <input
                          id="ed-node-y"
                          type="number"
                          className="akay-ed__input akay-tabular"
                          value={selectedNode.y}
                          onChange={e => updateSelectedNode({ y: Number(e.target.value) })}
                        />
                      </div>
                    </div>
                    <label className="akay-ed__check">
                      <input
                        type="checkbox"
                        checked={selectedNode.facility !== false}
                        onChange={e => updateSelectedNode({ facility: e.target.checked })}
                      />
                      <span>Show as searchable destination</span>
                    </label>
                    <Button
                      icon={<GitBranch size={18} weight="bold" />}
                      onClick={() => {
                        setTool('connect');
                        setConnectSourceId(selectedNode.id);
                        setToast({ tone: 'info', text: `Click another node to connect from ${selectedNode.label}.` });
                      }}
                    >
                      Connect edge from this node
                    </Button>
                  </div>
                </Card>
              )}

              {selectedEdge && selectedEdgeCompliance && (
                <Card
                  title="Edge & BP 344 Attributes"
                  subtitle={`${nodeById.get(selectedEdge.from)?.label ?? selectedEdge.from} ↔ ${nodeById.get(selectedEdge.to)?.label ?? selectedEdge.to}`}
                  headerAction={
                    <IconButton variant="danger" label="Delete edge" icon={<Trash size={18} weight="bold" />} onClick={deleteSelectedEdge} />
                  }
                >
                  <div className="akay-ed__form">
                    {/* Live BP 344 derived compliance banner */}
                    <div
                      className={[
                        'akay-ed__compliance',
                        !selectedEdgeCompliance.accessible
                          ? 'akay-ed__compliance--fail'
                          : selectedEdgeCompliance.advisories.length > 0
                            ? 'akay-ed__compliance--advisory'
                            : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      role="status"
                    >
                      <strong>
                        {selectedEdgeCompliance.accessible
                          ? selectedEdgeCompliance.advisories.length > 0
                            ? 'BP 344 Step-Free: PASS (2024 Advisory)'
                            : 'BP 344 Step-Free: PASS'
                          : 'BP 344 Step-Free: FAIL (Excluded)'}
                      </strong>
                      {selectedEdgeCompliance.violations.length > 0 && (
                        <ul className="akay-ed__compliance-list">
                          {selectedEdgeCompliance.violations.map((v, i) => (
                            <li key={i}>
                              <strong>{v.codeSection}:</strong> {v.message}
                            </li>
                          ))}
                        </ul>
                      )}
                      {selectedEdgeCompliance.advisories.length > 0 && (
                        <ul className="akay-ed__compliance-list">
                          {selectedEdgeCompliance.advisories.map((a, i) => (
                            <li key={i}>
                              <strong>{a.codeSection}:</strong> {a.message}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="akay-ed__row">
                      <div className="akay-ed__field">
                        <label htmlFor="ed-edge-dist" className="akay-ed__label">Distance (m)</label>
                        <input
                          id="ed-edge-dist"
                          type="number"
                          min="0"
                          step="0.1"
                          className="akay-ed__input akay-tabular"
                          value={selectedEdge.distance}
                          onChange={e => updateSelectedEdge({ distance: Number(e.target.value) })}
                        />
                      </div>
                      <div className="akay-ed__field">
                        <label htmlFor="ed-edge-slope" className="akay-ed__label">Slope (rise/run)</label>
                        <input
                          id="ed-edge-slope"
                          type="number"
                          min="0"
                          max="1"
                          step="0.005"
                          placeholder="0.0833 (1:12)"
                          className="akay-ed__input akay-tabular"
                          value={selectedEdge.slope ?? ''}
                          onChange={e =>
                            updateSelectedEdge({ slope: e.target.value === '' ? null : Number(e.target.value) })
                          }
                        />
                      </div>
                    </div>

                    <div className="akay-ed__actions">
                      <Button onClick={() => updateSelectedEdge({ slope: 0, hasStairs: false })}>Level (0)</Button>
                      <Button onClick={() => updateSelectedEdge({ slope: 0.05, hasStairs: false })}>1:20</Button>
                      <Button onClick={() => updateSelectedEdge({ slope: 0.0833, hasStairs: false })}>1:12</Button>
                    </div>

                    <div className="akay-ed__row">
                      <div className="akay-ed__field">
                        <label htmlFor="ed-edge-width" className="akay-ed__label">Clear width (m)</label>
                        <input
                          id="ed-edge-width"
                          type="number"
                          min="0.1"
                          step="0.05"
                          className="akay-ed__input akay-tabular"
                          value={selectedEdge.clearWidth ?? ''}
                          onChange={e =>
                            updateSelectedEdge({ clearWidth: e.target.value === '' ? null : Number(e.target.value) })
                          }
                        />
                      </div>
                      <div className="akay-ed__field">
                        <label htmlFor="ed-edge-thresh" className="akay-ed__label">Threshold (mm)</label>
                        <input
                          id="ed-edge-thresh"
                          type="number"
                          min="0"
                          step="1"
                          className="akay-ed__input akay-tabular"
                          value={selectedEdge.thresholdMm ?? ''}
                          onChange={e =>
                            updateSelectedEdge({ thresholdMm: e.target.value === '' ? null : Number(e.target.value) })
                          }
                        />
                      </div>
                    </div>

                    <div className="akay-ed__row">
                      <div className="akay-ed__field">
                        <label htmlFor="ed-edge-door" className="akay-ed__label">Door type</label>
                        <select
                          id="ed-edge-door"
                          className="akay-ed__select"
                          value={selectedEdge.doorType}
                          onChange={e => updateSelectedEdge({ doorType: e.target.value as DoorType })}
                        >
                          {DOOR_TYPES.map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                      <div className="akay-ed__field">
                        <label htmlFor="ed-edge-surface" className="akay-ed__label">Surface</label>
                        <select
                          id="ed-edge-surface"
                          className="akay-ed__select"
                          value={selectedEdge.surface}
                          onChange={e => updateSelectedEdge({ surface: e.target.value as SurfaceType })}
                        >
                          {SURFACE_TYPES.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="akay-ed__row">
                      <label className="akay-ed__check">
                        <input
                          type="checkbox"
                          checked={selectedEdge.hasStairs}
                          onChange={e =>
                            updateSelectedEdge({
                              hasStairs: e.target.checked,
                              ...(e.target.checked ? { elevator: false } : {}),
                            })
                          }
                        />
                        <span>Has stairs</span>
                      </label>
                      <label className="akay-ed__check">
                        <input
                          type="checkbox"
                          checked={selectedEdge.elevator}
                          onChange={e =>
                            updateSelectedEdge({
                              elevator: e.target.checked,
                              ...(e.target.checked ? { hasStairs: false, doorType: 'automatic' } : {}),
                            })
                          }
                        />
                        <span>Elevator</span>
                      </label>
                    </div>

                    <div className="akay-ed__row">
                      <label className="akay-ed__check">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedEdge.oneWay)}
                          onChange={e => updateSelectedEdge({ oneWay: e.target.checked })}
                        />
                        <span>One-way</span>
                      </label>
                      <label className="akay-ed__check">
                        <input
                          type="checkbox"
                          checked={selectedEdge.traversable !== false}
                          onChange={e => updateSelectedEdge({ traversable: e.target.checked })}
                        />
                        <span>Open / Traversable</span>
                      </label>
                    </div>
                  </div>
                </Card>
              )}

              {!selectedNode && !selectedEdge && (
                <Card
                  title="Plan Overview"
                  subtitle="Click any node or edge on the map to inspect its BP 344 accessibility attributes."
                >
                  <div className="akay-ed__form akay-tabular">
                    <div>Floors: <strong>{plan.floors.length}</strong></div>
                    <div>Nodes: <strong>{plan.nodes.length}</strong></div>
                    <div>
                      Edges: <strong>{plan.edges.length}</strong> ({compliantCount} BP 344 step-free)
                    </div>
                    <div className="akay-ed__actions">
                      <Button onClick={() => handleLoadTemplate('civic')}>Load Civic copy</Button>
                      <Button onClick={() => handleLoadTemplate('campus')}>Load Campus copy</Button>
                    </div>
                  </div>
                </Card>
              )}
            </>
          )}

          {/* TAB 2: LIVE GRAPH VALIDATOR */}
          {tab === 'validate' && (
            <div className="akay-ed__form">
              <div className={`akay-ed__pill ${validation.valid ? 'akay-ed__pill--ok' : 'akay-ed__pill--err'}`}>
                {validation.valid
                  ? `Valid graph (${validation.warnings.length} warnings)`
                  : `${validation.errors.length} blocking errors, ${validation.warnings.length} warnings`}
              </div>

              {validation.issues.length === 0 ? (
                <Card surface="inset" title="All graph checks passed">
                  <p className="akay-card__subtitle" style={{ margin: 0 }}>
                    No dangling edges, disconnected nodes, missing attributes, or one-way traps found.
                  </p>
                </Card>
              ) : (
                validation.issues.map((issue, idx) => (
                  <button
                    key={`${issue.code}-${idx}`}
                    type="button"
                    className={`akay-ed__issue-btn akay-ed__issue-btn--${issue.severity}`}
                    onClick={() => {
                      if (issue.nodeId) {
                        const n = nodeById.get(issue.nodeId);
                        if (n) setActiveFloorId(n.floor);
                        setSelectedNodeId(issue.nodeId);
                        setSelectedEdgeId(null);
                        setTab('inspect');
                      } else if (issue.edgeId) {
                        const e = edgeById.get(issue.edgeId);
                        const a = e ? nodeById.get(e.from) : undefined;
                        if (a) setActiveFloorId(a.floor);
                        setSelectedEdgeId(issue.edgeId);
                        setSelectedNodeId(null);
                        setTab('inspect');
                      }
                    }}
                  >
                    {issue.severity === 'error' ? (
                      <WarningCircle size={18} weight="bold" aria-hidden="true" />
                    ) : (
                      <Warning size={18} weight="bold" aria-hidden="true" />
                    )}
                    <span>
                      <strong>{issue.code}:</strong> {issue.message}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* TAB 3: DUAL-ROUTE PREVIEW */}
          {tab === 'preview' && (
            <div className="akay-ed__form">
              <div className="akay-ed__field">
                <label htmlFor="ed-prev-from" className="akay-ed__label">Preview start</label>
                <select
                  id="ed-prev-from"
                  className="akay-ed__select"
                  value={previewFrom}
                  onChange={e => setPreviewFrom(e.target.value)}
                >
                  <option value="">Select start…</option>
                  {plan.nodes.map(n => (
                    <option key={n.id} value={n.id}>
                      {n.label} (F{n.floor + 1})
                    </option>
                  ))}
                </select>
              </div>
              <div className="akay-ed__field">
                <label htmlFor="ed-prev-to" className="akay-ed__label">Preview destination</label>
                <select
                  id="ed-prev-to"
                  className="akay-ed__select"
                  value={previewTo}
                  onChange={e => setPreviewTo(e.target.value)}
                >
                  <option value="">Select destination…</option>
                  {plan.nodes.map(n => (
                    <option key={n.id} value={n.id}>
                      {n.label} (F{n.floor + 1})
                    </option>
                  ))}
                </select>
              </div>

              {previewStepFree && previewShortest && (
                <>
                  <RouteCard
                    mode="step-free"
                    result={previewStepFree}
                    selected={previewMode === 'step-free'}
                    onSelect={() => setPreviewMode('step-free')}
                  />
                  <RouteCard
                    mode="shortest"
                    result={previewShortest}
                    selected={previewMode === 'shortest'}
                    onSelect={() => setPreviewMode('shortest')}
                  />
                  <StepList
                    steps={(previewMode === 'step-free' ? previewStepFree : previewShortest).steps}
                    onSelectStep={(_, step) => setActiveFloorId(step.toFloor ?? step.floor)}
                  />
                </>
              )}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}

export default FloorPlanEditor;
