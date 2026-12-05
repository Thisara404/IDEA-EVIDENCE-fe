'use client';

import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Expand,
  GitBranch,
  GripHorizontal,
  History,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { validateMeaningfulText } from '../../lib/validation';
import { useConfirm } from '../ui/ConfirmModal';
import { PrismSelect } from '../ui/PrismSelect';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SlideOverDrawer } from '../ui/SlideOverDrawer';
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

interface SurveyScenarioNode {
  id: string;
  title: string;
  subtitle?: string;
  nextNodeId?: string;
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
  customScenarios?: SurveyScenarioNode[];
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

interface TreeVersionSummary {
  versionNumber: number;
  versionTag: string;
  changeType:
    | 'seed'
    | 'json_import'
    | 'question_edit'
    | 'question_reset'
    | 'version_restore';
  summary: string;
  changedNodeIds: string[];
  diff: { added: string[]; modified: string[]; removed: string[] };
  entryNodeId: string;
  nodeCount: number;
  createdByEmail: string;
  createdByName: string;
  isActive: boolean;
  createdAt?: string;
}

const NODE_WIDTH = 280;
const HEADER_HEIGHT = 34;
const PROMPT_HEIGHT = 68;
const BODY_TOP = HEADER_HEIGHT + PROMPT_HEIGHT; // 102px
const ROW_HEIGHT = 38;
const COL_STEP = 360;

const PHASE_PALETTE = [
  '#6F8CFA',
  '#8B5CF6',
  '#F59E0B',
  '#06B6D4',
  '#EC4899',
  '#10B981',
];

const BUILTIN_PHASE_META: Record<string, { label: string; dot: string }> = {
  founder_profile: { label: 'Founder Profile', dot: '#6F8CFA' },
  idea_branch: { label: 'Idea Branch', dot: '#8B5CF6' },
  traction_branch: { label: 'Traction Fork', dot: '#F59E0B' },
  viability_branch: { label: 'Viability & Launch', dot: '#06B6D4' },
  completion: { label: 'Completion', dot: '#10B981' },
};

function getPhaseMeta(phase: string): { label: string; dot: string } {
  if (BUILTIN_PHASE_META[phase]) return BUILTIN_PHASE_META[phase];
  let hash = 0;
  for (let i = 0; i < phase.length; i += 1) {
    hash = (hash * 31 + phase.charCodeAt(i)) >>> 0;
  }
  return {
    label: phase.replace(/_/g, ' '),
    dot: PHASE_PALETTE[hash % PHASE_PALETTE.length],
  };
}

function getNodeHeight(node: QuestionTreeNode | { id: 'COMPLETED' }): number {
  if (!('options' in node)) return BODY_TOP + ROW_HEIGHT;
  const rows = node.type === 'milestone' ? 1 : Math.max(1, node.options.length);
  return BODY_TOP + rows * ROW_HEIGHT;
}

/**
 * Multi-branch topological auto-layout:
 * Places the tree cleanly left-to-right by longest reachable depth, separating
 * divergent branches/phases into distinct vertical lanes so diversified trees fan out without overlap.
 */
function computeAutoLayout(
  nodes: QuestionTreeNode[],
  entryNodeId: string,
): Record<string, { x: number; y: number }> {
  const byId = new Map<string, QuestionTreeNode>();
  for (const n of nodes) byId.set(n.id, n);

  const colMap = new Map<string, number>();
  colMap.set(entryNodeId, 0);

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

  let maxNodeCol = 0;
  for (const n of nodes) {
    if (!colMap.has(n.id)) colMap.set(n.id, 0);
    maxNodeCol = Math.max(maxNodeCol, colMap.get(n.id) ?? 0);
  }
  colMap.set('COMPLETED', Math.max(colMap.get('COMPLETED') ?? maxNodeCol + 1, maxNodeCol + 1));

  // Assign each phase/branch a stable vertical lane index when multiple phases exist in the tree.
  const distinctForkPhases = Array.from(
    new Set(
      nodes
        .map((n) => n.phase)
        .filter(
          (p) =>
            p !== 'founder_profile' &&
            p !== 'idea_branch' &&
            p !== 'viability_branch' &&
            p !== 'completion',
        ),
    ),
  );
  const forkIndexByPhase = new Map<string, number>();
  distinctForkPhases.forEach((p, idx) => forkIndexByPhase.set(p, idx + 1));

  const positions: Record<string, { x: number; y: number }> = {};
  const bucketHeights = new Map<string, number>();

  const orderedNodes = [...nodes].sort(
    (a, b) => (colMap.get(a.id) ?? 0) - (colMap.get(b.id) ?? 0),
  );

  for (const n of orderedNodes) {
    const col = colMap.get(n.id) ?? 0;
    const laneIdx = forkIndexByPhase.get(n.phase) ?? 0;
    const laneKey = `${col}:lane${laneIdx}`;
    const baseY = 48 + laneIdx * 342;
    const usedY = bucketHeights.get(laneKey) ?? baseY;
    positions[n.id] = { x: 48 + col * COL_STEP, y: usedY };
    bucketHeights.set(laneKey, usedY + getNodeHeight(n) + 42);
  }

  const doneCol = colMap.get('COMPLETED') ?? maxNodeCol + 1;
  positions['COMPLETED'] = { x: 48 + doneCol * COL_STEP, y: 48 };

  return positions;
}

function downloadJsonFile(data: any, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const CHANGE_TYPE_LABELS: Record<
  TreeVersionSummary['changeType'],
  { label: string; badge: string }
> = {
  seed: { label: 'Initial Seed', badge: 'pill-neutral' },
  json_import: { label: 'JSON Import', badge: 'pill-brand' },
  question_edit: { label: 'Question Edit', badge: 'pill-unverified' },
  question_reset: { label: 'Question Reset', badge: 'pill-neutral' },
  version_restore: { label: 'Restored Snapshot', badge: 'pill-verified' },
};

export function QuestionsMapView() {
  const { showToast } = useToast();
  const { confirm } = useConfirm();

  const [nodes, setNodes] = useState<QuestionTreeNode[]>([]);
  const [entryNodeId, setEntryNodeId] = useState('founder_starting_point');
  const [activeVersion, setActiveVersion] = useState<any>({
    versionNumber: 1,
    versionTag: 'v1',
    summary: 'Initial built-in Question Tree baseline',
  });
  const [totalVersions, setTotalVersions] = useState(1);
  const [loading, setLoading] = useState(true);

  // Canvas viewport & full screen state
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [zoom, setZoom] = useState(0.78);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  // Pointer & multi-touch pinch interaction state
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    worldCenterX: number;
    worldCenterY: number;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<
    | {
        kind: 'pan';
        pointerId: number;
        startX: number;
        startY: number;
        origPanX: number;
        origPanY: number;
        moved: boolean;
      }
    | {
        kind: 'node';
        pointerId: number;
        nodeId: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        moved: boolean;
      }
    | null
  >(null);
  const [isPanning, setIsPanning] = useState(false);

  // Branch highlight & interactive trace state
  const [hoveredEdgeKey, setHoveredEdgeKey] = useState<string | null>(null);
  const [tracedEdges, setTracedEdges] = useState<
    Array<{ edgeKey: string; fromId: string; toId: string; optionTitle: string }>
  >([]);

  // Question-by-Question Editor modal state
  const [editingNode, setEditingNode] = useState<QuestionTreeNode | null>(null);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [draftSubtext, setDraftSubtext] = useState('');
  const [draftOptions, setDraftOptions] = useState<SurveyOptionNode[]>([]);
  const [draftScenarios, setDraftScenarios] = useState<SurveyScenarioNode[]>([]);
  const [draftChangeNote, setDraftChangeNote] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // JSON Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [importSummary, setImportSummary] = useState('');
  const [importing, setImporting] = useState(false);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  // Version History drawer state
  const [historyOpen, setHistoryOpen] = useState(false);
  const [versionsList, setVersionsList] = useState<TreeVersionSummary[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);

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
        const forkNode = posMap['idea_category'] || posMap[entryNodeId] || { x: 48, y: 48 };
        const z = 0.78;
        const nextPan = {
          x: Math.max(-forkNode.x * z + 40, 28 - forkNode.x * z + 260),
          y: 28,
        };
        zoomRef.current = z;
        panRef.current = nextPan;
        setZoom(z);
        setPan(nextPan);
        return;
      }

      const nextZoom = Number(
        Math.max(0.28, Math.min(1.05, Math.min(vw / worldW, vh / worldH))).toFixed(2),
      );
      const nextPan = {
        x: Math.round((vw - (maxX - minX) * nextZoom) / 2 - minX * nextZoom),
        y: Math.round((vh - (maxY - minY) * nextZoom) / 2 - minY * nextZoom),
      };
      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setZoom(nextZoom);
      setPan(nextPan);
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
      if (res.activeVersion) setActiveVersion(res.activeVersion);
      if (typeof res.totalVersions === 'number') setTotalVersions(res.totalVersions);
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

  // Escape exits Full Screen mode cleanly when sub-modals are closed.
  useEffect(() => {
    if (!isFullScreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editingNode && !importOpen && !historyOpen) {
        setIsFullScreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullScreen, editingNode, importOpen, historyOpen]);

  // Non-passive wheel + multi-touch listeners so scroll / Ctrl+Wheel / 2-finger pinch zoom the canvas cleanly on desktop & mobile without zooming the browser page.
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
      const nextZoom = Math.max(0.25, Math.min(1.6, Number((curZoom + delta).toFixed(2))));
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

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, [loading, isFullScreen]);

  // Global mouse/touch/pointer tracking for smooth 1-finger panning, node dragging, and 2-finger pinch-zoom
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!activePointersRef.current.has(e.pointerId)) return;
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pinchRef.current && activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.max(8, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const ratio = dist / pinchRef.current.startDist;
        const nextZoom = Math.max(
          0.25,
          Math.min(1.6, Number((pinchRef.current.startZoom * ratio).toFixed(3))),
        );
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
        const nextPan = {
          x: Math.round(midX - pinchRef.current.worldCenterX * nextZoom),
          y: Math.round(midY - pinchRef.current.worldCenterY * nextZoom),
        };
        zoomRef.current = nextZoom;
        panRef.current = nextPan;
        setZoom(nextZoom);
        setPan(nextPan);
        return;
      }

      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;

