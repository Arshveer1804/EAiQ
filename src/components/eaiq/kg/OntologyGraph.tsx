"use client";

import { useMemo, useRef, useState } from "react";
import { Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import { DOMAINS, EDGE_TYPES, NODE_TYPES, nodeType } from "@/data/eaiqOntology";
import { CANVAS, domainColor, ontologyLayout } from "@/lib/eaiq/ontologyLayout";

interface Props {
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  /** Traversal mode: only these nodes and relationships are lit; the rest fade. */
  highlightNodes?: Set<string>;
  highlightEdges?: Set<string>;
  /** Only draw these node types (used for the neighbourhood view on a type page). */
  only?: Set<string>;
  height?: number;
  className?: string;
}

const short = (id: string) => (id.length <= 4 ? id.toUpperCase() : id.slice(0, 4).toUpperCase());

/** Point on the node's edge, so arrowheads touch the circle instead of its centre. */
function trim(to: { x: number; y: number; r: number }, ctrl: { x: number; y: number }) {
  const dx = to.x - ctrl.x, dy = to.y - ctrl.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: to.x - (dx / d) * (to.r + 3), y: to.y - (dy / d) * (to.r + 3) };
}

export function OntologyGraph({ selected, onSelect, highlightNodes, highlightEdges, only, height = 560, className = "" }: Props) {
  const pos = useMemo(() => ontologyLayout(), []);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, w: CANVAS.w, h: CANVAS.h });
  const drag = useRef<{ sx: number; sy: number; vx: number; vy: number } | null>(null);

  const edges = useMemo(() => {
    const list = EDGE_TYPES.filter((e) => !only || (only.has(e.from) && only.has(e.to)));
    // curve parallel edges between the same pair apart from each other
    const seen: Record<string, number> = {};
    return list.map((e) => {
      const key = [e.from, e.to].sort().join("|");
      const idx = (seen[key] = (seen[key] ?? -1) + 1);
      return { ...e, idx, key };
    });
  }, [only]);

  const nodes = NODE_TYPES.filter((n) => !only || only.has(n.id));
  const focus = hover ?? selected ?? null;
  const touches = (e: { from: string; to: string }) => focus !== null && (e.from === focus || e.to === focus);
  const neighbour = (id: string) => focus !== null && (id === focus || EDGE_TYPES.some((e) => (e.from === focus && e.to === id) || (e.to === focus && e.from === id)));
  const traversal = Boolean(highlightNodes);

  const zoom = (f: number) =>
    setView((v) => {
      const w = Math.max(260, Math.min(CANVAS.w, v.w * f));
      const h = (w / CANVAS.w) * CANVAS.h;
      return { x: Math.max(0, Math.min(CANVAS.w - w, v.x + (v.w - w) / 2)), y: Math.max(0, Math.min(CANVAS.h - h, v.y + (v.h - h) / 2)), w, h };
    });

  function edgePath(e: (typeof edges)[number]) {
    const a = pos[e.from], b = pos[e.to];
    if (e.from === e.to) {
      return { d: `M ${a.x - 6} ${a.y - a.r} C ${a.x - 34} ${a.y - a.r - 44}, ${a.x + 34} ${a.y - a.r - 44}, ${a.x + 6} ${a.y - a.r - 2}`, lx: a.x, ly: a.y - a.r - 40 };
    }
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // alternate sides for parallel edges
    const bend = e.idx === 0 ? 0 : (e.idx % 2 ? 1 : -1) * Math.ceil(e.idx / 2) * 34;
    const cx = mx + (-dy / len) * bend, cy = my + (dx / len) * bend;
    const sl = Math.hypot(cx - a.x, cy - a.y) || 1;
    const s = { x: a.x + ((cx - a.x) / sl) * a.r, y: a.y + ((cy - a.y) / sl) * a.r };
    const end = trim(b, { x: cx, y: cy });
    return { d: `M ${s.x} ${s.y} Q ${cx} ${cy} ${end.x} ${end.y}`, lx: (s.x + 2 * cx + end.x) / 4, ly: (s.y + 2 * cy + end.y) / 4 };
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#061033] ${className}`} style={{ height }}>
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1 rounded-xl border border-white/10 bg-eaiq-deep/90 p-1 text-white shadow-lg">
        <button type="button" aria-label="Zoom in" onClick={() => zoom(0.75)} className="rounded-lg p-2 hover:bg-white/10"><Plus className="h-4 w-4" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1.33)} className="rounded-lg p-2 hover:bg-white/10"><Minus className="h-4 w-4" /></button>
        <button type="button" aria-label="Reset view" onClick={() => setView({ x: 0, y: 0, w: CANVAS.w, h: CANVAS.h })} className="rounded-lg p-2 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
        <button type="button" aria-label="Clear selection" onClick={() => onSelect?.(null)} className="rounded-lg p-2 hover:bg-white/10"><Maximize2 className="h-4 w-4" /></button>
      </div>

      <svg
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
        role="img"
        aria-label="EAiQ ontology: node types and the relationships between them"
        onPointerDown={(e) => {
          if ((e.target as Element).closest("[data-node]")) return;
          drag.current = { sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
          (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const k = view.w / rect.width;
          setView((v) => ({
            ...v,
            x: Math.max(0, Math.min(CANVAS.w - v.w, drag.current!.vx - (e.clientX - drag.current!.sx) * k)),
            y: Math.max(0, Math.min(CANVAS.h - v.h, drag.current!.vy - (e.clientY - drag.current!.sy) * k)),
          }));
        }}
        onPointerUp={() => (drag.current = null)}
        onClick={(e) => {
          if (!(e.target as Element).closest("[data-node]")) onSelect?.(null);
        }}
      >
        <defs>
          <marker id="kg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
          </marker>
          <pattern id="kg-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(34,199,255,0.06)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="0" y="0" width={CANVAS.w} height={CANVAS.h} fill="url(#kg-grid)" />

        {edges.map((e) => {
          const lit = traversal ? highlightEdges?.has(e.name) : focus ? touches(e) : false;
          const dim = traversal ? !lit : focus ? !touches(e) : false;
          const p = edgePath(e);
          return (
            <g key={e.name} style={{ color: lit ? "#22c7ff" : "#64748b" }} opacity={dim ? 0.12 : lit ? 1 : 0.5}>
              <path d={p.d} fill="none" stroke="currentColor" strokeWidth={lit ? 2.4 : 1.1} markerEnd="url(#kg-arrow)" className={lit && traversal ? "eaiq-flow" : ""} />
              {(lit || (focus && touches(e))) && (
                <text x={p.lx} y={p.ly - 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#e2e8f0" stroke="#061033" strokeWidth="3" paintOrder="stroke">
                  {e.name}
                </text>
              )}
            </g>
          );
        })}

        {nodes.map((n) => {
          const p = pos[n.id];
          const lit = traversal ? highlightNodes?.has(n.id) : focus ? neighbour(n.id) : true;
          const isSel = selected === n.id;
          return (
            <g
              key={n.id}
              data-node
              tabIndex={0}
              role="button"
              aria-label={`${n.id}: ${n.rows.toLocaleString()} rows. Open details`}
              onClick={(ev) => {
                ev.stopPropagation();
                onSelect?.(selected === n.id ? null : n.id);
              }}
              onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), onSelect?.(n.id))}
              onMouseEnter={() => setHover(n.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover(null)}
              className="cursor-pointer outline-none"
              opacity={lit ? 1 : 0.18}
            >
              {isSel && <circle cx={p.x} cy={p.y} r={p.r + 7} fill="none" stroke="#22c7ff" strokeWidth="2" className="eaiq-pulse" />}
              <circle cx={p.x} cy={p.y} r={p.r} fill={domainColor(n.domain)} stroke="rgba(255,255,255,0.85)" strokeWidth={isSel ? 3 : 1.5} />
              <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize={p.r > 17 ? 9 : 7.5} fontWeight="800" fill="#fff">{short(n.id)}</text>
              <text x={p.x} y={p.y + p.r + 13} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#e2e8f0" stroke="#061033" strokeWidth="3" paintOrder="stroke">{n.id}</text>
            </g>
          );
        })}
      </svg>

      <p className="pointer-events-none absolute bottom-2 left-3 text-[0.65rem] font-semibold text-slate-400">
        Circle size = rows · drag to pan · click a node for details
      </p>
    </div>
  );
}

export function GraphLegend({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-4 ${className}`}>
      <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-eaiq-deep">Node colors</p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4 lg:grid-cols-7">
        {Object.entries(DOMAINS).map(([k, d]) => (
          <li key={k} className="flex items-center gap-2 text-slate-700" title={d.blurb}>
            <i className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: d.color }} />
            <span className="font-semibold">{d.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { nodeType };
