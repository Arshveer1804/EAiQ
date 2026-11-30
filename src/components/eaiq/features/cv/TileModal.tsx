"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Clock, Cog, Sparkles, X } from "lucide-react";
import { BOT_NAME } from "@/data/eaiq";
import { DETAIL } from "./details";

const C = { red: "#f87171", amber: "#fbbf24", green: "#34d399", stale: "#94a3b8" } as const;

export interface ModalTile {
  id: string;
  label: string;
  value: string;
  sub: string;
  status: keyof typeof C;
  asOf: string;
  path: string[];
  rule: string;
  tenants: string[];
  why: string;
  next?: string;
}

const WEEKS = ["−7 w", "−6 w", "−5 w", "−4 w", "−3 w", "−2 w", "−1 w", "now"];

function Trend({ data, target, color, unit }: { data: number[]; target?: number; color: string; unit: string }) {
  const W = 460;
  const H = 170;
  const P = 34;
  const all = target !== undefined ? [...data, target] : data;
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.15;
  lo -= pad;
  hi += pad;
  const x = (i: number) => P + (i / (data.length - 1)) * (W - P - 10);
  const y = (v: number) => H - 22 - ((v - lo) / (hi - lo)) * (H - 40);
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${H - 22} L${x(0)},${H - 22}Z`;
  const fmt = (v: number) => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-IN") : +v.toFixed(3) + "");
  const lab = (v: number) => (unit.startsWith("₹") ? `₹ ${fmt(v)}${unit.slice(1)}` : `${fmt(v)} ${unit}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs>
        <linearGradient id="tmfill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[lo + (hi - lo) * 0.25, lo + (hi - lo) * 0.75].map((v) => (
        <g key={v}>
          <line x1={P} x2={W - 10} y1={y(v)} y2={y(v)} stroke="#fff" strokeOpacity="0.06" />
          <text x={P - 5} y={y(v) + 3} textAnchor="end" fill="#64748b" fontSize="9.5">{fmt(v)}</text>
        </g>
      ))}
      {target !== undefined && (
        <g>
          <line x1={P} x2={W - 10} y1={y(target)} y2={y(target)} stroke="#e2e8f0" strokeOpacity="0.5" strokeDasharray="4 4" />
          <text x={W - 12} y={y(target) - 4} textAnchor="end" fill="#cbd5e1" fontSize="9.5">target {fmt(target)}</text>
        </g>
      )}
      <path d={area} fill="url(#tmfill)" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" />
      {data.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === data.length - 1 ? 4.5 : 2.5} fill={i === data.length - 1 ? color : "#0b1222"} stroke={color} strokeWidth="1.5">
          <title>{`${WEEKS[i]}: ${lab(v)}`}</title>
        </circle>
      ))}
      <text x={x(data.length - 1)} y={y(data[data.length - 1]) - 12} textAnchor="end" fill="#fff" fontSize="11" fontWeight="800">{lab(data[data.length - 1])}</text>
      {WEEKS.map((w, i) => (
        <text key={w} x={x(i)} y={H - 6} textAnchor="middle" fill="#64748b" fontSize="9.5">{w}</text>
      ))}
    </svg>
  );
}

export function TileModal({ tile, onClose }: { tile: ModalTile; onClose: () => void }) {
  const d = DETAIL[tile.id];
  const st = tile.asOf === "stale" ? "stale" : tile.status;
  const color = C[st];
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  if (!d || !mounted) return null;
  const first = d.trend[0];
  const last = d.trend[d.trend.length - 1];
  const delta = last - first;
  const better = delta === 0 ? null : d.lowerBetter ? delta < 0 : delta > 0;
  const max = Math.max(...d.breakdown.map((b) => b.value), 1);

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-20 backdrop-blur-sm sm:pt-24" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={tile.label} onClick={(e) => e.stopPropagation()} className="cx-frame mb-8 w-full max-w-4xl">
        <div className="cx-bar">
          <i className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
          <p className="cx-title">{tile.label}</p>
          <span className="flex items-center gap-1 text-xs text-slate-400"><Clock className="h-3 w-3" />{tile.asOf === "stale" ? "Last reading 42 min ago · feed paused" : `As of ${tile.asOf} IST`}</span>
          <button type="button" onClick={onClose} aria-label="Close" className="ml-auto text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-[1.4fr_1fr]">
          <div className="cx-panel">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-black text-white">{tile.value}</span>
              <span className="text-sm text-slate-400">{tile.sub}</span>
              {better !== null && (
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${better ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300"}`}>
                  {better ? "Improving" : "Worsening"} over 8 weeks
                </span>
              )}
            </div>
            <p className="cx-label mt-3">Last 8 weeks</p>
            <Trend data={d.trend} target={d.target} color={color} unit={d.unit} />
          </div>

          <div className="cx-panel">
            <p className="cx-label">{d.breakdownTitle}</p>
            <div className="mt-3 space-y-3">
              {d.breakdown.map((b) => (
                <div key={b.label}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-200">{b.label}</span>
                    <span className="text-slate-400">{b.display}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(3, (b.value / max) * 100)}%`, background: C[b.st] }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="cx-panel md:col-span-2">
            <p className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-cyan"><Sparkles className="h-3 w-3" /> {BOT_NAME.toUpperCase()} insight</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-100">{d.insight}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{tile.why}</p>

            <div className="mt-4 grid gap-4 border-t border-white/[0.07] pt-4 text-xs sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-slate-500">Drill path</p>
                <div className="flex flex-wrap items-center gap-1 text-slate-300">
                  {tile.path.map((p, i) => (
                    <span key={p} className="flex items-center gap-1">
                      {i > 0 && <ChevronRight className="h-3 w-3 text-slate-500" />}
                      <span className="rounded bg-white/10 px-1.5 py-0.5">{p}</span>
                    </span>
                  ))}
                </div>
              </div>
              <dl className="space-y-1.5">
                <div className="flex gap-2"><dt className="w-24 flex-shrink-0 text-slate-500">Rule fired</dt><dd className="text-slate-200">{tile.rule}</dd></div>
                <div className="flex gap-2"><dt className="w-24 flex-shrink-0 text-slate-500">Tenants</dt><dd className="text-slate-200">{tile.tenants.length ? tile.tenants.join(" · ") : "None affected"}</dd></div>
                <div className="flex gap-2"><dt className="w-24 flex-shrink-0 text-slate-500">Computed by</dt><dd className="flex items-center gap-1 text-slate-200"><Cog className="h-3 w-3 text-eaiq-cyan" /> KPI engine · explained by Gemini</dd></div>
              </dl>
            </div>
            {tile.next && <p className="mt-4 rounded-lg border border-orange-300/40 bg-orange-400/10 px-3 py-2 text-xs font-bold text-orange-200">Recommended: {tile.next}</p>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