      if (!d.moved) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 5) return;
        d.moved = true;
        suppressClickRef.current = true;
        if (d.kind === 'pan') setIsPanning(true);
      }

      if (d.kind === 'pan') {
        const nextPan = {
          x: d.origPanX + (e.clientX - d.startX),
          y: d.origPanY + (e.clientY - d.startY),
        };
        panRef.current = nextPan;
        setPan(nextPan);
      } else if (d.kind === 'node') {
        const dx = (e.clientX - d.startX) / zoomRef.current;
        const dy = (e.clientY - d.startY) / zoomRef.current;
        setPositions((prev) => ({
          ...prev,
          [d.nodeId]: {
            x: Math.max(0, Math.round(d.origX + dx)),
            y: Math.max(0, Math.round(d.origY + dy)),
          },
        }));
      }
    };

    const onEnd = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);

      if (pinchRef.current) {
        if (activePointersRef.current.size < 2) {
          pinchRef.current = null;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 60);
        }
        if (activePointersRef.current.size === 1) {
          const [remId, remPt] = Array.from(activePointersRef.current.entries())[0];
          dragRef.current = {
            kind: 'pan',
            pointerId: remId,
            startX: remPt.x,
            startY: remPt.y,
            origPanX: panRef.current.x,
            origPanY: panRef.current.y,
            moved: true,
          };
          setIsPanning(true);
        } else {
          dragRef.current = null;
          setIsPanning(false);
        }
        return;
      }

      const d = dragRef.current;
      if (d && d.pointerId === e.pointerId) {
        const wasMoved = d.moved;
        dragRef.current = null;
        setIsPanning(false);
        if (wasMoved) {
          suppressClickRef.current = true;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 60);
        } else {
          suppressClickRef.current = false;
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, []);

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
      maxX = Math.max(maxX, p.x + NODE_WIDTH + 320);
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

  // Live pre-validation for the JSON Import modal
  const importAnalysis = useMemo(() => {
    const raw = importJsonText.trim();
    if (!raw) {
      return { valid: false, error: null, nodeCount: 0, scenarioCount: 0, entry: '' };
    }
    try {
      const parsed = JSON.parse(raw);
      const candidateNodes: any[] = Array.isArray(parsed) ? parsed : parsed?.nodes;
      if (!Array.isArray(candidateNodes) || candidateNodes.length === 0) {
        return {
          valid: false,
          error: 'JSON must be a non-empty array of nodes or an object with "nodes": [...].',
          nodeCount: 0,
          scenarioCount: 0,
          entry: '',
        };
      }
      const nextMap = new Map<string, any>();
      if (importMode === 'merge') {
        for (const existing of nodes) nextMap.set(existing.id, existing);
      }
      let scenarioCount = 0;
      for (let i = 0; i < candidateNodes.length; i += 1) {
        const cn = candidateNodes[i];
        if (!cn?.id || !cn?.prompt) {
          return {
            valid: false,
            error: `Node #${i + 1} is missing required "id" or "prompt".`,
            nodeCount: candidateNodes.length,
            scenarioCount: 0,
            entry: '',
          };
        }
        nextMap.set(String(cn.id).trim(), cn);
        if (Array.isArray(cn.customScenarios)) {
          scenarioCount += cn.customScenarios.length;
        }
      }

      const broken: string[] = [];
      for (const n of Array.from(nextMap.values())) {
        const def = String(n.defaultNextNodeId || 'COMPLETED').trim();
        if (def !== 'COMPLETED' && !nextMap.has(def)) {
          broken.push(`${n.id} -> ${def}`);
        }
        if (Array.isArray(n.options)) {
          for (const opt of n.options) {
            const nxt = String(opt?.nextNodeId || def).trim();
            if (nxt !== 'COMPLETED' && !nextMap.has(nxt)) {
              broken.push(`${n.id}("${opt?.title}") -> ${nxt}`);
            }
          }
        }
      }
      if (broken.length > 0) {
        return {
          valid: false,
          error: `Broken nextNodeId reference(s): ${broken.slice(0, 3).join(', ')}`,
          nodeCount: candidateNodes.length,
          scenarioCount,
          entry: parsed?.entryNodeId || '',
        };
      }
      return {
        valid: true,
        error: null,
        nodeCount: candidateNodes.length,
        scenarioCount,
        entry: parsed?.entryNodeId || '',
      };
    } catch (err: any) {
      return {
        valid: false,
        error: `JSON Syntax Error: ${err.message}`,
        nodeCount: 0,
        scenarioCount: 0,
        entry: '',
      };
    }
  }, [importJsonText, importMode, nodes]);

  const handleTraceOption = (edge: EdgeDef) => {
    if (suppressClickRef.current) return;
    setTracedEdges((prev) => {
      const existingIdx = prev.findIndex((t) => t.edgeKey === edge.key);
      if (existingIdx !== -1) {
        return prev.slice(0, existingIdx);
      }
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
    const nextPan = {
      x: Math.round(vw / 2 - (pos.x + NODE_WIDTH / 2) * nextZoom),
      y: Math.round(vh / 2 - (pos.y + 120) * nextZoom),
    };
    zoomRef.current = nextZoom;
    panRef.current = nextPan;
    setZoom(nextZoom);
    setPan(nextPan);
  };

  const handleExportJson = async () => {
    try {
      const exported = await api.onboarding.exportQuestionTree();
      downloadJsonFile(
        exported,
        `idea-evidence-questions-${exported.versionTag || 'v1'}.json`,
      );
      showToast(
        `Exported Question Tree (${exported.versionTag || 'v1'}) as JSON`,
        'verified',
      );
    } catch (err: any) {
      showToast(err.message || 'Could not export JSON', 'risk');
    }
  };

  const handleCopyCurrentJson = async () => {
    try {
      const exported = await api.onboarding.exportQuestionTree();
      await navigator.clipboard.writeText(JSON.stringify(exported, null, 2));
      showToast('Copied current Question Tree JSON to clipboard', 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not copy JSON', 'risk');
    }
  };

  const handleJsonFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportJsonText(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importAnalysis.valid) return;
    setImporting(true);
    try {
      const parsed = JSON.parse(importJsonText);
      const parsedNodes = Array.isArray(parsed) ? parsed : parsed.nodes;
      const res = await api.onboarding.importQuestionTree({
        nodes: parsedNodes,
        mode: importMode,
        entryNodeId: parsed?.entryNodeId || undefined,
        summary:
          importSummary.trim() ||
          parsed?.summary ||
          undefined,
      });
      showToast(
        `Imported ${res.importedCount} node(s) as ${res.version?.versionTag || 'new version'}`,
        'verified',
      );
      setImportOpen(false);
      setImportJsonText('');
      setImportSummary('');
      await loadTree();
    } catch (err: any) {
      showToast(err.message || 'JSON import failed', 'risk');
    } finally {
      setImporting(false);
    }
  };

  const openVersionHistory = async () => {
    setHistoryOpen(true);
    setLoadingVersions(true);
    try {
      const list = await api.onboarding.listQuestionTreeVersions();
      setVersionsList(Array.isArray(list) ? list : []);
    } catch (err: any) {
      showToast(err.message || 'Could not load version history', 'risk');
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleDownloadVersion = async (versionNumber: number) => {
    try {
      const snap = await api.onboarding.getQuestionTreeVersion(versionNumber);
      downloadJsonFile(
        snap,
        `idea-evidence-questions-v${versionNumber}.json`,
      );
      showToast(`Downloaded snapshot v${versionNumber}`, 'verified');
    } catch (err: any) {
      showToast(err.message || 'Could not download version snapshot', 'risk');
    }
  };

  const handleRestoreVersion = async (ver: TreeVersionSummary) => {
    const ok = await confirm({
      title: `Restore ${ver.versionTag}?`,
      message: `Create a new active version from ${ver.versionTag} ("${ver.summary}")? Your full version history stays preserved.`,
      confirmLabel: `Restore ${ver.versionTag}`,
      tone: 'brand',
    });
    if (!ok) return;

    setRestoringVersion(ver.versionNumber);
    try {
      const res = await api.onboarding.restoreQuestionTreeVersion(ver.versionNumber);
      showToast(
        `Restored ${res.restoredFrom} as active ${res.version?.versionTag}`,
        'verified',
      );
      setHistoryOpen(false);
      await loadTree();
    } catch (err: any) {
      showToast(err.message || 'Could not restore version', 'risk');
    } finally {
      setRestoringVersion(null);
    }
  };

  const handleOpenEdit = (node: QuestionTreeNode) => {
    setEditingNode(node);
    setDraftPrompt(node.prompt);
    setDraftSubtext(node.subtext || '');
    setDraftOptions(node.options.map((o) => ({ ...o })));
    setDraftScenarios(
      Array.isArray(node.customScenarios)
        ? node.customScenarios.map((s) => ({ ...s }))
        : [],
    );
    setDraftChangeNote('');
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
      const cleanedScenarios = draftScenarios
        .filter((s) => s.title.trim())
        .map((s, idx) => ({
          id: s.id.trim() || `scenario_${idx + 1}`,
          title: s.title.trim(),
          subtitle: s.subtitle?.trim() || '',
          nextNodeId: s.nextNodeId || undefined,
        }));

      const updated = await api.onboarding.updateQuestionNode(editingNode.id, {
        prompt: draftPrompt.trim(),
        subtext: draftSubtext.trim(),
        options: draftOptions,
        customScenarios: cleanedScenarios,
        changeNote: draftChangeNote.trim() || undefined,
      });
      setNodes((prev) =>
        prev.map((n) => (n.id === editingNode.id ? { ...n, ...updated } : n)),
      );
      if (updated.version) {
        setActiveVersion(updated.version);
        setTotalVersions((c) => c + 1);
      }
      showToast(
        `Saved "${editingNode.id}" as ${updated.version?.versionTag || 'new version'}`,
        'verified',
      );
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
      if (restored.version) {
        setActiveVersion(restored.version);
        setTotalVersions((c) => c + 1);
      }
      showToast(`Reset "${nodeId}" to default`, 'brand');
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
    <div
      className={
        isFullScreen
          ? 'fixed inset-0 z-[80] flex flex-col gap-3 p-3 sm:p-4'
          : 'space-y-3'
      }
      style={isFullScreen ? { backgroundColor: 'var(--bg-canvas)' } : undefined}
    >
      {/* Top Figma / ERD Canvas Toolbar */}
      <div className="prism-card flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-pri">
            <GitBranch
              className="h-4 w-4"
              style={{ color: 'var(--brand-soft-fg)' }}
            />
            <span>Question Flow Tree Map ({nodes.length} nodes)</span>
            <span className="mono pill-brand rounded-full px-2 py-0.5 text-[11px] font-semibold">
              {activeVersion?.versionTag || 'v1'}
            </span>
          </div>

          <div className="hidden h-4 w-px bg-[var(--border-default)] lg:block" />

          <div className="hidden flex-wrap items-center gap-3 text-[11.5px] text-sec xl:flex">
            {[
              { label: 'Main Path', color: '#6F8CFA' },
              { label: 'Traction / Branch Fork', color: '#F59E0B' },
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
            onClick={handleExportJson}
            className="btn-ghost inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold"
            title="Download full Questions & Scenarios JSON"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="btn-ghost inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold"
            title="Import new Questions & Scenarios JSON (Merge or Replace)"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={openVersionHistory}
            className="btn-ghost inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold"
            title="View JSON & question-by-question version history"
          >
            <History className="h-3.5 w-3.5" />
            <span>History ({totalVersions})</span>
          </button>

          <div className="hidden h-4 w-px bg-[var(--border-default)] sm:block" />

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
            <span className="hidden sm:inline">Auto-Layout</span>
          </button>

          <button
            type="button"
            onClick={() => fitViewToForkOrAll(positions, nodes, 'all')}
            className="btn-ghost inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold"
            title="Fit entire question tree in view"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Fit All</span>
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

          <button
            type="button"
            onClick={() => setIsFullScreen((f) => !f)}
            className="btn-brand inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            title={isFullScreen ? 'Exit Full Screen (Esc)' : 'Expand ERD Map Full Screen'}
          >
            {isFullScreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Full Screen</span>
              </>
            ) : (
              <>
                <Expand className="h-3.5 w-3.5" />
                <span>Full Screen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live Trace Breadcrumb Strip */}
      {tracedEdges.length > 0 && (
        <div className="prism-card flex shrink-0 flex-wrap items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs">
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
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          const target = e.target as HTMLElement | null;
          if (target?.closest('button, a, input, select, textarea')) return;

          activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

          if (activePointersRef.current.size >= 2) {
            dragRef.current = null;
            setIsPanning(false);
            suppressClickRef.current = true;
            const pts = Array.from(activePointersRef.current.values());
            const rect = canvasRef.current?.getBoundingClientRect();
            if (!rect) return;
            const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
            const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
            pinchRef.current = {
              startDist: Math.max(8, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
              startZoom: zoomRef.current,
              worldCenterX: (midX - panRef.current.x) / zoomRef.current,
              worldCenterY: (midY - panRef.current.y) / zoomRef.current,
            };
            return;
          }

          const dragHandle = target?.closest('[data-node-drag]') as HTMLElement | null;
          const dragNodeId = dragHandle?.getAttribute('data-node-drag');
          const curNodePos = dragNodeId ? positions[dragNodeId] : null;
          if (dragNodeId && curNodePos) {
            dragRef.current = {
              kind: 'node',
              pointerId: e.pointerId,
              nodeId: dragNodeId,
              startX: e.clientX,
              startY: e.clientY,
              origX: curNodePos.x,
              origY: curNodePos.y,
              moved: false,
            };
            return;
          }

          dragRef.current = {
            kind: 'pan',
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origPanX: panRef.current.x,
            origPanY: panRef.current.y,
            moved: false,
          };
        }}
        className={`prism-card relative w-full touch-none select-none overflow-hidden rounded-3xl ${
          isFullScreen
            ? 'min-h-0 flex-1'
            : 'h-[72dvh] min-h-[440px] max-h-[820px] sm:h-[68vh] sm:min-h-[540px]'
        } ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{
          backgroundImage:
            'radial-gradient(circle, var(--border-specular) 1px, transparent 1px)',
          backgroundSize: `${Math.max(12, 22 * zoom)}px ${Math.max(12, 22 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* Bottom inspector & mobile touch zoom controls */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-end justify-between gap-2">
          <div className="prism-select-menu pointer-events-auto rounded-xl px-3 py-1.5 text-[11.5px] text-sec">
            {hoveredEdge ? (
              <span>
                <strong className="mono text-pri">{hoveredEdge.fromId}</strong>
                {' · '}“{hoveredEdge.optionTitle}”{' → '}
                <strong className="mono text-pri">{hoveredEdge.toId}</strong>
              </span>
            ) : (
              <>
                <span className="sm:hidden">
                  Drag anywhere to pan · Pinch to zoom · Tap answer to trace
                </span>
                <span className="hidden sm:inline">
                  Drag canvas to pan · Drag node header to move · Scroll or pinch to zoom · Click any answer row to trace branch
                  {isFullScreen ? ' · Esc to exit full screen' : ''}
                </span>
              </>
            )}
          </div>

          <div className="prism-select-menu pointer-events-auto flex items-center gap-1 rounded-xl p-1 sm:hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.12).toFixed(2))))}
              aria-label="Zoom out map"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-pri active:bg-[var(--bg-hover)]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => fitViewToForkOrAll(positions, nodes, 'all')}
              className="h-9 rounded-lg px-2.5 text-xs font-semibold text-pri active:bg-[var(--bg-hover)]"
            >
              Fit ({Math.round(zoom * 100)}%)
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.12).toFixed(2))))}
              aria-label="Zoom in map"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-pri active:bg-[var(--bg-hover)]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scaled & Panned World Transform Layer */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: worldBounds.width,
            height: worldBounds.height,
            willChange: 'transform',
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
            const meta = getPhaseMeta(node.phase);
            const isHighlighted =
              tracedNodeIds.has(node.id) ||
              hoveredEdge?.fromId === node.id ||
              hoveredEdge?.toId === node.id;
            const scenarioCount = node.customScenarios?.length || 0;

            return (
              <div
                key={node.id}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: NODE_WIDTH,
                }}
                className={`prism-card absolute rounded-[14px] transition-shadow ${
                  isHighlighted ? 'ring-2 ring-[var(--brand-solid)] shadow-2xl' : ''
                }`}
              >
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
                  data-node-drag={node.id}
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
                    {scenarioCount > 0 && (
                      <span
                        title={`${scenarioCount} custom scenario(s)`}
                        className="pill-brand rounded px-1 text-[9.5px] font-semibold"
                      >
                        {scenarioCount}S
                      </span>
                    )}
                    {node.isCustomized && (
                      <span className="pill-verified rounded px-1 text-[9.5px] font-semibold">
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

                {/* Option Rows */}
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
                data-node-drag="COMPLETED"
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

      {/* JSON Import Modal (supports File Upload, Paste, Replace/Merge, Scenarios, & Pre-Validation) */}
      {importOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/65 sm:items-center sm:p-4"
          onClick={() => setImportOpen(false)}
        >
          <form
            onSubmit={handleImportSubmit}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="prism-card animate-in max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-def pb-3">
              <div>
                <h3 className="text-base font-semibold text-pri">
                  Import Diversified Questions &amp; Scenarios JSON
                </h3>
                <p className="mt-0.5 text-xs text-sec">
                  Upload or paste your researched JSON tree. Every import creates a
                  tracked version snapshot you can compare or restore anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Close import modal"
                className="rounded-lg p-1.5 text-mut hover:text-pri"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={jsonFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleJsonFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => jsonFileInputRef.current?.click()}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Choose .json File</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCurrentJson}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Current JSON Template</span>
                </button>
              </div>

              <SegmentedControl
                value={importMode}
                onChange={(v) => setImportMode(v as 'replace' | 'merge')}
                options={[
                  {
                    value: 'replace',
                    label: 'Replace Full Map',
                    tooltip: 'Replace the entire tree with your imported diversified JSON',
                  },
                  {
                    value: 'merge',
                    label: 'Merge Nodes',
                    tooltip: 'Update matching question IDs and append new branches',
                  },
                ]}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                Version Change Note (Optional)
              </label>
              <input
                type="text"
                value={importSummary}
                onChange={(e) => setImportSummary(e.target.value)}
                placeholder="e.g., Added bakery, SaaS & marketplace multi-branch scenarios"
                className="input-field w-full rounded-xl px-3.5 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-sec">
                JSON Payload (&#123; &quot;entryNodeId&quot;, &quot;nodes&quot;: [...] &#125;) *
              </label>
              <textarea
                rows={8}
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                placeholder='{"entryNodeId": "founder_starting_point", "nodes": [{"id": "...", "type": "question", "phase": "idea_branch", "prompt": "...", "options": [...], "customScenarios": [...]}]}'
                className="input-field mono w-full rounded-xl p-3 text-xs"
              />
            </div>

            {importJsonText.trim() && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  importAnalysis.valid ? 'pill-verified' : 'pill-risk'
                }`}
              >
                {importAnalysis.valid
                  ? `Ready to import: ${importAnalysis.nodeCount} question node(s)${
                      importAnalysis.scenarioCount > 0
                        ? ` · ${importAnalysis.scenarioCount} custom scenario(s)`
                        : ''
                    } · Mode: ${importMode === 'replace' ? 'Replace Full Map' : 'Merge Nodes'}`
                  : importAnalysis.error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-def pt-3">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={importing || !importAnalysis.valid}
                className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{importing ? 'Importing...' : 'Import & Publish Version'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Version History Drawer (tracks JSON-by-JSON imports and Question-by-Question edits) */}
      <SlideOverDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Question Tree Version History"
        subtitle="Audit every JSON import and single-question edit, download snapshots, or roll back anytime"
      >
        {loadingVersions ? (
          <div className="space-y-3">
            <div className="skeleton h-20 rounded-2xl" />
            <div className="skeleton h-20 rounded-2xl" />
          </div>
        ) : versionsList.length === 0 ? (
          <p className="py-12 text-center text-xs text-mut">
            No version snapshots recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {versionsList.map((ver) => {
              const typeMeta = CHANGE_TYPE_LABELS[ver.changeType] || {
                label: ver.changeType,
                badge: 'pill-neutral',
              };
              const added = ver.diff?.added?.length || 0;
              const modified = ver.diff?.modified?.length || 0;
              const removed = ver.diff?.removed?.length || 0;
              return (
                <div
                  key={ver.versionNumber}
                  className={`subtle-bg space-y-2.5 rounded-2xl border p-4 text-xs ${
                    ver.isActive
                      ? 'border-[var(--brand-solid)]'
                      : 'border-def'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mono font-bold text-pri">
                        {ver.versionTag}
                      </span>
                      {ver.isActive && (
                        <span className="pill-verified rounded-full px-2 py-0.5 text-[11px] font-semibold">
                          Active
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badge}`}
                      >
                        {typeMeta.label}
                      </span>
                    </div>

                    <span className="text-[11px] text-mut">
                      {ver.createdAt
                        ? new Date(ver.createdAt).toLocaleString()
                        : 'Built-in'}
                    </span>
                  </div>

                  <p className="font-medium text-pri">
                    {ver.summary || 'Tree update'}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="pill-neutral tabular-nums rounded px-1.5 py-0.5">
                      {ver.nodeCount} nodes
                    </span>
                    {added > 0 && (
                      <span className="pill-verified tabular-nums rounded px-1.5 py-0.5">
                        +{added} added
                      </span>
                    )}
                    {modified > 0 && (
                      <span className="pill-unverified tabular-nums rounded px-1.5 py-0.5">
                        ~{modified} modified
                      </span>
                    )}
                    {removed > 0 && (
                      <span className="pill-risk tabular-nums rounded px-1.5 py-0.5">
                        -{removed} removed
                      </span>
                    )}
                  </div>

                  {ver.changedNodeIds && ver.changedNodeIds.length > 0 && (
                    <p className="mono line-clamp-2 text-[11px] text-mut">
                      Changed: {ver.changedNodeIds.slice(0, 6).join(', ')}
                      {ver.changedNodeIds.length > 6
                        ? ` +${ver.changedNodeIds.length - 6} more`
                        : ''}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-def pt-2">
                    <span className="text-[11px] text-mut">
                      By {ver.createdByName || ver.createdByEmail || 'Admin'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDownloadVersion(ver.versionNumber)}
                        className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                      >
                        <Download className="h-3 w-3" />
                        <span>JSON</span>
                      </button>
                      {!ver.isActive && (
                        <button
                          type="button"
                          disabled={restoringVersion === ver.versionNumber}
                          onClick={() => handleRestoreVersion(ver)}
                          className="btn-brand inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>
                            {restoringVersion === ver.versionNumber
                              ? 'Restoring...'
                              : 'Restore'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SlideOverDrawer>

      {/* Inline Question-by-Question Editor Modal (with Change Note & Scenarios) */}
      {editingNode && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/65 sm:items-center sm:p-4"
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
                  Edit Question, Branches &amp; Scenarios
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

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-sec">
                  Helper Subtext (Optional)
                </label>
                <input
                  type="text"
                  value={draftSubtext}
                  onChange={(e) => setDraftSubtext(e.target.value)}
                  className="input-field w-full rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-sec">
                  Version Change Note (Optional)
                </label>
                <input
                  type="text"
                  value={draftChangeNote}
                  onChange={(e) => setDraftChangeNote(e.target.value)}
                  placeholder="Why you updated this question..."
                  className="input-field w-full rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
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

            {/* Custom Follow-Up Scenarios Editor */}
            <div className="space-y-2.5 border-t border-def pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-sec">
                    Custom Scenarios ({draftScenarios.length})
                  </p>
                  <p className="text-[11px] text-mut">
                    Optional pre-defined follow-up scenarios when users submit custom text (supports {'{input}'})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraftScenarios((prev) => [
                      ...prev,
                      {
                        id: `scenario_${prev.length + 1}`,
                        title: '',
                        subtitle: '',
                      },
                    ])
                  }
                  className="btn-ghost inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Scenario</span>
                </button>
              </div>

              {draftScenarios.map((sc, idx) => (
                <div
                  key={`${sc.id}-${idx}`}
                  className="subtle-bg grid gap-2 rounded-2xl border border-def p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      value={sc.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftScenarios((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, title: val } : s)),
                        );
                      }}
                      placeholder="Scenario title..."
                      className="input-field w-full rounded-xl px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <input
                      type="text"
                      value={sc.subtitle || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftScenarios((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, subtitle: val } : s,
                          ),
                        );
                      }}
                      placeholder="Scenario description..."
                      className="input-field w-full rounded-xl px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftScenarios((prev) =>
                          prev.filter((_, i) => i !== idx),
                        )
                      }
                      aria-label="Remove scenario"
                      className="rounded-lg p-1.5 text-mut hover:bg-[var(--bg-hover)] hover:text-pri"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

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
                  <span>{saving ? 'Saving...' : 'Save as New Version'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
