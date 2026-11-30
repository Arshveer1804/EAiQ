"use client";

import { STORM_NODES, type StormNode } from "./data";
import { ReplayBar, useReplay } from "./replay";

const W = 1000;
const H = 480;
const px = (n: StormNode) => 40 + (n.x / 100) * (W - 120);
const py = (n: StormNode) => 30 + (n.y / 100) * (H - 70);
const byId = (id: string) => STORM_NODES.find((n) => n.id === id)!;

const KIND_COLOR: Record<StormNode["kind"], string> = {
  root: "#ef4444",
  cooling: "#38bdf8",
  rack: "#f59e0b",
  server: "#a78bfa",
  network: "#94a3b8",
  tenant: "#22d3ee",
  power: "#f97316",
};

export function VariantTopology({ selected }: { selected: StormNode["incident"] }) {
  const r = useReplay();
  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          <defs>
            <radialGradient id="glow-red" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>

          {/* incident hulls */}
          <rect x="20" y="10" width={W - 40} height={H * 0.68} rx="22" fill={selected === "INC-2214" ? "#22c7ff" : "#ffffff"} fillOpacity={selected === "INC-2214" ? 0.04 : 0.015} stroke={selected === "INC-2214" ? "#22c7ff" : "#334155"} strokeOpacity={0.35} strokeDasharray="6 8" />
          <text x="40" y="34" fill="#22c7ff" fontSize="11" fontWeight="700" letterSpacing="2">INC-2214 · CHILLER 2 TRIP</text>
          <rect x="20" y={H * 0.72} width={W - 40} height={H * 0.25} rx="18" fill={selected === "INC-2215" ? "#22c7ff" : "#ffffff"} fillOpacity={selected === "INC-2215" ? 0.04 : 0.015} stroke={selected === "INC-2215" ? "#22c7ff" : "#334155"} strokeOpacity={0.35} strokeDasharray="6 8" />
          <text x="40" y={H * 0.72 + 22} fill="#94a3b8" fontSize="11" fontWeight="700" letterSpacing="2">INC-2215 · PDU-4B BREAKER</text>

          {/* edges */}
          {STORM_NODES.flatMap((a) =>
            a.feeds.map((bId) => {
              const b = byId(bId);
              const on = r.t >= b.t;
              const x1 = px(a), y1 = py(a), x2 = px(b), y2 = py(b);
              const mx = (x1 + x2) / 2;
              return (
                <g key={a.id + bId}>
                  <path d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} fill="none" stroke="#1e293b" strokeWidth="2" />
                  {on && (
                    <path d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`} fill="none" stroke={KIND_COLOR[a.kind]} strokeWidth="2.2" strokeDasharray="6 10" strokeOpacity="0.9" className="eaiq-flow" />
                  )}
                </g>
              );
            }),
          )}

          {/* nodes */}
          {STORM_NODES.map((n) => {
            const on = r.t >= n.t;
            const x = px(n), y = py(n);
            const c = KIND_COLOR[n.kind];
            const shown = on ? Math.min(n.alarms, Math.round(n.alarms * Math.min(1, (r.t - n.t) / 40 + 0.15))) : 0;
            return (
              <g key={n.id} opacity={on ? 1 : 0.35}>
                {n.kind === "root" && on && (
                  <>
                    <circle cx={x} cy={y} r="46" fill="url(#glow-red)" className="eaiq-pulse" />
                    <circle cx={x} cy={y} r="30" fill="none" stroke="#ef4444" strokeOpacity="0.6" strokeDasharray="3 5">
                      <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur="8s" repeatCount="indefinite" />
                    </circle>
                  </>
                )}
                {on && <circle cx={x} cy={y} r="18" fill={c} opacity="0.35" filter="url(#soft)" />}
                <circle cx={x} cy={y} r={n.kind === "root" ? 15 : 11} fill="#0b1530" stroke={c} strokeWidth={on ? 2.5 : 1.2} />
                <circle cx={x} cy={y} r={n.kind === "root" ? 5 : 3.5} fill={on ? c : "#334155"} />
                <text x={x} y={y + (n.kind === "root" ? 32 : 26)} textAnchor="middle" fill={on ? "#e2e8f0" : "#64748b"} fontSize="11" fontWeight="600">{n.label}</text>
                {n.alarms > 0 && on && (
                  <g transform={`translate(${x + 10}, ${y - 22})`}>
                    <rect width={String(shown).length * 7 + 12} height="16" rx="8" fill={c} fillOpacity="0.9" />
                    <text x={(String(shown).length * 7 + 12) / 2} y="11.5" textAnchor="middle" fill="#0b1530" fontSize="9.5" fontWeight="800">{shown}</text>
                  </g>
                )}
                {n.kind === "root" && on && (
                  <g transform={`translate(${x - 68}, ${y - 60})`}>
                    <rect width="136" height="20" rx="10" fill="#ef4444" />
                    <text x="68" y="13.5" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="800" letterSpacing="1">PROBABLE ROOT CAUSE</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute bottom-3 right-6 flex flex-wrap gap-3 text-[10px] text-slate-400">
          {(["cooling", "rack", "server", "network", "tenant"] as const).map((k) => (
            <span key={k} className="flex items-center gap-1 capitalize"><i className="h-2 w-2 rounded-full" style={{ background: KIND_COLOR[k] }} />{k}</span>
          ))}
        </div>
      </div>
      <ReplayBar r={r} />
    </div>
  );
}
