"use client";

import { Check, X } from "lucide-react";
import { CHECKS, NODES, byId, edgesFor, type CodeNode, type CodeProps } from "./graph";

const W = 1000;
const H = 450;
const CX = 500;
const CY = 225;
const RING = [0, 130, 240, 330];

/** Fixed angles keep the layout stable between steps. */
const ANGLE: Record<string, number> = {
  calc: 0, addLine: -155, finalise: -25, credit: 90, test: 180,
  api: 145, lines: -90, gst: -40, portal: -140, reports: 15,
};

function pos(n: CodeNode) {
  const a = (ANGLE[n.id] * Math.PI) / 180;
  const r = RING[n.hop];
  return { x: CX + Math.cos(a) * r * 1.3, y: CY + Math.sin(a) * r * 0.72 };
}

const STEP_NOTE = [
  "See: the graph finds everything that can feel this change, ringed by distance from the method that owns the rule.",
  "Design: moving rounding to finalise() keeps invoices correct — but credit_note_job recomputes tax per line and would break.",
  "Change: the AI edits every affected node, not one file; credit_note_job is routed to an expert.",
  "Verify: each node is checked against tests and architecture rules before the change set is accepted.",
];

export function VariantRings({ step, fixed, onFix, compact = false }: CodeProps & { compact?: boolean }) {
  const edges = edgesFor(fixed);
  const verifyFail = step === 3 && !fixed;
  return (
    <div className="px-6 py-5">
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <p className="cx-label">Blast radius · hops from the change</p>
        <span className="ml-auto flex flex-wrap gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-eaiq-cyan" /> In the impact set</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-red-400" /> Would break</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-400" /> Edited by the change</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" /> Expert review</span>
          <span>Dashed = low-confidence link</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <defs>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22c7ff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#22c7ff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {RING.slice(1).map((r, i) => (
          <g key={r}>
            <ellipse cx={CX} cy={CY} rx={r * 1.3} ry={r * 0.72} fill="none" stroke="#22c7ff" strokeOpacity={0.18 - i * 0.04} strokeDasharray="4 6">
              {step === 0 && <animate attributeName="stroke-opacity" values={`${0.05};${0.4};${0.05}`} dur="2.4s" begin={`${i * 0.4}s`} repeatCount="indefinite" />}
            </ellipse>
            <text x={CX + r * 1.3 - 4} y={CY - 6} textAnchor="end" fill="#475569" fontSize="10">hop {i + 1}</text>
          </g>
        ))}
        <circle cx={CX} cy={CY} r="70" fill="url(#core)" className="eaiq-pulse" />

        {edges.map((e) => {
          const a = pos(byId(e.from));
          const b = pos(byId(e.to));
          const bad = e.violation && step >= 3;
          const c = bad ? "#f87171" : e.afterFix ? "#34d399" : "#22c7ff";
          return (
            <g key={e.from + e.to}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeOpacity={e.conf < 70 ? 0.5 : 0.7} strokeWidth={bad ? 2.5 : 1.6} strokeDasharray={e.conf < 70 ? "5 5" : undefined} className={bad || e.afterFix ? "eaiq-flow" : ""} />
              {e.conf < 70 && <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} fill="#fbbf24" fontSize="10" textAnchor="middle">{e.conf}%</text>}
              {bad && <text x={(a.x + b.x) / 2 + 8} y={(a.y + b.y) / 2} fill="#fca5a5" fontSize="10" fontWeight="700">reads another service&apos;s table</text>}
            </g>
          );
        })}

        {NODES.filter((n) => n.id !== "api" || fixed).map((n) => {
          const { x, y } = pos(n);
          let stroke = "#22c7ff";
          if (step >= 1 && n.breaks && !fixed) stroke = "#f87171";
          if (step >= 2 && n.change === "expert") stroke = fixed ? "#34d399" : "#fbbf24";
          else if (step >= 2 && (n.change === "edit" || n.change === "new")) stroke = "#34d399";
          if (n.id === "test" && step < 2) return null;
          const w = Math.max(120, n.label.length * 6.6);
          const nodeOk = step === 3 && (n.id !== "credit" || fixed);
          return (
            <g key={n.id}>
              <rect x={x - w / 2} y={y - 18} width={w} height="36" rx="9" fill={n.hop === 0 ? "#0e3a5c" : "#0b1530"} stroke={stroke} strokeWidth={n.hop === 0 ? 2.2 : 1.6} style={{ filter: `drop-shadow(0 0 ${n.hop === 0 ? 10 : 5}px ${stroke}66)` }} />
              <text x={x} y={y - 2} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">{n.label}</text>
              <text x={x} y={y + 11} textAnchor="middle" fill="#94a3b8" fontSize="9">{n.kind}</text>
              {step === 3 && (
                <g transform={`translate(${x + w / 2 - 6}, ${y - 22})`}>
                  <circle r="8" fill={nodeOk ? "#10b981" : "#ef4444"} />
                  <text y="3.5" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="900">{nodeOk ? "✓" : "✕"}</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      {!compact && <div className="mt-1 flex flex-wrap items-start gap-4">
        <p className="flex-1 text-xs text-slate-300">{STEP_NOTE[step]}</p>
        {step === 3 && (
          <div className="flex flex-wrap gap-2">
            {CHECKS.map((c) => {
              const ok = c.ok || fixed;
              return (
                <span key={c.c} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${ok ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/15 text-red-200"}`}>
                  {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} {c.c}
                </span>
              );
            })}
            {verifyFail && <button type="button" onClick={onFix} className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold hover:bg-white/20">Route credit_note_job through the Invoice API</button>}
          </div>
        )}
      </div>}
    </div>
  );
}
