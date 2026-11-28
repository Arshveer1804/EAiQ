"use client";

import { useMemo, useState } from "react";

import { EDGES, NODES, blastRadius, type GNode as N } from "@/lib/eaiq/graph";

const COLS = 5;
const W = 900;
const H = 300;
const px = (n: N) => 80 + n.col * ((W - 160) / (COLS - 1));
const py = (n: N) => 90 + n.row * 120;

export function GraphDemo() {
  const [sel, setSel] = useState<string>("u1");

  const { status, affected } = useMemo(() => blastRadius(sel), [sel]);

  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  const tenants = affected.filter((n) => n.kind === "Tenant");

  return (
    <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-eaiq-cyan">
          Try it · “What depends on {byId[sel].label}?”
        </p>
        <p className="text-xs text-slate-400">Mumbai-1 reference facility · click any node</p>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto min-w-[640px] w-full" role="img" aria-label="Facility knowledge graph example">
          {EDGES.map(([a, b]) => {
            const A = byId[a], B = byId[b];
            const hot = Boolean(status[a]) && Boolean(status[b]);
            return (
              <path
                key={a + b}
                d={`M ${px(A)} ${py(A)} C ${px(A) + 60} ${py(A)}, ${px(B) - 60} ${py(B)}, ${px(B)} ${py(B)}`}
                fill="none"
                stroke={hot ? "#22c7ff" : "#334155"}
                strokeWidth={hot ? 2.5 : 1.5}
                className={hot ? "eaiq-flow" : ""}
              />
            );
          })}
          {NODES.map((n) => {
            const st = status[n.id];
            const fill = st === "root" ? "#1e49e2" : st === "lost" ? "#b91c1c" : st === "degraded" ? "#b45309" : "#0a1a4a";
            const stroke = st ? "#22c7ff" : "#475569";
            return (
              <g key={n.id} onClick={() => setSel(n.id)} className="cursor-pointer" tabIndex={0} role="button" aria-label={`Select ${n.label}`}
                 onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(n.id)}>
                <rect x={px(n) - 52} y={py(n) - 22} width="104" height="44" rx="10" fill={fill} stroke={stroke} strokeWidth="1.5" />
                <text x={px(n)} y={py(n) - 2} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">{n.label}</text>
                <text x={px(n)} y={py(n) + 13} textAnchor="middle" fill="#cbd5e1" fontSize="10">{n.kind}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Downstream</p>
          <p className="mt-1 text-3xl font-black text-white">{affected.length}</p>
          <p className="text-xs text-slate-400">components affected</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tenants in the blast radius</p>
          <p className="mt-1 text-lg font-bold text-white">{tenants.length ? tenants.map((t) => t.label).join(", ") : "None"}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
          <p className="mb-2 font-bold uppercase tracking-wider text-slate-400">Legend</p>
          <p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-eaiq-bright" />Selected</p>
          <p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-red-700" />Lost: every feed is gone</p>
          <p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-amber-700" />Degraded: still powered, no longer redundant</p>
        </div>
      </div>
    </div>
  );
}
