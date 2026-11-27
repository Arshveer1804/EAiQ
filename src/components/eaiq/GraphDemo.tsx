"use client";

import { useMemo, useState } from "react";

type N = { id: string; label: string; col: number; row: number; kind: string };

const NODES: N[] = [
  { id: "fa", label: "Feed A", col: 0, row: 0, kind: "Grid feed" },
  { id: "fb", label: "Feed B", col: 0, row: 1, kind: "Grid feed" },
  { id: "u1", label: "UPS-1", col: 1, row: 0, kind: "UPS" },
  { id: "u2", label: "UPS-2", col: 1, row: 1, kind: "UPS" },
  { id: "pa", label: "PDU-A1", col: 2, row: 0, kind: "PDU" },
  { id: "pb", label: "PDU-B1", col: 2, row: 1, kind: "PDU" },
  { id: "r12", label: "Rack R12", col: 3, row: 0, kind: "Rack" },
  { id: "r14", label: "Rack R14", col: 3, row: 1, kind: "Rack" },
  { id: "ta", label: "Tenant Alpha", col: 4, row: 0, kind: "Tenant" },
  { id: "tb", label: "Tenant Beta", col: 4, row: 1, kind: "Tenant" },
];

const EDGES: [string, string][] = [
  ["fa", "u1"], ["fb", "u2"], ["u1", "pa"], ["u2", "pb"],
  ["pa", "r12"], ["pa", "r14"], ["pb", "r14"],
  ["r12", "ta"], ["r14", "ta"], ["r14", "tb"],
];

const COLS = 5;
const W = 900;
const H = 300;
const px = (n: N) => 80 + n.col * ((W - 160) / (COLS - 1));
const py = (n: N) => 90 + n.row * 120;

export function GraphDemo() {
  const [sel, setSel] = useState<string>("u1");

  const { down, status } = useMemo(() => {
    const down = new Set<string>();
    const stack = [sel];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const [a, b] of EDGES) if (a === cur && !down.has(b)) { down.add(b); stack.push(b); }
    }
    // A downstream node is "redundant" when it still has a feed from outside the affected set.
    const status: Record<string, "redundant" | "single" | "root"> = {};
    for (const id of down) {
      const feeds = EDGES.filter(([, b]) => b === id).map(([a]) => a);
      status[id] = feeds.some((f) => f !== sel && !down.has(f)) ? "redundant" : "single";
    }
    status[sel] = "root";
    return { down, status };
  }, [sel]);

  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
  const affected = NODES.filter((n) => down.has(n.id));
  const tenants = affected.filter((n) => n.kind === "Tenant");

  return (
    <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-eaiq-cyan">
          Try it · “What depends on {byId[sel].label}?”
        </p>
        <p className="text-xs text-slate-400">Illustrative miniature · click any node</p>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto min-w-[640px] w-full" role="img" aria-label="Facility knowledge graph example">
          {EDGES.map(([a, b]) => {
            const A = byId[a], B = byId[b];
            const hot = (a === sel || down.has(a)) && down.has(b);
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
            const fill = st === "root" ? "#1e49e2" : st === "single" ? "#b91c1c" : st === "redundant" ? "#047857" : "#0a1a4a";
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
          <p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-red-700" />Single path: would lose power</p>
          <p><i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-700" />Redundant: still fed elsewhere</p>
        </div>
      </div>
    </div>
  );
}
