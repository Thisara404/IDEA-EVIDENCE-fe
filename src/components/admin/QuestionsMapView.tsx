'use client';

import {
  CheckCircle2,
  Edit3,
  GitBranch,
  GripHorizontal,
  LayoutGrid,
  Maximize2,
  RotateCcw,
  Save,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { validateMeaningfulText } from '../../lib/validation';
import { PrismSelect } from '../ui/PrismSelect';
import { useToast } from '../ui/ToastProvider';

interface SurveyOptionNode {
  id: string;
  number: number;
  title: string;
  subtitle?: string;
  tag?: string;
  nextNodeId: string;
  mapsToCategory?: string;
  mapsToStage?: string;
}

interface QuestionTreeNode {
  id: string;
  type: 'question' | 'milestone';
  phase: string;
  prompt: string;
  subtext?: string;
  allowCustomInput?: boolean;
  customInputPlaceholder?: string;
  options: SurveyOptionNode[];
  defaultNextNodeId: string;
  isCustomized?: boolean;
  incomingFrom?: string[];
}

interface EdgeDef {
  key: string;
  fromId: string;
  toId: string;
  optionIndex: number;
  optionTitle: string;
  optionNumber: number;
  branchKind: 'main' | 'traction' | 'terminal';
}

const NODE_WIDTH = 280;
const HEADER_HEIGHT = 34;
const PROMPT_HEIGHT = 68;
const BODY_TOP = HEADER_HEIGHT + PROMPT_HEIGHT; // 102px
const ROW_HEIGHT = 38;
const COL_STEP = 360;

const PHASE_META: Record<
  string,
  { label: string; dot: string; badgeClass: string }
> = {
  founder_profile: {
    label: 'Founder Profile',
    dot: '#6F8CFA',
    badgeClass: 'pill-brand',
  },
  idea_branch: {
    label: 'Idea Branch',
    dot: '#8B5CF6',
    badgeClass: 'pill-brand',
  },
  traction_branch: {
    label: 'Traction Fork',
    dot: '#F59E0B',
    badgeClass: 'pill-unverified',
  },
  viability_branch: {
    label: 'Viability & Launch',
    dot: '#06B6D4',
    badgeClass: 'pill-brand',
  },
  completion: {
    label: 'Completion',
    dot: '#10B981',
    badgeClass: 'pill-verified',
  },
  terminal: {
    label: 'Workspace Created',
    dot: '#10B981',
    badgeClass: 'pill-verified',
  },
};

function getNodeHeight(node: QuestionTreeNode | { id: 'COMPLETED' }): number {
  if (!('options' in node)) return BODY_TOP + ROW_HEIGHT;
  const rows = node.type === 'milestone' ? 1 : Math.max(1, node.options.length);
  return BODY_TOP + rows * ROW_HEIGHT;
}

/** Longest-path topological layout separating the Traction Fork into a lower visual lane. */
function computeAutoLayout(
  nodes: QuestionTreeNode[],
  entryNodeId: string,
): Record<string, { x: number; y: number }> {
  const byId = new Map<string, QuestionTreeNode>();
  for (const n of nodes) byId.set(n.id, n);

  const colMap = new Map<string, number>();
  colMap.set(entryNodeId, 0);

  // Relax longest topological depth safely (handles arbitrary edits without infinite loops).
  for (let pass = 0; pass < nodes.length + 2; pass += 1) {
    let changed = false;
    for (const n of nodes) {
      const fromCol = colMap.get(n.id) ?? 0;
      const targets =
        n.type === 'milestone'
          ? [n.defaultNextNodeId]
          : (n.options || []).map((o) => o.nextNodeId);

      for (const target of targets) {
        if (!target) continue;
        const prevCol = colMap.get(target);
        const nextCol = fromCol + 1;
        if (prevCol === undefined || (nextCol > prevCol && nextCol <= nodes.length + 1)) {
          colMap.set(target, nextCol);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Ensure disconnected custom nodes still get placed cleanly.
  let maxNodeCol = 0;
  for (const n of nodes) {
    if (!colMap.has(n.id)) colMap.set(n.id, 0);
    maxNodeCol = Math.max(maxNodeCol, colMap.get(n.id) ?? 0);
  }
  colMap.set('COMPLETED', Math.max(colMap.get('COMPLETED') ?? maxNodeCol + 1, maxNodeCol + 1));

  // Group nodes by (column + lane) so sibling nodes stack vertically without overlap.
  const positions: Record<string, { x: number; y: number }> = {};
  const bucketHeights = new Map<string, number>();

  const orderedNodes = [...nodes].sort(
    (a, b) => (colMap.get(a.id) ?? 0) - (colMap.get(b.id) ?? 0),
  );

  for (const n of orderedNodes) {
    const col = colMap.get(n.id) ?? 0;
    const isLowerFork = n.phase === 'traction_branch';
    const laneKey = `${col}:${isLowerFork ? 'low' : 'main'}`;
    const baseY = isLowerFork ? 390 : 48;
    const usedY = bucketHeights.get(laneKey) ?? baseY;
    positions[n.id] = { x: 48 + col * COL_STEP, y: usedY };
    bucketHeights.set(laneKey, usedY + getNodeHeight(n) + 42);
  }

  const doneCol = colMap.get('COMPLETED') ?? maxNodeCol + 1;
  positions['COMPLETED'] = { x: 48 + doneCol * COL_STEP, y: 48 };

  return positions;
}

export function QuestionsMapView() {
  const { showToast } = useToast();
  const [nodes, setNodes] = useState<QuestionTreeNode[]>([]);
  const [entryNodeId, setEntryNodeId] = useState('founder_starting_point');
  const [loading, setLoading] = useState(true);

  // Canvas viewport & layout state
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  // Pointer interaction state
  const dragRef = useRef<
    | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { kind: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number }
    | null
  >(null);
  const [isPanning, setIsPanning] = useState(false);

  // Branch highlight & interactive trace state
  const [hoveredEdgeKey, setHoveredEdgeKey] = useState<string | null>(null);
  const [tracedEdges, setTracedEdges] = useState<
    Array<{ edgeKey: string; fromId: string; toId: string; optionTitle: string }>
  >([]);

  // Node editor modal state
  const [editingNode, setEditingNode] = useState<QuestionTreeNode | null>(null);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [draftSubtext, setDraftSubtext] = useState('');
  const [draftOptions, setDraftOptions] = useState<SurveyOptionNode[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fitViewToForkOrAll = useCallback(
    (
      posMap: Record<string, { x: number; y: number }>,
      nodeList: QuestionTreeNode[],
      mode: 'all' | 'readable',
    ) => {
      const el = canvasRef.current;
      const entries = Object.entries(posMap);
      if (!el || entries.length === 0) return;

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const [id, p] of entries) {
        const matchNode = nodeList.find((n) => n.id === id);
        const h = getNodeHeight(matchNode || { id: 'COMPLETED' });
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x + NODE_WIDTH);
        maxY = Math.max(maxY, p.y + h);
      }

      const vw = el.clientWidth || 1000;
      const vh = el.clientHeight || 620;
      const pad = 48;
      const worldW = Math.max(400, maxX - minX + pad * 2);
      const worldH = Math.max(300, maxY - minY + pad * 2);

      if (mode === 'readable') {
        // Focus nicely at a readable zoom centered right near the branching fork.
        const forkNode = posMap['idea_category'] || posMap[entryNodeId] || { x: 48, y: 48 };
        const z = 0.78;
        setZoom(z);
        setPan({
          x: Math.max(-forkNode.x * z + 40, 28 - forkNode.x * z + 260),
          y: 28,
        });
        return;
      }

      const nextZoom = Math.max(0.28, Math.min(1.05, Math.min(vw / worldW, vh / worldH)));
      const nextPanX = (vw - (maxX - minX) * nextZoom) / 2 - minX * nextZoom;
      const nextPanY = (vh - (maxY - minY) * nextZoom) / 2 - minY * nextZoom;
      setZoom(Number(nextZoom.toFixed(2)));
      setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
    },
    [entryNodeId],
  );

  const loadTree = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.onboarding.getQuestionTree();
      const entry = res.entryNodeId || 'founder_starting_point';
      const list: QuestionTreeNode[] = Array.isArray(res.nodes) ? res.nodes : [];
      setEntryNodeId(entry);
      setNodes(list);
      const autoPos = computeAutoLayout(list, entry);
      setPositions(autoPos);
      requestAnimationFrame(() => fitViewToForkOrAll(autoPos, list, 'readable'));
    } catch (err: any) {
      showToast(err.message || 'Could not load questions map', 'risk');
    } finally {
      setLoading(false);
    }
  }, [fitViewToForkOrAll, showToast]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  // Attach non-passive wheel listener so scroll / Ctrl+Wheel / trackpad pinch zoom the canvas toward the cursor without zooming the browser page.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || loading) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const factor = e.ctrlKey || e.metaKey ? 0.08 : 0.07;
      const delta = e.deltaY > 0 ? -factor : factor;
      const nextZoom = Math.max(0.3, Math.min(1.5, Number((curZoom + delta).toFixed(2))));
      if (nextZoom === curZoom) return;

      const worldX = (mouseX - curPan.x) / curZoom;
      const worldY = (mouseY - curPan.y) / curZoom;
      const nextPan = {
        x: Math.round(mouseX - worldX * nextZoom),
        y: Math.round(mouseY - worldY * nextZoom),
      };

      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setZoom(nextZoom);
      setPan(nextPan);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [loading]);

  // Global mouse/pointer drag tracking for smooth panning and node dragging
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      if (d.kind === 'pan') {
        setPan({
          x: d.origPanX + (e.clientX - d.startX),
          y: d.origPanY + (e.clientY - d.startY),
        });
      } else if (d.kind === 'node') {
        const dx = (e.clientX - d.startX) / zoom;
        const dy = (e.clientY - d.startY) / zoom;
        setPositions((prev) => ({
          ...prev,
          [d.nodeId]: {
            x: Math.max(0, Math.round(d.origX + dx)),
            y: Math.max(0, Math.round(d.origY + dy)),
          },
        }));
      }
    };
    const onUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setIsPanning(false);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [zoom]);

  const nodeById = useMemo(() => {
    const map = new Map<string, QuestionTreeNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const edges: EdgeDef[] = useMemo(() => {
    const list: EdgeDef[] = [];
    for (const n of nodes) {
      if (n.type === 'milestone') {
        const toId = n.defaultNextNodeId;
        const targetNode = nodeById.get(toId);
        list.push({
          key: `${n.id}:continue`,
          fromId: n.id,
          toId,
          optionIndex: 0,
          optionTitle: 'Continue',
          optionNumber: 1,
          branchKind:
            toId === 'COMPLETED'
              ? 'terminal'
              : targetNode?.phase === 'traction_branch' || n.phase === 'traction_branch'
                ? 'traction'
                : 'main',
        });
      } else {
        (n.options || []).forEach((opt, idx) => {
          const targetNode = nodeById.get(opt.nextNodeId);
          list.push({
            key: `${n.id}:${opt.id}`,
            fromId: n.id,
            toId: opt.nextNodeId,
            optionIndex: idx,
            optionTitle: opt.title,
            optionNumber: opt.number,
            branchKind:
              opt.nextNodeId === 'COMPLETED'
                ? 'terminal'
                : targetNode?.phase === 'traction_branch' || n.phase === 'traction_branch'
                  ? 'traction'
                  : 'main',
          });
        });
      }
    }
    return list;
  }, [nodes, nodeById]);

  const tracedEdgeKeys = useMemo(
    () => new Set(tracedEdges.map((t) => t.edgeKey)),
    [tracedEdges],
  );
  const tracedNodeIds = useMemo(() => {
    const s = new Set<string>();
    for (const t of tracedEdges) {
      s.add(t.fromId);
      s.add(t.toId);
    }
    return s;
  }, [tracedEdges]);

  const hoveredEdge = useMemo(
    () => edges.find((e) => e.key === hoveredEdgeKey) || null,
    [edges, hoveredEdgeKey],
  );

  const worldBounds = useMemo(() => {
    let maxX = 2400;
    let maxY = 1200;
    for (const [id, p] of Object.entries(positions)) {
      const n = nodeById.get(id);
      maxX = Math.max(maxX, p.x + NODE_WIDTH + 300);
      maxY = Math.max(maxY, p.y + getNodeHeight(n || { id: 'COMPLETED' }) + 260);
    }
    return { width: maxX, height: maxY };
  }, [positions, nodeById]);

  const targetSelectOptions = useMemo(
    () => [
      ...nodes.map((n) => ({
        value: n.id,
        label: n.id,
        meta: n.phase.replace('_branch', ''),
      })),
      { value: 'COMPLETED', label: 'COMPLETED (Create Workspace)', meta: 'End' },
    ],
    [nodes],
  );

  const handleTraceOption = (edge: EdgeDef) => {
    setTracedEdges((prev) => {
      // If clicking the exact same edge already at tail, toggle it off.
      const existingIdx = prev.findIndex((t) => t.edgeKey === edge.key);
      if (existingIdx !== -1) {
        return prev.slice(0, existingIdx);
      }
      // If clicking an option on the same node already in trace, fork cleanly from that node!
      const sameNodeIdx = prev.findIndex((t) => t.fromId === edge.fromId);
      if (sameNodeIdx !== -1) {
        return [
          ...prev.slice(0, sameNodeIdx),
          {
            edgeKey: edge.key,
            fromId: edge.fromId,
            toId: edge.toId,
            optionTitle: edge.optionTitle,
          },
        ];
      }
      return [
        ...prev,
        {
          edgeKey: edge.key,
          fromId: edge.fromId,
          toId: edge.toId,
          optionTitle: edge.optionTitle,
        },
      ];
    });
  };

  const handleCenterOnNode = (nodeId: string) => {
    const pos = positions[nodeId];
    const el = canvasRef.current;
    if (!pos || !el) return;
    const vw = el.clientWidth || 900;
    const vh = el.clientHeight || 600;
    const nextZoom = Math.max(zoom, 0.85);
    setZoom(nextZoom);
    setPan({
      x: Math.round(vw / 2 - (pos.x + NODE_WIDTH / 2) * nextZoom),
      y: Math.round(vh / 2 - (pos.y + 120) * nextZoom),
    });
  };

  const handleOpenEdit = (node: QuestionTreeNode) => {
    setEditingNode(node);
    setDraftPrompt(node.prompt);
    setDraftSubtext(node.subtext || '');
    setDraftOptions(node.options.map((o) => ({ ...o })));
    setEditError(null);
  };

  const handleSaveNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNode) return;

    const promptCheck = validateMeaningfulText(draftPrompt, {
      minChars: 4,
      label: 'Question prompt',
    });
    if (!promptCheck.valid) {
      setEditError(promptCheck.error || 'Enter a valid prompt.');
      return;
    }

    for (let i = 0; i < draftOptions.length; i += 1) {
      const optCheck = validateMeaningfulText(draftOptions[i].title, {
        minChars: 2,
        label: `Option #${i + 1}`,
      });
      if (!optCheck.valid) {
        setEditError(optCheck.error || `Option #${i + 1} is invalid.`);
        return;
      }
    }

    setEditError(null);
    setSaving(true);
    try {
      const updated = await api.onboarding.updateQuestionNode(editingNode.id, {
        prompt: draftPrompt.trim(),
        subtext: draftSubtext.trim(),
        options: draftOptions,
      });
      setNodes((prev) =>
        prev.map((n) => (n.id === editingNode.id ? { ...n, ...updated } : n)),
      );
      showToast(`Saved "${editingNode.id}" & updated flow lines`, 'verified');
      setEditingNode(null);
    } catch (err: any) {
      setEditError(err.message || 'Could not save question node');
    } finally {
      setSaving(false);
    }
  };

  const handleResetNode = async (nodeId: string) => {
    try {
      const restored = await api.onboarding.resetQuestionNode(nodeId);
      setNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, ...restored } : n)),
      );
      showToast(`Reset "${nodeId}" to built-in default`, 'brand');
      if (editingNode?.id === nodeId) {
        setEditingNode(null);
      }
    } catch (err: any) {
      showToast(err.message || 'Could not reset question node', 'risk');
    }
  };

  if (loading) {
    return (
      <div className="prism-card space-y-3 rounded-2xl p-6">
        <div className="skeleton h-6 w-1/3 rounded" />
        <div className="skeleton h-[420px] w-full rounded-2xl" />
      </div>
    );
  }

  const hasFocus = Boolean(hoveredEdgeKey || tracedEdges.length > 0);

  return (
    <div className="space-y-3">
      {/* Top Figma / ERD Canvas Toolbar */}
      <div className="prism-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-pri">
            <GitBranch
              className="h-4 w-4"
              style={{ color: 'var(--brand-soft-fg)' }}
            />
            <span>Question Flow Tree Map ({nodes.length} nodes)</span>
          </div>

          <div className="hidden h-4 w-px bg-[var(--border-default)] sm:block" />

          <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-sec">
            {[
              { label: 'Main Path', color: '#6F8CFA' },
              { label: 'Traction Fork', color: '#F59E0B' },
              { label: 'Finish', color: '#10B981' },
            ].map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {tracedEdges.length > 0 && (
            <button
              type="button"
              onClick={() => setTracedEdges([])}
              className="btn-ghost inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Trace ({tracedEdges.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleCenterOnNode('current_stage')}
            className="btn-ghost inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold"
            title="Jump straight to the 3-way stage fork"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Jump to Fork</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const autoPos = computeAutoLayout(nodes, entryNodeId);
              setPositions(autoPos);
              fitViewToForkOrAll(autoPos, nodes, 'all');
            }}
            className="btn-ghost inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold"
            title="Reset node coordinates to auto-aligned tree"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Auto-Layout</span>
          </button>

          <button
            type="button"
            onClick={() => fitViewToForkOrAll(positions, nodes, 'all')}
            className="btn-ghost inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold"
            title="Fit entire question tree in view"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fit All</span>
          </button>

          <div className="subtle-bg inline-flex h-8 items-center rounded-xl border border-def px-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="rounded-lg p-1 text-sec hover:text-pri"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="tabular-nums min-w-[44px] text-center text-[11.5px] font-semibold text-pri">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="rounded-lg p-1 text-sec hover:text-pri"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Trace Breadcrumb Strip (when user clicks options to trace path) */}
      {tracedEdges.length > 0 && (
        <div className="prism-card flex flex-wrap items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs">
          <span className="font-semibold text-mut">Traced Path:</span>
          {tracedEdges.map((step, i) => (
            <React.Fragment key={step.edgeKey}>
              {i === 0 && (
                <button
                  type="button"
                  onClick={() => handleCenterOnNode(step.fromId)}
                  className="mono pill-neutral rounded-md px-2 py-0.5 font-semibold hover:opacity-80"
                >
                  {step.fromId}
                </button>
              )}
              <span className="text-mut">→ “{step.optionTitle}” →</span>
              <button
                type="button"
                onClick={() => handleCenterOnNode(step.toId)}
                className="mono pill-brand rounded-md px-2 py-0.5 font-semibold hover:opacity-80"
              >
                {step.toId}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Interactive Figma / pgAdmin-style Dot-Grid ERD Canvas */}
      <div
        ref={canvasRef}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          dragRef.current = {
            kind: 'pan',
            startX: e.clientX,
            startY: e.clientY,
            origPanX: pan.x,
            origPanY: pan.y,
          };
          setIsPanning(true);
        }}
        className={`prism-card relative h-[68vh] min-h-[540px] max-h-[820px] w-full select-none overflow-hidden rounded-3xl ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(circle, var(--border-specular) 1px, transparent 1px)',
          backgroundSize: `${Math.max(12, 22 * zoom)}px ${Math.max(12, 22 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* Bottom-left micro controls & hover inspector */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="prism-select-menu pointer-events-auto rounded-xl px-3 py-1.5 text-[11.5px] text-sec">
            {hoveredEdge ? (
              <span>
                <strong className="mono text-pri">{hoveredEdge.fromId}</strong>
                {' · '}“{hoveredEdge.optionTitle}”{' → '}
                <strong className="mono text-pri">{hoveredEdge.toId}</strong>
              </span>
            ) : (
              <span>
                Drag canvas to pan · Drag node header to move · Scroll or pinch to zoom · Click any answer row to trace branch
              </span>
            )}
          </div>
        </div>

        {/* Scaled & Panned World Transform Layer */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: worldBounds.width,
            height: worldBounds.height,
          }}
          className="relative"
        >
          {/* SVG Cubic Bezier Edge Layer */}
          <svg
            width={worldBounds.width}
            height={worldBounds.height}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            <defs>
              <marker
                id="erd-arrow-main"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#6F8CFA" />
              </marker>
              <marker
                id="erd-arrow-traction"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#F59E0B" />
              </marker>
              <marker
                id="erd-arrow-terminal"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#10B981" />
              </marker>
            </defs>

            {edges.map((edge) => {
              const fromPos = positions[edge.fromId];
              const toPos = positions[edge.toId];
              if (!fromPos || !toPos) return null;

              const x1 = fromPos.x + NODE_WIDTH;
              const y1 = fromPos.y + BODY_TOP + edge.optionIndex * ROW_HEIGHT + ROW_HEIGHT / 2;
              const x2 = toPos.x - 4;
              const y2 = toPos.y + HEADER_HEIGHT / 2;

              const dx = Math.abs(x2 - x1);
              const ctrlOffset =
                x2 >= x1
                  ? Math.max(55, Math.min(180, dx * 0.45))
                  : Math.max(90, dx * 0.4);
              const d = `M ${x1} ${y1} C ${x1 + ctrlOffset} ${y1}, ${x2 - ctrlOffset} ${y2}, ${x2} ${y2}`;

              const isHovered = hoveredEdgeKey === edge.key;
              const isTraced = tracedEdgeKeys.has(edge.key);
              const active = isHovered || isTraced;
              const strokeColor =
                edge.branchKind === 'terminal'
                  ? '#10B981'
                  : edge.branchKind === 'traction'
                    ? '#F59E0B'
                    : '#6F8CFA';
              const markerId =
                edge.branchKind === 'terminal'
                  ? 'url(#erd-arrow-terminal)'
                  : edge.branchKind === 'traction'
                    ? 'url(#erd-arrow-traction)'
                    : 'url(#erd-arrow-main)';

              return (
                <g key={edge.key}>
                  {/* Wide invisible hit target so users can hover edges directly */}
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    className="pointer-events-auto cursor-pointer"
                    onMouseEnter={() => setHoveredEdgeKey(edge.key)}
                    onMouseLeave={() =>
                      setHoveredEdgeKey((k) => (k === edge.key ? null : k))
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTraceOption(edge);
                    }}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={active ? 3 : 1.75}
                    strokeOpacity={hasFocus ? (active ? 1 : 0.2) : 0.68}
                    markerEnd={markerId}
                    className="transition-opacity duration-150"
                  />
                </g>
              );
            })}
          </svg>

          {/* Draggable ERD Question Table Nodes */}
          {nodes.map((node) => {
            const pos = positions[node.id];
            if (!pos) return null;
            const meta = PHASE_META[node.phase] || PHASE_META.idea_branch;
            const isHighlighted =
              tracedNodeIds.has(node.id) ||
              hoveredEdge?.fromId === node.id ||
              hoveredEdge?.toId === node.id;

            return (
              <div
                key={node.id}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: NODE_WIDTH,
                }}
                className={`prism-card absolute rounded-[14px] transition-shadow ${
                  isHighlighted ? 'ring-2 ring-[var(--brand-solid)] shadow-2xl' : ''
                }`}
              >
                {/* Left Input Port Dot (or Entry Green Dot) */}
                <span
                  title={
                    node.id === entryNodeId
                      ? 'Entry point'
                      : `Input port (${node.id})`
                  }
                  className="absolute -left-[6px] top-[11px] z-10 h-3 w-3 rounded-full border-2 border-[var(--bg-surface)]"
                  style={{
                    backgroundColor:
                      node.id === entryNodeId ? '#10B981' : meta.dot,
                  }}
                />

                {/* Fixed 34px Draggable Header */}
                <div
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragRef.current = {
                      kind: 'node',
                      nodeId: node.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: pos.x,
                      origY: pos.y,
                    };
                  }}
                  style={{ height: HEADER_HEIGHT }}
                  className="subtle-bg flex cursor-move items-center justify-between gap-2 rounded-t-[13px] border-b border-def px-2.5"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <GripHorizontal className="h-3.5 w-3.5 shrink-0 text-mut" />
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                    <span className="mono truncate text-[11px] font-bold text-pri">
                      {node.id}
                    </span>
                    {node.isCustomized && (
                      <span className="pill-verified rounded px-1 py-0.2 text-[9.5px] font-semibold">
                        edited
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    {node.isCustomized && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetNode(node.id);
                        }}
                        title="Reset to built-in default"
                        className="rounded p-1 text-mut hover:bg-[var(--bg-hover)] hover:text-pri"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEdit(node);
                      }}
                      title={`Edit ${node.id}`}
                      className="rounded p-1 text-mut hover:bg-[var(--bg-hover)] hover:text-pri"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Fixed 68px Question Prompt */}
                <div
                  style={{ height: PROMPT_HEIGHT }}
                  className="flex flex-col justify-center border-b border-def px-3 py-1.5"
                >
                  <span
                    className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: meta.dot }}
                  >
                    {meta.label}
                  </span>
                  <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-pri">
                    {node.prompt}
                  </p>
                </div>

                {/* Option Rows (exact 38px each to align output port dots to SVG paths) */}
                <div>
                  {node.type === 'milestone' ? (
                    (() => {
                      const edgeKey = `${node.id}:continue`;
                      const edgeObj = edges.find((e) => e.key === edgeKey);
                      const rowActive =
                        hoveredEdgeKey === edgeKey || tracedEdgeKeys.has(edgeKey);
                      return (
                        <div
                          style={{ height: ROW_HEIGHT }}
                          onMouseEnter={() => setHoveredEdgeKey(edgeKey)}
                          onMouseLeave={() =>
                            setHoveredEdgeKey((k) => (k === edgeKey ? null : k))
                          }
                          onClick={() => edgeObj && handleTraceOption(edgeObj)}
                          className={`relative flex cursor-pointer items-center justify-between gap-2 rounded-b-[13px] px-3 text-[11.5px] transition ${
                            rowActive ? 'bg-[var(--brand-soft-bg)]' : 'hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <span className="truncate font-medium text-pri">
                            Continue milestone
                          </span>
                          <span className="mono shrink-0 text-[10.5px] text-mut">
                            → {node.defaultNextNodeId}
                          </span>
                          <span
                            className="absolute -right-[5px] top-1/2 z-10 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-[var(--bg-surface)]"
                            style={{ backgroundColor: '#6F8CFA' }}
                          />
                        </div>
                      );
                    })()
                  ) : (
                    (node.options || []).map((opt, idx) => {
                      const edgeKey = `${node.id}:${opt.id}`;
                      const edgeObj = edges.find((e) => e.key === edgeKey);
                      const isLast = idx === node.options.length - 1;
                      const rowActive =
                        hoveredEdgeKey === edgeKey || tracedEdgeKeys.has(edgeKey);
                      const portColor =
                        edgeObj?.branchKind === 'terminal'
                          ? '#10B981'
                          : edgeObj?.branchKind === 'traction'
                            ? '#F59E0B'
                            : '#6F8CFA';

                      return (
                        <div
                          key={opt.id}
                          style={{ height: ROW_HEIGHT }}
                          onMouseEnter={() => setHoveredEdgeKey(edgeKey)}
                          onMouseLeave={() =>
                            setHoveredEdgeKey((k) => (k === edgeKey ? null : k))
                          }
                          onClick={() => edgeObj && handleTraceOption(edgeObj)}
                          className={`relative flex cursor-pointer items-center justify-between gap-2 px-3 text-[11.5px] transition ${
                            !isLast ? 'border-b border-def' : 'rounded-b-[13px]'
                          } ${
                            rowActive
                              ? 'bg-[var(--brand-soft-bg)]'
                              : 'hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate font-medium text-pri">
                            <span className="mono mr-1 text-mut">{opt.number}.</span>
                            {opt.title}
                          </span>
                          <span
                            className="mono shrink-0 text-[10.5px] font-semibold"
                            style={{ color: portColor }}
                          >
                            {opt.nextNodeId === 'COMPLETED'
                              ? 'END'
                              : opt.nextNodeId.replace(/_/g, ' ').slice(0, 12)}
                          </span>
                          <span
                            className="absolute -right-[5px] top-1/2 z-10 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-[var(--bg-surface)]"
                            style={{ backgroundColor: portColor }}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}

          {/* Terminal COMPLETED Node */}
          {positions['COMPLETED'] && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                left: positions['COMPLETED'].x,
                top: positions['COMPLETED'].y,
                width: NODE_WIDTH,
              }}
              className={`prism-card absolute rounded-[14px] ${
                tracedNodeIds.has('COMPLETED') || hoveredEdge?.toId === 'COMPLETED'
                  ? 'ring-2 ring-[var(--verified-solid)] shadow-2xl'
                  : ''
              }`}
            >
              <span
                className="absolute -left-[6px] top-[11px] z-10 h-3 w-3 rounded-full border-2 border-[var(--bg-surface)]"
                style={{ backgroundColor: '#10B981' }}
              />
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const cur = positions['COMPLETED'];
                  dragRef.current = {
                    kind: 'node',
                    nodeId: 'COMPLETED',
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: cur.x,
                    origY: cur.y,
                  };
                }}
                style={{ height: HEADER_HEIGHT }}
                className="subtle-bg flex cursor-move items-center gap-1.5 rounded-t-[13px] border-b border-def px-2.5"
              >
                <GripHorizontal className="h-3.5 w-3.5 text-mut" />
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                <span className="mono text-[11px] font-bold text-pri">
                  COMPLETED
                </span>
              </div>
              <div
                style={{ height: PROMPT_HEIGHT }}
                className="flex flex-col justify-center border-b border-def px-3"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#10B981]">
                  Workspace Created
                </span>
                <p className="text-[12px] font-semibold text-pri">
                  Generates brief, scorecard &amp; initial risks
                </p>
              </div>
              <div
                style={{ height: ROW_HEIGHT }}
                className="flex items-center gap-2 px-3 text-[11.5px] font-medium"
                >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                <span className="text-sec">Redirects founder to /projects/[id]</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inline Question Node Editor Modal */}
      {editingNode && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          onClick={() => setEditingNode(null)}
        >
          <form
            onSubmit={handleSaveNode}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="prism-card animate-in max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-def pb-3">
              <div>
                <span className="mono text-[11.5px] font-semibold text-mut">
                  Editing Node: {editingNode.id}
                </span>
                <h3 className="text-base font-semibold text-pri">
                  Edit Question &amp; Branch Targets
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingNode(null)}
                aria-label="Close editor"
                className="rounded-lg p-1.5 text-mut hover:text-pri"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="pill-risk rounded-xl p-2.5 text-xs font-semibold">
                {editError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Question Prompt *
              </label>
              <textarea
                rows={2}
                value={draftPrompt}
                onChange={(e) => setDraftPrompt(e.target.value)}
                className="input-field w-full rounded-xl p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Helper Subtext (Optional)
              </label>
              <input
                type="text"
                value={draftSubtext}
                onChange={(e) => setDraftSubtext(e.target.value)}
                className="input-field w-full rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            {draftOptions.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-sec">
                  Answer Options &amp; Next Question Routing
                </p>
                {draftOptions.map((opt, idx) => (
                  <div
                    key={opt.id}
                    className="subtle-bg space-y-2 rounded-2xl border border-def p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-mut">
                          Option #{idx + 1} Title *
                        </label>
                        <input
                          type="text"
                          value={opt.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftOptions((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, title: val } : o,
                              ),
                            );
                          }}
                          className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-mut">
                          When Chosen → Go To
                        </label>
                        <PrismSelect
                          value={opt.nextNodeId}
                          onChange={(nextVal) =>
                            setDraftOptions((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, nextNodeId: nextVal } : o,
                              ),
                            )
                          }
                          options={targetSelectOptions}
                          ariaLabel={`Next node for option ${idx + 1}`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-mut">
                        Option Subtitle
                      </label>
                      <input
                        type="text"
                        value={opt.subtitle || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftOptions((prev) =>
                            prev.map((o, i) =>
                              i === idx ? { ...o, subtitle: val } : o,
                            ),
                          );
                        }}
                        className="input-field w-full rounded-xl px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-def pt-3">
              {editingNode.isCustomized ? (
                <button
                  type="button"
                  onClick={() => handleResetNode(editingNode.id)}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset to Default</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNode(null)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Question'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
