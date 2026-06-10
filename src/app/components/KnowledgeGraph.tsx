import { useEffect, useRef, useState, useCallback } from 'react';
import { apiGet } from '../../lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────
type NodeType    = 'document' | 'concept' | 'cluster' | 'learningPath';
type EdgeType    = 'prerequisite' | 'builds-on' | 'related' | 'source' | 'study-next' | 'membership';
type ViewMode    = 'atlas' | 'focus';
type ConceptTier = 'foundation' | 'core' | 'advanced';

export interface GraphNode {
  id: string; type: NodeType; label: string;
  x: number; y: number; floatPhase: number;
  radius?: number; width?: number; height?: number;
  size?: number; importance?: number;
  // metadata supplied by backend
  tier?: ConceptTier;
  docCount?: number;
  isShared?: boolean;
  clusterIds?: string[];
  primaryClusterId?: string;
  clusterConcepts?: number;
  clusterDocs?: number;
  fileType?: string;
  conceptCount?: number;
  density?: number;
  step?: number;
}
interface GraphEdge {
  source: string; target: string; type: EdgeType;
  cpx?: number; cpy?: number;
  strength?: number; label?: string;
}
interface Territory { id: string; cx: number; cy: number; rx: number; ry: number; label: string; }
interface Star { x: number; y: number; r: number; phase: number; }
export interface SelectedNodeInfo { id: string; type: NodeType; label: string; }
interface AnimPos { x: number; y: number; }

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = { doc: '#3B82F6', con: '#22C55E', hub: '#A855F7', lp: '#F59E0B', bg: '#0B1020' };
const COLORS: Record<NodeType, string> = {
  document: C.doc, concept: C.con, cluster: C.hub, learningPath: C.lp,
};

const RING_RADII = [185, 330, 480];
const SW = [0.5, 1.0, 1.6];
const SG = [0.4, 1.0, 1.8];

// ─── Focus layout (data-driven, no hardcoded lookups) ─────────────────────────
function computeFocusLayout(
  focusId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
): { positions: Map<string, AnimPos>; ringSet: Set<string> } {
  const focusNode = nodes.find(n => n.id === focusId);
  if (!focusNode) {
    const pos = new Map<string, AnimPos>();
    nodes.forEach(n => pos.set(n.id, { x: n.x, y: n.y }));
    return { positions: pos, ringSet: new Set() };
  }

  const cx = focusNode.x, cy = focusNode.y;
  const positions = new Map<string, AnimPos>();
  const ringSet   = new Set<string>([focusId]);

  nodes.forEach(n => positions.set(n.id, { x: n.x, y: n.y }));
  positions.set(focusId, { x: cx, y: cy });
  nodes.filter(n => n.type === 'learningPath').forEach(n => positions.set(n.id, { x: n.x, y: n.y }));

  const placeRing = (ids: string[], r: number, startAngle = -Math.PI / 2) => {
    if (!ids.length) return;
    ids.forEach((id, i) => {
      const angle = startAngle + (2 * Math.PI * i) / ids.length;
      positions.set(id, { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
      ringSet.add(id);
    });
  };

  if (focusNode.type === 'cluster') {
    const allConcepts = nodes.filter(n =>
      n.type === 'concept' && n.clusterIds?.includes(focusId)
    );
    const foundationC = allConcepts.filter(n => n.tier === 'foundation').map(n => n.id);
    const coreC       = allConcepts.filter(n => n.tier === 'core').map(n => n.id);
    const advancedC   = allConcepts.filter(n => n.tier === 'advanced').map(n => n.id);

    let ri = 0;
    if (foundationC.length) placeRing(foundationC, RING_RADII[ri++]);
    if (coreC.length)       placeRing(coreC,       RING_RADII[ri++]);
    if (advancedC.length)   placeRing(advancedC,   RING_RADII[ri++]);

    const allConceptIds = new Set([...foundationC, ...coreC, ...advancedC]);
    const docs = nodes
      .filter(n =>
        n.type === 'document' && (
          n.primaryClusterId === focusId ||
          [...allConceptIds].some(cid => edges.some(e =>
            (e.source === n.id && e.target === cid) ||
            (e.source === cid && e.target === n.id)
          ))
        )
      )
      .map(n => n.id);
    if (docs.length) placeRing(docs, RING_RADII[Math.min(ri, 2)]);

  } else if (focusNode.type === 'concept') {
    const parentClusterIds = focusNode.clusterIds ?? [];
    const directConceptIds = nodes
      .filter(n =>
        n.type === 'concept' && n.id !== focusId &&
        edges.some(e =>
          (e.type === 'prerequisite' || e.type === 'builds-on' || e.type === 'related') &&
          ((e.source === focusId && e.target === n.id) || (e.source === n.id && e.target === focusId))
        )
      )
      .map(n => n.id);

    const r1 = [...parentClusterIds, ...directConceptIds];
    const r1set = new Set(r1);
    const r2 = nodes
      .filter(n =>
        n.type === 'concept' && n.id !== focusId && !r1set.has(n.id) &&
        parentClusterIds.some(cid => n.clusterIds?.includes(cid))
      )
      .map(n => n.id);

    const allRelated = new Set([focusId, ...r1, ...r2]);
    const r3 = nodes
      .filter(n =>
        n.type === 'document' &&
        edges.some(e =>
          (e.source === n.id && allRelated.has(e.target)) ||
          (e.target === n.id && allRelated.has(e.source))
        )
      )
      .map(n => n.id);

    placeRing(r1, RING_RADII[0]);
    placeRing(r2, RING_RADII[1]);
    placeRing(r3, RING_RADII[2]);

  } else if (focusNode.type === 'document') {
    const r1 = nodes
      .filter(n =>
        n.type === 'concept' &&
        edges.some(e =>
          e.type === 'source' &&
          ((e.source === focusId && e.target === n.id) || (e.source === n.id && e.target === focusId))
        )
      )
      .map(n => n.id);

    const r1ClusterIds = new Set(r1.flatMap(cid => nodes.find(n => n.id === cid)?.clusterIds ?? []));
    if (focusNode.primaryClusterId) r1ClusterIds.add(focusNode.primaryClusterId);
    const r2 = nodes.filter(n => n.type === 'cluster' && r1ClusterIds.has(n.id)).map(n => n.id);

    const r3 = nodes
      .filter(n =>
        n.type === 'document' && n.id !== focusId &&
        edges.some(e =>
          e.type === 'related' &&
          ((e.source === focusId && e.target === n.id) || (e.source === n.id && e.target === focusId))
        )
      )
      .map(n => n.id);

    placeRing(r1, RING_RADII[0], -Math.PI / 2);
    placeRing(r2, RING_RADII[1], Math.PI / 6);
    placeRing(r3, RING_RADII[2], Math.PI / 3);
  }

  return { positions, ringSet };
}

// ─── Canvas helpers ───────────────────────────────────────────────────────────
function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function bezier(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, cpx?: number, cpy?: number) {
  ctx.beginPath(); ctx.moveTo(x1, y1);
  cpx !== undefined ? ctx.quadraticCurveTo(cpx, cpy!, x2, y2) : ctx.lineTo(x2, y2);
  ctx.stroke();
}

function arrowAt(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, cpx?: number, cpy?: number) {
  const ax = cpx !== undefined ? x2 - cpx : x2 - x1;
  const ay = cpy !== undefined ? y2 - cpy : y2 - y1;
  const a = Math.atan2(ay, ax), L = 10;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - L * Math.cos(a - Math.PI / 6), y2 - L * Math.sin(a - Math.PI / 6));
  ctx.lineTo(x2 - L * Math.cos(a + Math.PI / 6), y2 - L * Math.sin(a + Math.PI / 6));
  ctx.closePath(); ctx.fill();
}

function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
}

// ─── Component ────────────────────────────────────────────────────────────────
interface Props {
  onNodeSelect: (node: SelectedNodeInfo | null) => void;
  selectedNodeId?: string | null;
  highlightedIds?: string[] | null;
  graphId?: string | null;
}

export function KnowledgeGraph({ onNodeSelect, selectedNodeId, highlightedIds, graphId }: Props) {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef       = useRef<number>(0);
  const panRef       = useRef({ x: 14, y: 8 });
  const zoomRef      = useRef(0.78);
  const panTargetRef  = useRef<{ x: number; y: number } | null>(null);
  const zoomTargetRef = useRef<number | null>(null);
  const hovIdRef     = useRef<string | null>(null);
  const selIdRef     = useRef<string | null>(selectedNodeId ?? null);
  const draggingRef  = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const starsRef     = useRef<Star[]>([]);
  const adjRef       = useRef<Map<string, Set<string>>>(new Map());
  const focIdRef     = useRef<string | null>(null);
  const focAlphaRef  = useRef(0);
  const hlSetRef     = useRef<Set<string>>(new Set());

  // Live graph data — stored in refs so the draw loop always reads the latest version
  const nodesRef       = useRef<GraphNode[]>([]);
  const edgesRef       = useRef<GraphEdge[]>([]);
  const territoriesRef = useRef<Territory[]>([]);

  const nodeAnimPosRef   = useRef<Map<string, AnimPos>>(new Map());
  const nodeTargetPosRef = useRef<Map<string, AnimPos>>(new Map());
  const focusRingSetRef  = useRef<Set<string>>(new Set());
  const dprRef           = useRef(window.devicePixelRatio || 1);
  const expandedDocRef   = useRef<string | null>(null);
  const hasInitFitRef    = useRef(false);

  const [viewMode, setViewMode]     = useState<ViewMode>('atlas');
  const viewModeRef = useRef<ViewMode>('atlas');
  viewModeRef.current = viewMode;

  const [focusLabel, setFocusLabel] = useState<string | null>(null);
  const [tip, setTip]               = useState<{ x: number; y: number; node: GraphNode } | null>(null);
  const [loading, setLoading]       = useState(false);

  useEffect(() => { selIdRef.current = selectedNodeId ?? null; }, [selectedNodeId]);
  useEffect(() => { hlSetRef.current = new Set(highlightedIds ?? []); }, [highlightedIds]);

  // Rebuild adjacency map and init node positions from current nodesRef/edgesRef
  const reinit = useCallback(() => {
    const nodes = nodesRef.current;
    const edges = edgesRef.current;

    const adj = new Map<string, Set<string>>();
    nodes.forEach(n => adj.set(n.id, new Set()));
    edges.forEach(e => { adj.get(e.source)?.add(e.target); adj.get(e.target)?.add(e.source); });
    adjRef.current = adj;

    const initPos = new Map<string, AnimPos>();
    nodes.forEach(n => initPos.set(n.id, { x: n.x, y: n.y }));
    nodeAnimPosRef.current   = new Map(initPos);
    nodeTargetPosRef.current = new Map(initPos);

    starsRef.current = Array.from({ length: 150 }, () => ({
      x: Math.random() * 1280, y: Math.random() * 660,
      r: 0.25 + Math.random() * 1.0, phase: Math.random() * Math.PI * 2,
    }));

    // Reset focus state when graph data changes
    focIdRef.current = null;
    focusRingSetRef.current = new Set();
    setFocusLabel(null);
    setViewMode('atlas');

    hasInitFitRef.current = false;
  }, []);

  // Load graph data whenever graphId changes
  useEffect(() => {
    if (!graphId) return;
    setLoading(true);

    apiGet<{ nodes: GraphNode[]; edges: GraphEdge[]; territories: Territory[] }>(`/graphs/${graphId}/data`)
      .then(data => {
        nodesRef.current       = data.nodes ?? [];
        edgesRef.current       = data.edges ?? [];
        territoriesRef.current = data.territories ?? [];
        reinit();
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [graphId, reinit]);

  const getFocusAlpha = (id: string): number => {
    const fa = focAlphaRef.current;
    if (fa < 0.01) return 1;
    if (!focIdRef.current) return 1;
    if (id === focIdRef.current) return 1;
    const n = nodesRef.current.find(x => x.id === id);
    if (!n) return 1;
    if (n.type === 'learningPath') return Math.max(0.55, 1 - fa * 0.45);
    if (focusRingSetRef.current.has(id)) return 1;
    return 1 - fa * 0.90;
  };

  const c2g = (cx: number, cy: number) => ({
    gx: (cx - panRef.current.x) / zoomRef.current,
    gy: (cy - panRef.current.y) / zoomRef.current,
  });
  const g2c = (gx: number, gy: number) => ({
    cx: gx * zoomRef.current + panRef.current.x,
    cy: gy * zoomRef.current + panRef.current.y,
  });

  const hitTest = (gx: number, gy: number): GraphNode | null => {
    const nodes = nodesRef.current;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n  = nodes[i];
      const ap = nodeAnimPosRef.current.get(n.id) ?? { x: n.x, y: n.y };
      const dx = gx - ap.x, dy = gy - ap.y;
      if (n.type === 'document') {
        const isExp = expandedDocRef.current === n.id;
        const ew = isExp ? Math.max(n.width!, 190) : n.width!;
        const eh = isExp ? 108 : n.height!;
        const topOff = -n.height! / 2;
        if (Math.abs(dx) <= ew / 2 && dy >= topOff && dy <= topOff + eh) return n;
      } else if (n.type === 'learningPath') {
        const s = n.size!, rx2 = (dx + dy) / Math.SQRT2, ry2 = (-dx + dy) / Math.SQRT2;
        if (Math.abs(rx2) <= s / 2 + 4 && Math.abs(ry2) <= s / 2 + 4) return n;
      } else {
        if (dx * dx + dy * dy <= n.radius! * n.radius!) return n;
      }
    }
    return null;
  };

  const fitAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const nodes = nodesRef.current;
    if (!nodes.length) return;
    const dpr = dprRef.current;
    const W = canvas.width / dpr, H = canvas.height / dpr;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach(n => {
      const hw = n.type === 'document'     ? (n.width  ?? 80) / 2
               : n.type === 'learningPath' ? (n.size   ?? 30) * 0.85
               :                             (n.radius ?? 30);
      const hh = n.type === 'document'     ? (n.height ?? 46) / 2
               : n.type === 'learningPath' ? (n.size   ?? 30) * 0.85
               :                             (n.radius ?? 30);
      minX = Math.min(minX, n.x - hw); maxX = Math.max(maxX, n.x + hw);
      minY = Math.min(minY, n.y - hh); maxY = Math.max(maxY, n.y + hh);
    });

    const pad = 52;
    const fitZ = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxY - minY), 1.2);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;

    zoomTargetRef.current = Math.max(0.18, fitZ);
    panTargetRef.current  = { x: W / 2 - cx * fitZ, y: H / 2 - cy * fitZ };
  }, []);

  const enterFocus = useCallback((node: GraphNode) => {
    if (node.type === 'learningPath') return;
    const { positions, ringSet } = computeFocusLayout(node.id, nodesRef.current, edgesRef.current);
    nodeTargetPosRef.current  = positions;
    focusRingSetRef.current   = ringSet;
    focIdRef.current          = node.id;
    setFocusLabel(node.label);
    setViewMode('focus');

    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = dprRef.current;
      const W = canvas.width / dpr, H = canvas.height / dpr;
      const maxR = RING_RADII[2] + 72;
      const fitZ = Math.min((W - 80) / (maxR * 2), (H - 80) / (maxR * 2), 0.88);
      zoomTargetRef.current = Math.max(0.28, fitZ);
      panTargetRef.current  = { x: W / 2 - node.x * fitZ, y: H / 2 - node.y * fitZ };
    }
  }, []);

  const exitFocus = useCallback(() => {
    focIdRef.current = null;
    setFocusLabel(null);
    setViewMode('atlas');
    focusRingSetRef.current = new Set();
    const orig = new Map<string, AnimPos>();
    nodesRef.current.forEach(n => orig.set(n.id, { x: n.x, y: n.y }));
    nodeTargetPosRef.current = orig;
    panTargetRef.current  = null;
    zoomTargetRef.current = null;
    onNodeSelect(null);
  }, [onNodeSelect]);

  // ─── Draw loop ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current, container = containerRef.current;
    if (!canvas || !container) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      dprRef.current = dpr;
      const w = container.clientWidth, h = container.clientHeight;
      canvas.width  = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width  = w + 'px';
      canvas.style.height = h + 'px';
      if (!hasInitFitRef.current && nodesRef.current.length) {
        hasInitFitRef.current = true;
        fitAll();
      }
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(container);

    const draw = (ts: number) => {
      const t   = ts / 1000;
      const ctx = canvas.getContext('2d')!;
      const dpr = dprRef.current;
      const W   = canvas.width / dpr, H = canvas.height / dpr;
      const Z   = zoomRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const nodes = nodesRef.current;
      const edges = edgesRef.current;

      // Empty state
      if (!nodes.length) {
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(203,213,225,0.22)';
        ctx.font = '500 14px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Upload documents to build your knowledge graph', W / 2, H / 2);
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      // Auto-fit once data is ready
      if (!hasInitFitRef.current) {
        hasInitFitRef.current = true;
        fitAll();
      }

      const isOverview = Z < 0.55;
      const isDetail   = Z > 0.88;

      focAlphaRef.current += ((focIdRef.current ? 1 : 0) - focAlphaRef.current) * 0.065;
      const inFocus = focAlphaRef.current > 0.4;

      const LERP = 0.09;
      nodeAnimPosRef.current.forEach((anim, id) => {
        const tgt = nodeTargetPosRef.current.get(id);
        if (!tgt) return;
        anim.x += (tgt.x - anim.x) * LERP;
        anim.y += (tgt.y - anim.y) * LERP;
      });

      const ap = (id: string): AnimPos => nodeAnimPosRef.current.get(id) ?? { x: 0, y: 0 };

      if (panTargetRef.current && !draggingRef.current) {
        const dx = panTargetRef.current.x - panRef.current.x;
        const dy = panTargetRef.current.y - panRef.current.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.4) {
          panRef.current.x += dx * 0.075; panRef.current.y += dy * 0.075;
        } else { panRef.current = { ...panTargetRef.current }; panTargetRef.current = null; }
      }
      if (zoomTargetRef.current !== null && !draggingRef.current) {
        const dz = zoomTargetRef.current - zoomRef.current;
        if (Math.abs(dz) > 0.003) {
          const f = 1 + dz * 0.075, nz = zoomRef.current * f;
          panRef.current.x = W / 2 - (W / 2 - panRef.current.x) * (nz / zoomRef.current);
          panRef.current.y = H / 2 - (H / 2 - panRef.current.y) * (nz / zoomRef.current);
          zoomRef.current = nz;
        } else { zoomRef.current = zoomTargetRef.current; zoomTargetRef.current = null; }
      }

      // ── Background ──────────────────────────────────────────────────
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255,255,255,0.018)';
      const gs = 44 * Z;
      const ox = ((panRef.current.x % gs) + gs) % gs;
      const oy = ((panRef.current.y % gs) + gs) % gs;
      for (let gx2 = ox; gx2 < W; gx2 += gs)
        for (let gy2 = oy; gy2 < H; gy2 += gs) {
          ctx.beginPath(); ctx.arc(gx2, gy2, 0.65, 0, Math.PI * 2); ctx.fill();
        }

      ctx.save();
      ctx.translate(panRef.current.x, panRef.current.y);
      ctx.scale(Z, Z);

      // ── Zone bands ──────────────────────────────────────────────────
      { const g = ctx.createLinearGradient(0, 30, 0, 128);
        g.addColorStop(0, 'rgba(59,130,246,0.07)'); g.addColorStop(1, 'rgba(59,130,246,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 30, 1280, 98); }

      { const g = ctx.createLinearGradient(0, 522, 0, 650);
        g.addColorStop(0, 'rgba(245,158,11,0)'); g.addColorStop(1, 'rgba(245,158,11,0.08)');
        ctx.fillStyle = g; ctx.fillRect(0, 522, 1280, 128); }

      ctx.setLineDash([7, 16]); ctx.lineWidth = 0.45;
      ctx.strokeStyle = 'rgba(59,130,246,0.10)';
      ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(1280, 128); ctx.stroke();
      ctx.strokeStyle = 'rgba(245,158,11,0.10)';
      ctx.beginPath(); ctx.moveTo(0, 524); ctx.lineTo(1280, 524); ctx.stroke();
      ctx.setLineDash([]);

      if (!isOverview) {
        ctx.save();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = '600 7px "Courier New", monospace';
        ctx.fillStyle = 'rgba(59,130,246,0.30)';
        ctx.fillText('▲ DOCUMENT SOURCES', 10, 40);
        ctx.font = '400 6px "Courier New", monospace';
        ctx.fillStyle = 'rgba(59,130,246,0.15)';
        ctx.fillText('uploaded · analyzed · indexed', 10, 51);
        ctx.font = '600 7px "Courier New", monospace';
        ctx.fillStyle = 'rgba(245,158,11,0.30)';
        ctx.fillText('▼ LEARNING PATHWAY  —  always visible', 10, 536);
        ctx.font = '400 6px "Courier New", monospace';
        ctx.fillStyle = 'rgba(245,158,11,0.16)';
        ctx.fillText('recommended progression order', 10, 546);
        ctx.textAlign = 'right';
        ctx.font = '600 7px "Courier New", monospace';
        ctx.fillStyle = 'rgba(168,85,247,0.24)';
        ctx.fillText('KNOWLEDGE DOMAINS ◆', 1270, 142);
        ctx.restore();
      }

      // ── Stars ────────────────────────────────────────────────────────
      starsRef.current.forEach(s => {
        ctx.globalAlpha = 0.10 + 0.18 * (0.5 + 0.5 * Math.sin(t * 0.45 + s.phase));
        ctx.fillStyle = s.r > 0.8 ? '#B8D4FF' : '#7AADFF';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;

      // ── Territory districts ──────────────────────────────────────────
      territoriesRef.current.forEach(ter => {
        const fa    = getFocusAlpha(ter.id);
        const isFoc = focIdRef.current === ter.id;
        const pulse = isFoc ? 1 + 0.010 * Math.sin(t * 0.7) : 1;
        const rScale = ter.rx * pulse / ter.ry;

        ctx.save();
        ctx.translate(ter.cx, ter.cy);
        ctx.scale(rScale, 1);

        const fillA = isFoc ? 0.08 : 0.03;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, ter.ry * pulse);
        grad.addColorStop(0,    hexA(C.hub, fillA * 1.8 * fa));
        grad.addColorStop(0.45, hexA(C.hub, fillA * 0.9 * fa));
        grad.addColorStop(0.80, hexA(C.hub, fillA * 0.3 * fa));
        grad.addColorStop(1,    hexA(C.hub, 0));
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, ter.ry * pulse, 0, Math.PI * 2); ctx.fill();

        [0.45, 0.72, 0.93].forEach((frac, i) => {
          const ringA = isFoc
            ? [0.10, 0.07, 0.05][i] * fa
            : [0.04, 0.028, 0.016][i] * fa;
          ctx.strokeStyle = hexA(C.hub, ringA);
          ctx.lineWidth = 0.5 / rScale;
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.arc(0, 0, ter.ry * pulse * frac, 0, Math.PI * 2); ctx.stroke();
        });

        ctx.setLineDash([6, 14]);
        ctx.strokeStyle = hexA(C.hub, (isFoc ? 0.30 : 0.10) * fa);
        ctx.lineWidth   = (isFoc ? 1.2 : 0.65) / rScale;
        ctx.beginPath(); ctx.arc(0, 0, ter.ry * pulse - 1, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        if (fa > 0.12) {
          ctx.save();
          ctx.font = `700 ${isFoc ? 10 : 7.5}px "Courier New", monospace`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = hexA(C.hub, (isFoc ? 0.12 : 0.046) * fa);
          ctx.fillText(ter.label, ter.cx, ter.cy - ter.ry * 0.68);
          ctx.restore();
        }
      });

      // ── Radial focus ring guides ─────────────────────────────────────
      if (focAlphaRef.current > 0.08 && focIdRef.current) {
        const fap = ap(focIdRef.current);
        const fa  = focAlphaRef.current;
        const ringLabels = ['FOUNDATION', 'CORE', 'ADVANCED'];
        RING_RADII.forEach((r, i) => {
          ctx.strokeStyle = `rgba(168,85,247,${(0.09 - i * 0.02) * fa})`;
          ctx.lineWidth = 0.6;
          ctx.setLineDash([3, 14]);
          ctx.beginPath();
          ctx.arc(fap.x, fap.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          if (!isOverview && fa > 0.5) {
            ctx.save();
            ctx.font = '500 6px "Courier New", monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.fillStyle = `rgba(168,85,247,${(0.25 - i * 0.06) * fa})`;
            ctx.fillText(ringLabels[i], fap.x, fap.y - r + 12);
            ctx.restore();
          }
        });
      }

      // ── Cluster nebula auras ─────────────────────────────────────────
      nodes.filter(n => n.type === 'cluster').forEach(n => {
        const nap   = ap(n.id);
        const fa    = getFocusAlpha(n.id);
        const isFoc = focIdRef.current === n.id;
        const ar    = (n.radius! * 2.8 + (n.clusterConcepts ?? 0) * 4) *
                      (1 + 0.04 * Math.sin(t * 0.32 + n.floatPhase));
        const aA    = isFoc ? 0.22 + 0.06 * Math.sin(t * 0.6) : 0.10;
        const g     = ctx.createRadialGradient(nap.x, nap.y, n.radius! * 0.4, nap.x, nap.y, ar);
        g.addColorStop(0, hexA(C.hub, aA * fa));
        g.addColorStop(0.4, hexA(C.hub, aA * 0.40 * fa));
        g.addColorStop(1, hexA(C.hub, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(nap.x, nap.y, ar, 0, Math.PI * 2); ctx.fill();
      });

      // ── Metro track for learning path ────────────────────────────────
      const lpNodes = nodes.filter(n => n.type === 'learningPath');
      if (lpNodes.length >= 2) {
        const lpFa = getFocusAlpha(lpNodes[0].id);
        const lp0  = ap(lpNodes[0].id);
        ctx.lineCap = 'round';
        ctx.strokeStyle = hexA(C.lp, 0.14 * lpFa); ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(lp0.x, lp0.y);
        lpNodes.slice(1).forEach(n => { const p = ap(n.id); ctx.lineTo(p.x, p.y); });
        ctx.stroke();
        ctx.strokeStyle = hexA(C.lp, 0.07 * lpFa); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(lp0.x, lp0.y);
        lpNodes.slice(1).forEach(n => { const p = ap(n.id); ctx.lineTo(p.x, p.y); });
        ctx.stroke();
        ctx.lineCap = 'butt';
      }

      // ── Edges ────────────────────────────────────────────────────────
      const hovId = hovIdRef.current, selId = selIdRef.current;
      const cHov = hovId ? adjRef.current.get(hovId) : null;
      const cSel = selId ? adjRef.current.get(selId) : null;

      const hsA = (id: string) => {
        if (hovId) return id === hovId || cHov?.has(id) ? 1 : 0.10;
        if (selId) return id === selId || cSel?.has(id) ? 1 : 0.22;
        return 1;
      };

      const isLPGuide = (e: GraphEdge) => e.type === 'membership' && e.source.startsWith('lp-');
      const baseAlpha: Record<EdgeType, number> = {
        'prerequisite': 0.50, 'builds-on': 0.44, 'related': 0.28,
        'source': 0.36, 'study-next': 0.92, 'membership': 0.05,
      };
      const baseWidth: Record<EdgeType, number> = {
        'prerequisite': 1.3, 'builds-on': 1.2, 'related': 0.9,
        'source': 1.0, 'study-next': 2.6, 'membership': 0.35,
      };
      const edgeColor: Record<EdgeType, string> = {
        'prerequisite': '#22C55E', 'builds-on': '#14B8A6',
        'related': '#A855F7', 'source': C.doc,
        'study-next': C.lp, 'membership': C.hub,
      };

      edges.forEach((edge, idx) => {
        if (edge.type === 'related' && edge.source.startsWith('d-')) {
          const docActive = hovId === edge.source || hovId === edge.target ||
                            selId === edge.source || selId === edge.target;
          if (focAlphaRef.current > 0.35 && !docActive) return;
        }

        const src = nodes.find(n => n.id === edge.source);
        const tgt = nodes.find(n => n.id === edge.target);
        if (!src || !tgt) return;

        const str   = edge.strength ?? 2;
        const guide = isLPGuide(edge);
        const isMem = edge.type === 'membership';
        const col   = edgeColor[edge.type];

        let alpha = isMem
          ? (guide ? 0.07 : 0.04)
          : baseAlpha[edge.type] * SW[Math.min(str - 1, 2)];

        const sA = hsA(edge.source), tA = hsA(edge.target);

        if ((hovId || selId) && !isMem) {
          alpha *= (sA < 0.4 && tA < 0.4) ? 0.06 : Math.min(sA, tA) * 2.0;
        }
        if (isMem && (hovId || selId)) {
          const relevant = hovId === edge.source || hovId === edge.target ||
                           selId === edge.source || selId === edge.target;
          alpha = relevant ? 0.28 : 0.01;
        }

        if (!isMem) {
          alpha *= Math.min(getFocusAlpha(edge.source), getFocusAlpha(edge.target));
        } else if (inFocus) {
          alpha *= 0.22;
        }
        if (hlSetRef.current.size > 0) {
          const hS = hlSetRef.current.has(edge.source), hT = hlSetRef.current.has(edge.target);
          alpha *= (hS && hT) ? 1.5 : (hS || hT) ? 0.65 : 0.12;
        }
        if (!isMem) alpha *= 0.88 + 0.12 * Math.sin(t * 1.1 + idx * 0.38);
        alpha = Math.max(0, Math.min(1, alpha));
        if (alpha < 0.008) return;

        ctx.globalAlpha = alpha;

        const srcAp = ap(edge.source);
        const tgtAp = ap(edge.target);
        let x1 = srcAp.x, y1 = srcAp.y, x2 = tgtAp.x, y2 = tgtAp.y;

        if (edge.type === 'study-next' && src.type === 'learningPath' && tgt.type === 'learningPath') {
          const dx = x2 - x1, dy = y2 - y1;
          const d  = Math.sqrt(dx * dx + dy * dy) || 1;
          const sOff = (src.size ?? 28) * 0.72, tOff = (tgt.size ?? 28) * 0.72;
          x1 = srcAp.x + dx / d * sOff; y1 = srcAp.y + dy / d * sOff;
          x2 = tgtAp.x - dx / d * tOff; y2 = tgtAp.y - dy / d * tOff;
        }

        const cpxUsed = inFocus ? undefined : edge.cpx;
        const cpyUsed = inFocus ? undefined : edge.cpy;
        const glowBlur = 4.5 * SG[Math.min(str - 1, 2)];

        if (edge.type === 'study-next' && src.type === 'learningPath') {
          ctx.shadowBlur = 10 * SG[Math.min(str - 1, 2)]; ctx.shadowColor = C.lp;
          ctx.strokeStyle = C.lp; ctx.lineWidth = baseWidth['study-next'] * SW[Math.min(str - 1, 2)];
          bezier(ctx, x1, y1, x2, y2, cpxUsed, cpyUsed);
          ctx.fillStyle = C.lp; arrowAt(ctx, x1, y1, x2, y2, cpxUsed, cpyUsed);
          ctx.shadowBlur = 0;
        } else if (isMem || guide) {
          ctx.setLineDash(guide ? [3, 10] : [2, 9]);
          ctx.strokeStyle = col;
          ctx.lineWidth = guide ? 0.22 : 0.32;
          ctx.shadowBlur = 0;
          bezier(ctx, x1, y1, x2, y2, cpxUsed, cpyUsed);
          ctx.setLineDash([]);
        } else if (edge.type === 'related') {
          ctx.setLineDash([3, 7]);
          ctx.shadowBlur = 3; ctx.shadowColor = col;
          ctx.strokeStyle = col; ctx.lineWidth = baseWidth['related'] * SW[Math.min(str - 1, 2)];
          bezier(ctx, x1, y1, x2, y2, cpxUsed, cpyUsed);
          ctx.setLineDash([]); ctx.shadowBlur = 0;
        } else {
          ctx.shadowBlur = glowBlur; ctx.shadowColor = col;
          ctx.strokeStyle = col; ctx.lineWidth = baseWidth[edge.type] * SW[Math.min(str - 1, 2)];
          bezier(ctx, x1, y1, x2, y2, cpxUsed, cpyUsed);
          ctx.fillStyle = col;
          arrowAt(ctx, x1, y1, x2, y2, cpxUsed, cpyUsed);
          ctx.shadowBlur = 0;
        }
        ctx.globalAlpha = 1;
      });

      // ── Nodes ────────────────────────────────────────────────────────
      const NODE_ORDER: NodeType[] = ['learningPath', 'concept', 'cluster', 'document'];
      [...nodes]
        .sort((a, b) => NODE_ORDER.indexOf(a.type) - NODE_ORDER.indexOf(b.type))
        .forEach(node => {
          const hsFa  = hsA(node.id);
          const focFa = getFocusAlpha(node.id);
          const hlA   = hlSetRef.current.size > 0
            ? (hlSetRef.current.has(node.id) ? 1.0 : 0.18) : 1.0;
          const alpha = Math.max(0, Math.min(1, hsFa * focFa * hlA));
          if (alpha < 0.008) return;

          const isSel = node.id === selId;
          const isHov = node.id === hovIdRef.current;
          const isFoc = node.id === focIdRef.current;
          const isHL  = hlSetRef.current.has(node.id);
          const col   = COLORS[node.type];
          const pulse = 1 + 0.15 * Math.sin(t * 0.65 + node.floatPhase);
          const nap   = ap(node.id);
          const nx    = nap.x, ny = nap.y;
          ctx.globalAlpha = alpha;

          // ── Cluster hub ────────────────────────────────────────────
          if (node.type === 'cluster') {
            const r    = node.radius!;
            const glR  = (isFoc || isSel ? 56 : 30) * pulse * (isHov ? 1.4 : 1);

            const og = ctx.createRadialGradient(nx, ny, r * 0.4, nx, ny, r + glR);
            og.addColorStop(0, col + '44'); og.addColorStop(1, col + '00');
            ctx.fillStyle = og; ctx.beginPath(); ctx.arc(nx, ny, r + glR, 0, Math.PI * 2); ctx.fill();

            if (isHL || ((isFoc || isSel) && focAlphaRef.current > 0.15)) {
              const rp = r + 24 * (1 + 0.09 * Math.sin(t * 1.6 + node.floatPhase));
              ctx.globalAlpha = alpha * (isHL ? 0.65 : 0.40);
              ctx.setLineDash([5, 10]);
              ctx.strokeStyle = isHL ? '#FFD700' : '#DBAEFF';
              ctx.lineWidth = isHL ? 2.0 : 1.4;
              ctx.beginPath(); ctx.arc(nx, ny, rp, 0, Math.PI * 2); ctx.stroke();
              ctx.setLineDash([]); ctx.globalAlpha = alpha;
            }

            ctx.shadowBlur = glR * 0.45; ctx.shadowColor = isHL ? '#FFD700' : col;
            const ig = ctx.createRadialGradient(nx - r * 0.3, ny - r * 0.3, 0, nx, ny, r);
            ig.addColorStop(0, col + '38'); ig.addColorStop(1, col + '1C');
            ctx.fillStyle   = ig;
            ctx.strokeStyle = isHL ? '#FFD700' : (isFoc || isSel) ? '#DBAEFF' : isHov ? '#D0A0FF' : col;
            ctx.lineWidth   = (isFoc || isSel || isHL) ? 2.8 : 1.9;
            ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#F5F7FA'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = `600 ${r >= 58 ? 12.5 : r >= 50 ? 11.5 : 10.5}px Inter, system-ui, sans-serif`;
            ctx.fillText(node.label, nx, ny - (isOverview ? 0 : 8));

            if (!isOverview) {
              const nc = node.clusterConcepts ?? 0;
              const nd = node.clusterDocs ?? 0;
              ctx.font = '400 7.5px Inter, system-ui, sans-serif';
              ctx.fillStyle = col + 'AA';
              ctx.fillText(`${nc} concepts · ${nd} docs`, nx, ny + 8);
              ctx.font = '400 7px Inter, system-ui, sans-serif';
              ctx.textBaseline = 'top';
              ctx.fillStyle = col + (isHov ? 'CC' : '44');
              ctx.fillText(isFoc ? '● focused' : (isHov ? '⊕ click to focus' : '⊕'), nx, ny + r + 10);
            }
            return;
          }

          // ── Document card ──────────────────────────────────────────
          if (node.type === 'document') {
            const isExp = expandedDocRef.current === node.id;
            const w = isExp ? Math.max(node.width!, 190) : node.width!;
            const h = isExp ? 108 : node.height!;
            const bx = nx - w / 2, by = ny - node.height! / 2;
            const den = (node.density ?? 0) / 100;
            const glow = (isSel || isExp ? 22 : 11) * pulse * (isHov ? 1.5 : 1);

            ctx.shadowBlur = glow; ctx.shadowColor = isHL ? '#FFD700' : col;
            ctx.fillStyle  = isHL
              ? `rgba(255,215,0,${0.08 + den * 0.10})`
              : isExp
              ? `rgba(59,130,246,${0.13 + den * 0.08})`
              : `rgba(59,130,246,${0.06 + den * 0.10})`;
            ctx.strokeStyle = isHL ? '#FFD700' : (isSel || isExp ? '#7EC8FF' : col + 'CC');
            ctx.lineWidth   = (isSel || isHL || isExp) ? 1.9 : 1.0;
            rrect(ctx, bx, by, w, h, 8); ctx.fill(); ctx.stroke();
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#22C55E'; ctx.shadowBlur = 5; ctx.shadowColor = '#22C55E';
            ctx.beginPath(); ctx.arc(bx + 7, by + 12, 2.8, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;

            const ix = bx + 14, iy = by + 7;
            ctx.fillStyle = (isHL ? '#FFD700' : col) + 'BB';
            ctx.fillRect(ix, iy, 9, 12);
            ctx.fillStyle = C.bg;
            ctx.beginPath(); ctx.moveTo(ix + 5.5, iy); ctx.lineTo(ix + 9, iy + 3.5); ctx.lineTo(ix + 5.5, iy + 3.5); ctx.fill();

            ctx.fillStyle = '#F5F7FA';
            ctx.font = `${isExp ? '600' : '500'} 9.5px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            let lbl = node.label;
            const maxW = w - 32;
            while (ctx.measureText(lbl).width > maxW && lbl.length > 3) lbl = lbl.slice(0, -1);
            if (lbl !== node.label) lbl += '…';
            ctx.fillText(lbl, bx + 27, by + 13);

            if (node.fileType) {
              const ft = node.fileType;
              const cc = node.conceptCount ?? 0;
              const dd = node.density ?? 0;
              ctx.font = '500 6.8px Inter, system-ui, sans-serif';
              ctx.fillStyle = col + '24'; rrect(ctx, bx + 27, by + 21, 22, 9, 2.5); ctx.fill();
              ctx.fillStyle = col + 'CC'; ctx.textAlign = 'center';
              ctx.fillText(ft, bx + 38, by + 26);
              ctx.textAlign = 'left'; ctx.fillStyle = '#CBD5E1' + '80';
              ctx.fillText(`${cc} concepts`, bx + 53, by + 26);
              ctx.font = 'bold 6px Inter, system-ui, sans-serif';
              ctx.textAlign = 'right'; ctx.fillStyle = '#60A5FA' + 'AA';
              ctx.fillText(`${dd}%`, bx + w - 6, by + 26);

              const bBarX = bx + 27, bBarY = by + 34, bBarW = w - 35, bBarH = 3.5;
              ctx.fillStyle = 'rgba(255,255,255,0.06)';
              rrect(ctx, bBarX, bBarY, bBarW, bBarH, 1.5); ctx.fill();
              const barCol = den > 0.80 ? C.con : den > 0.70 ? C.doc : C.hub;
              ctx.fillStyle = barCol + 'AA';
              ctx.shadowBlur = 4; ctx.shadowColor = barCol;
              rrect(ctx, bBarX, bBarY, bBarW * den, bBarH, 1.5); ctx.fill();
              ctx.shadowBlur = 0;
            }

            if (isExp) {
              ctx.strokeStyle = col + '30';
              ctx.lineWidth = 0.6; ctx.setLineDash([]);
              ctx.beginPath(); ctx.moveTo(bx + 8, by + 46); ctx.lineTo(bx + w - 8, by + 46); ctx.stroke();

              ctx.font = '600 5.5px "Courier New", monospace';
              ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
              ctx.fillStyle = col + '70';
              ctx.fillText('CONCEPTS COVERED', bx + 8, by + 54);

              const linkedConcepts = edges
                .filter(e => e.source === node.id && e.type === 'source' && e.target.startsWith('con-'))
                .map(e => nodes.find(n => n.id === e.target))
                .filter((n): n is GraphNode => !!n);

              const show = linkedConcepts.slice(0, 3);
              const extra = linkedConcepts.length - show.length;
              show.forEach((cn, i) => {
                const tier    = cn.tier ?? 'core';
                const dotCol  = tier === 'foundation' ? '#22C55E' : tier === 'core' ? '#60A5FA' : '#94A3B8';
                const tierLbl = tier === 'foundation' ? 'FOUND' : tier === 'core' ? 'CORE' : 'ADV';
                const ry = by + 66 + i * 13;
                ctx.fillStyle = dotCol;
                ctx.shadowBlur = 4; ctx.shadowColor = dotCol;
                ctx.beginPath(); ctx.arc(bx + 13, ry, 2.5, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = 'rgba(245,247,250,0.82)';
                ctx.font = '500 7.5px Inter, system-ui, sans-serif';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText(cn.label, bx + 21, ry);
                ctx.fillStyle = dotCol + '75';
                ctx.font = '500 5.5px "Courier New", monospace';
                ctx.textAlign = 'right';
                ctx.fillText(tierLbl, bx + w - 8, ry);
              });

              if (extra > 0) {
                ctx.font = '500 7px Inter, system-ui, sans-serif';
                ctx.fillStyle = col + '55';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText(`+${extra} more`, bx + 21, by + 66 + show.length * 13);
              }

              ctx.font = '500 6px Inter, system-ui, sans-serif';
              ctx.fillStyle = col + '40';
              ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
              ctx.fillText('click to collapse ↑', bx + w - 8, by + h - 6);
            }
            return;
          }

          // ── Concept node ───────────────────────────────────────────
          if (node.type === 'concept') {
            const r      = node.radius!;
            const imp    = node.importance ?? 1;
            const tier   = node.tier ?? 'core';
            const dc     = node.docCount ?? 1;
            const shared = !!node.isShared;
            const bright = tier === 'foundation' ? 1.0 : tier === 'core' ? 0.88 : 0.70;
            const glow   = (isSel ? 18 : 6 + imp * 3.5) * pulse * (isHov ? 1.8 : 1) * bright;

            if (shared) {
              const sharedR = r + 10 + 2 * Math.sin(t * 0.9 + node.floatPhase);
              ctx.shadowBlur = 9; ctx.shadowColor = 'rgba(255,255,255,0.35)';
              ctx.strokeStyle = `rgba(255,255,255,${0.28 * alpha})`;
              ctx.lineWidth = 1.3;
              ctx.beginPath(); ctx.arc(nx, ny, sharedR, 0, Math.PI * 2); ctx.stroke();
              ctx.strokeStyle = hexA(col, 0.32 * alpha); ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.arc(nx, ny, r + 5.5, 0, Math.PI * 2); ctx.stroke();
              ctx.shadowBlur = 0;
            }

            if (imp >= 2) {
              const rr = r + (shared ? 14 : 4.5) + (imp - 1) * 2.5;
              ctx.strokeStyle = hexA(col, (0.09 + imp * 0.06) * bright);
              ctx.lineWidth = 0.4 + imp * 0.22;
              ctx.shadowBlur = imp * 3.5; ctx.shadowColor = col;
              ctx.beginPath(); ctx.arc(nx, ny, rr, 0, Math.PI * 2); ctx.stroke();
              ctx.shadowBlur = 0;
            }

            if (isHL || (imp === 3 && (isSel || isHov))) {
              const pr = r + (shared ? 16 : 10) + 5 * Math.sin(t * 1.9 + node.floatPhase);
              ctx.strokeStyle = isHL ? 'rgba(255,215,0,0.58)' : hexA(col, 0.28);
              ctx.lineWidth = isHL ? 1.8 : 0.8;
              ctx.beginPath(); ctx.arc(nx, ny, pr, 0, Math.PI * 2); ctx.stroke();
            }

            ctx.shadowBlur = glow; ctx.shadowColor = isHL ? '#FFD700' : col;
            const cg = ctx.createRadialGradient(nx - r * 0.3, ny - r * 0.3, 0, nx, ny, r);
            cg.addColorStop(0, hexA(col, 0.36 * bright));
            cg.addColorStop(1, hexA(col, 0.14 * bright));
            ctx.fillStyle   = cg;
            ctx.strokeStyle = isHL ? '#FFD700' : (isSel ? '#4ADE80' : isHov ? '#6EF09A' : col);
            ctx.lineWidth   = (isSel || isHL) ? 2.3 : 1.2;
            ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.shadowBlur = 0;

            const showLabel = r >= 24 || isHov || isSel || !isOverview;
            if (showLabel) {
              ctx.fillStyle = '#F5F7FA'; ctx.textAlign = 'center';
              if (r >= 24) {
                ctx.font = `500 ${r >= 28 ? 9.5 : 8.5}px Inter, system-ui, sans-serif`;
                ctx.textBaseline = 'middle'; ctx.fillText(node.label, nx, ny);
              } else {
                ctx.font = '500 8px Inter, system-ui, sans-serif';
                ctx.textBaseline = 'top'; ctx.fillText(node.label, nx, ny + r + 4);
              }
            }

            if (!isOverview && (dc > 1 || isHov || isSel || isHL)) {
              const bx2 = nx + r * (shared ? 0.75 : 0.66);
              const by2 = ny - r * (shared ? 0.75 : 0.66);
              ctx.fillStyle = hexA(col, 0.30); ctx.beginPath(); ctx.arc(bx2, by2, 7, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 0.7; ctx.stroke();
              ctx.fillStyle = col; ctx.font = 'bold 5.5px Inter, system-ui, sans-serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(String(dc), bx2, by2);
            }

            if (isDetail || isHov || isSel) {
              const tierLabel = tier === 'foundation' ? 'FOUND' : tier === 'core' ? 'CORE' : 'ADV';
              const tierColor = tier === 'foundation' ? '#22C55E' : tier === 'core' ? '#60A5FA' : '#94A3B8';
              ctx.font = 'bold 5.5px Inter, system-ui, sans-serif';
              const cw = ctx.measureText(tierLabel).width + 5;
              ctx.fillStyle = 'rgba(8,12,30,0.82)';
              rrect(ctx, nx - cw / 2, ny - r - 10, cw, 8, 2); ctx.fill();
              ctx.fillStyle = tierColor;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(tierLabel, nx, ny - r - 6);

              if (shared) {
                ctx.font = '500 6px Inter, system-ui, sans-serif';
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.textBaseline = 'top';
                ctx.fillText('◈ shared', nx, ny + r + (r >= 24 ? 4 : 14));
              }
            }
            return;
          }

          // ── Learning-path diamond ──────────────────────────────────
          if (node.type === 'learningPath') {
            const s    = node.size!;
            const step = node.step ?? 1;
            const glow = (isSel ? 18 : 9) * pulse * (isHov ? 1.6 : 1);

            if (isHL) {
              ctx.shadowBlur = 22; ctx.shadowColor = '#FFD700';
              ctx.save(); ctx.translate(nx, ny); ctx.rotate(Math.PI / 4);
              ctx.strokeStyle = 'rgba(255,215,0,0.5)'; ctx.lineWidth = 2;
              rrect(ctx, -s / 2 - 6, -s / 2 - 6, s + 12, s + 12, 4); ctx.stroke();
              ctx.restore(); ctx.shadowBlur = 0;
            }

            ctx.save(); ctx.translate(nx, ny); ctx.rotate(Math.PI / 4);
            ctx.shadowBlur = glow; ctx.shadowColor = isHL ? '#FFD700' : C.lp;
            ctx.fillStyle  = isSel ? 'rgba(245,158,11,0.30)' : 'rgba(245,158,11,0.13)';
            ctx.strokeStyle = isHL ? '#FFD700' : (isSel ? '#FCD34D' : isHov ? '#FFD46E' : C.lp);
            ctx.lineWidth   = (isSel || isHL) ? 2.2 : 1.6;
            rrect(ctx, -s / 2, -s / 2, s, s, 3); ctx.fill(); ctx.stroke();
            ctx.restore(); ctx.shadowBlur = 0;

            ctx.fillStyle = '#FCD34D';
            ctx.font = `bold ${s >= 30 ? 9.5 : 8.5}px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(step), nx, ny);

            ctx.fillStyle = '#F5F7FA';
            ctx.font = '500 8.5px Inter, system-ui, sans-serif';
            ctx.textBaseline = 'top';
            ctx.fillText(isOverview ? node.label.split(' ')[0] : node.label, nx, ny + s * 0.74 + 5);
          }

          ctx.globalAlpha = 1;
        });

      ctx.globalAlpha = 1;
      ctx.restore();
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(rafRef.current); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Pointer events ────────────────────────────────────────────────────────
  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
    if (draggingRef.current) {
      panRef.current.x += cx - lastMouseRef.current.x;
      panRef.current.y += cy - lastMouseRef.current.y;
      lastMouseRef.current = { x: cx, y: cy };
      panTargetRef.current = null; return;
    }
    const { gx, gy } = c2g(cx, cy);
    const node = hitTest(gx, gy);
    hovIdRef.current = node?.id ?? null;
    canvasRef.current!.style.cursor = node ? 'pointer' : 'grab';
    if (node) {
      const nap = nodeAnimPosRef.current.get(node.id) ?? { x: node.x, y: node.y };
      const { cx: sx, cy: sy } = g2c(nap.x, nap.y);
      setTip({ x: sx, y: sy, node });
    } else setTip(null);
  };

  const onDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
    const { gx, gy } = c2g(cx, cy);
    if (!hitTest(gx, gy)) {
      draggingRef.current = true;
      lastMouseRef.current = { x: cx, y: cy };
      canvasRef.current!.style.cursor = 'grabbing';
    }
  };

  const onUp = () => {
    draggingRef.current = false;
    canvasRef.current!.style.cursor = hovIdRef.current ? 'pointer' : 'grab';
  };

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const { gx, gy } = c2g(e.clientX - rect.left, e.clientY - rect.top);
    const node = hitTest(gx, gy);

    if (!node) return;
    onNodeSelect({ id: node.id, type: node.type, label: node.label });

    if (node.type === 'document') {
      expandedDocRef.current = expandedDocRef.current === node.id ? null : node.id;
    }

    if (node.type === 'cluster' && focIdRef.current !== node.id) {
      enterFocus(node);
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
    const nz = Math.max(0.22, Math.min(3.5, zoomRef.current * (e.deltaY > 0 ? 0.88 : 1.13)));
    panRef.current.x = cx - (cx - panRef.current.x) * (nz / zoomRef.current);
    panRef.current.y = cy - (cy - panRef.current.y) * (nz / zoomRef.current);
    zoomRef.current = nz;
    panTargetRef.current = null; zoomTargetRef.current = null;
  };

  // ─── Tooltip content ───────────────────────────────────────────────────────
  const tipLines = (node: GraphNode): string[] => {
    if (node.type === 'cluster') {
      const nc = node.clusterConcepts ?? 0;
      const nd = node.clusterDocs ?? 0;
      return [
        `${nc} concepts · ${nd} docs`,
        focIdRef.current === node.id ? 'Currently focused · click ✕ to exit' : 'Click to enter focus mode',
      ];
    }
    if (node.type === 'concept') {
      const tier = node.tier ?? 'core';
      const dc   = node.docCount ?? 1;
      const sh   = node.isShared ? ' · ◈ shared' : '';
      const tierLabel = tier === 'foundation' ? 'Foundation' : tier === 'core' ? 'Core' : 'Advanced';
      return [`${tierLabel} · ${dc} doc${dc !== 1 ? 's' : ''}${sh}`, 'Click to view details'];
    }
    if (node.type === 'document') {
      const ft = node.fileType ?? '';
      const cc = node.conceptCount ?? 0;
      const dd = node.density ?? 0;
      return [
        ft ? `${ft} · ${cc} concepts · ${dd}% density` : '',
        'Click to view summary',
      ].filter(Boolean);
    }
    if (node.type === 'learningPath') {
      return [`Step ${node.step ?? 1}`];
    }
    return [];
  };

  const hlActive = hlSetRef.current.size > 0;

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-30"
          style={{ background: 'rgba(11,16,32,0.6)', backdropFilter: 'blur(4px)' }}>
          <div className="text-xs font-medium" style={{ color: 'rgba(203,213,225,0.55)' }}>
            Building graph…
          </div>
        </div>
      )}

      <canvas
        ref={canvasRef} className="w-full h-full"
        onMouseMove={onMove} onMouseDown={onDown} onMouseUp={onUp}
        onClick={onClick} onWheel={onWheel}
        onMouseLeave={() => { hovIdRef.current = null; draggingRef.current = false; setTip(null); }}
        style={{ cursor: 'grab' }}
      />

      {/* ── Mode indicator ─────────────────────────────────────────── */}
      <div className="absolute top-3 left-3 flex items-center gap-2 z-20">
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
          style={{
            background: viewMode === 'focus' ? 'rgba(168,85,247,0.18)' : 'rgba(11,16,32,0.72)',
            border: `1px solid ${viewMode === 'focus' ? 'rgba(168,85,247,0.36)' : 'rgba(255,255,255,0.09)'}`,
            backdropFilter: 'blur(14px)',
          }}
        >
          <span className="text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: viewMode === 'focus' ? '#DDD6FE' : 'rgba(203,213,225,0.55)' }}>
            {viewMode === 'focus' ? '◎ Focus Mode' : '⬡ Atlas Mode'}
          </span>
          {viewMode === 'atlas' && (
            <span className="text-[9px] ml-1" style={{ color: 'rgba(203,213,225,0.30)' }}>
              click a domain to explore
            </span>
          )}
        </div>
        <button
          onClick={fitAll}
          title="Fit all nodes in view"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-semibold transition-all"
          style={{
            background: 'rgba(11,16,32,0.72)',
            border: '1px solid rgba(255,255,255,0.09)',
            backdropFilter: 'blur(14px)',
            color: 'rgba(203,213,225,0.55)',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(59,130,246,0.18)'; (e.currentTarget as HTMLButtonElement).style.color = '#93C5FD'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(11,16,32,0.72)'; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(203,213,225,0.55)'; }}
        >
          ⊞ Fit
        </button>
      </div>

      {/* ── Focus mode banner ──────────────────────────────────────── */}
      {focusLabel && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-2xl z-20"
          style={{ background: 'rgba(168,85,247,0.18)', border: '1px solid rgba(168,85,247,0.42)', backdropFilter: 'blur(16px)', boxShadow: '0 4px 24px rgba(168,85,247,0.18)' }}
        >
          <div className="w-1.5 h-1.5 rounded-full animate-pulse flex-shrink-0" style={{ background: C.hub, boxShadow: `0 0 8px ${C.hub}` }} />
          <span className="text-xs font-bold tracking-wide" style={{ color: '#DDD6FE' }}>{focusLabel}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full"
            style={{ background: 'rgba(168,85,247,0.22)', color: '#C084FC', border: '1px solid rgba(168,85,247,0.30)' }}>
            Domain Focus
          </span>
          <div className="w-px h-3 flex-shrink-0" style={{ background: 'rgba(168,85,247,0.35)' }} />
          <button
            onClick={exitFocus}
            className="flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-lg transition-all"
            style={{ background: 'rgba(168,85,247,0.22)', color: '#DDD6FE', border: '1px solid rgba(168,85,247,0.38)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.40)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(168,85,247,0.22)')}
          >
            ✕ Exit Focus
          </button>
        </div>
      )}

      {/* ── AI path banner ─────────────────────────────────────────── */}
      {hlActive && (
        <div
          className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-full z-20"
          style={{ background: 'rgba(255,215,0,0.11)', border: '1px solid rgba(255,215,0,0.28)', backdropFilter: 'blur(14px)' }}
        >
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#FFD700', boxShadow: '0 0 6px #FFD700' }} />
          <span className="text-[10px] font-semibold" style={{ color: '#FDE68A' }}>AI path active</span>
        </div>
      )}

      {/* ── Hover tooltip ──────────────────────────────────────────── */}
      {tip && (
        <div
          className="absolute pointer-events-none z-20 rounded-xl p-3 shadow-2xl"
          style={{
            left: Math.min(tip.x + 14, (canvasRef.current?.clientWidth ?? 800) - 220),
            top:  Math.max(tip.y - 74, 8),
            background: 'rgba(11,16,34,0.97)',
            border: `1px solid ${COLORS[tip.node.type]}28`,
            backdropFilter: 'blur(18px)',
            minWidth: 180,
          }}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: COLORS[tip.node.type], boxShadow: `0 0 6px ${COLORS[tip.node.type]}` }} />
            <span className="text-xs font-semibold" style={{ color: '#F5F7FA' }}>{tip.node.label}</span>
          </div>
          <div className="text-[9.5px] font-medium px-1.5 py-0.5 rounded-full inline-block mb-1.5"
            style={{ background: COLORS[tip.node.type] + '1C', color: COLORS[tip.node.type], border: `1px solid ${COLORS[tip.node.type]}28` }}>
            {tip.node.type === 'learningPath' ? 'Learning Path' : tip.node.type}
            {tip.node.isShared ? ' · shared' : ''}
          </div>
          {tipLines(tip.node).map((line, i) => (
            <div key={i} className="text-[9.5px] mt-0.5" style={{ color: '#CBD5E1', opacity: i === 0 ? 0.72 : 0.42 }}>{line}</div>
          ))}
          <div className="text-[9px] mt-1" style={{ color: '#CBD5E1', opacity: 0.28 }}>
            {adjRef.current.get(tip.node.id)?.size ?? 0} connections
          </div>
        </div>
      )}

      {/* ── Legend ─────────────────────────────────────────────────── */}
      <div
        className="absolute bottom-3 left-3 flex flex-col gap-1.5 rounded-xl px-3 py-2.5"
        style={{ background: 'rgba(11,16,32,0.82)', border: '1px solid rgba(255,255,255,0.05)', backdropFilter: 'blur(8px)' }}
      >
        {([
          [C.hub, 'Cluster / Domain'],
          [C.con, 'Concept'],
          [C.doc, 'Document'],
          [C.lp,  'Learning Path'],
        ] as [string, string][]).map(([color, label]) => (
          <div key={label} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color, boxShadow: `0 0 5px ${color}80` }} />
            <span className="text-[9px] tracking-wide" style={{ color: '#CBD5E1', opacity: 0.48 }}>{label}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 mt-0.5 pt-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="w-2 h-2 rounded-full ring-[1.5px] ring-white/40 flex-shrink-0"
            style={{ background: C.con, boxShadow: `0 0 5px ${C.con}80` }} />
          <span className="text-[9px]" style={{ color: '#CBD5E1', opacity: 0.42 }}>Shared concept</span>
        </div>
      </div>

      {/* ── Edge legend ────────────────────────────────────────────── */}
      <div
        className="absolute bottom-3 right-28 flex flex-col gap-1 rounded-xl px-3 py-2.5"
        style={{ background: 'rgba(11,16,32,0.82)', border: '1px solid rgba(255,255,255,0.05)', backdropFilter: 'blur(8px)' }}
      >
        {([
          ['#22C55E', 'Learn First',  false, '→'],
          ['#14B8A6', 'Builds On',    false, '→'],
          ['#A855F7', 'Related',      true,  '↔'],
          [C.doc,     'Source',       false, '→'],
          [C.lp,      'Study Next',   false, '→'],
        ] as [string, string, boolean, string][]).map(([color, label, dashed]) => (
          <div key={label} className="flex items-center gap-2">
            <div className="flex-shrink-0 flex items-center" style={{ width: 16 }}>
              {dashed
                ? <div style={{ width: 16, height: 1.5, background: `repeating-linear-gradient(to right,${color} 0,${color} 3px,transparent 3px,transparent 6px)`, borderRadius: 1 }} />
                : <div style={{ width: 16, height: 1.5, background: color, boxShadow: `0 0 3px ${color}70`, borderRadius: 1 }} />
              }
            </div>
            <span className="text-[9px]" style={{ color: '#CBD5E1', opacity: 0.40 }}>{label}</span>
          </div>
        ))}
      </div>

      {/* ── Controls hint ──────────────────────────────────────────── */}
      <div className="absolute bottom-3 right-3 text-right leading-relaxed" style={{ color: '#CBD5E1', opacity: 0.22, fontSize: 9 }}>
        <div>Click domain → enter focus mode</div>
        <div>Click concept / doc → view details</div>
        <div>✕ Exit Focus to return to atlas</div>
        <div>Scroll to zoom · Drag to pan</div>
      </div>
    </div>
  );
}
