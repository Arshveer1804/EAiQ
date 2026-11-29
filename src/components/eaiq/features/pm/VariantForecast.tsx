"use client";

import { rag, type Asset } from "../PredictiveMaintenanceConsole";

const RAG_HEX = { red: "#f87171", amber: "#fbbf24", green: "#34d399" } as const;
const daysLeft = (a: Asset) => a.warning?.failDays ?? 95 + (a.health - 85) * 3;

const W = 1000;
const H = 300;
const L = 60;
const R = 30;
const T = 24;
const B = 40;

function Gauge({ a, on, onClick }: { a: Asset; on: boolean; onClick: () => void }) {
  const c = RAG_HEX[rag(a.health)];
  const r = 22;
  const len = 2 * Math.PI * r;
  return (
    <button type="button" onClick={onClick} className={`flex min-w-[112px] flex-1 flex-col items-center gap-1 rounded-xl border px-2 py-3 transition-colors ${on ? "border-eaiq-cyan/60 bg-eaiq-cyan/10" : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06]"}`}>
      <svg width="60" height="60" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r={r} fill="none" stroke="#1e293b" strokeWidth="5" />
        <circle cx="30" cy="30" r={r} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(a.health / 100) * len} ${len}`} transform="rotate(-90 30 30)" style={{ filter: `drop-shadow(0 0 4px ${c})` }} />
        <text x="30" y="35" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800">{a.health}</text>
      </svg>
      <span className="text-center text-[11px] font-semibold leading-tight text-slate-200">{a.name.split(" · ")[0]}</span>
      <span className="text-[10px] text-slate-500">{a.site}</span>
    </button>
  );
}

export function VariantForecast({ assets, sel, onSelect }: { assets: Asset[]; sel: string; onSelect: (id: string) => void }) {
  const a = assets.find((x) => x.id === sel)!;
  const hist = a.trend;
  const n = hist.length;
  const slope = (hist[n - 1] - hist[n - 4]) / 3; // per week, last three weeks
  const failW = daysLeft(a) / 7;
  const thresholdRaw = hist[n - 1] + slope * failW;
  const healthy = !a.warning;
  const threshold = healthy ? hist[n - 1] * 1.6 : thresholdRaw;
  const horizonW = Math.max(6, Math.ceil(failW + 2));
  const lo = Math.min(...hist) * 0.9;
  const hi = Math.max(threshold * 1.12, hist[n - 1] * 1.2);
  const totalW = n - 1 + horizonW;
  const x = (w: number) => L + (w / totalW) * (W - L - R);
  const y = (v: number) => H - B - ((v - lo) / (hi - lo)) * (H - T - B);
  const now = n - 1;

  const histPts = hist.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const fc = Array.from({ length: horizonW + 1 }, (_, k) => {
    const v = hist[n - 1] + (healthy ? 0 : slope) * k;
    const spread = Math.abs(slope || hist[n - 1] * 0.02) * (0.4 + k * 0.45);
    return { w: now + k, v, up: v + spread, dn: v - spread };
  });
  const cone = [...fc.map((p) => `${x(p.w)},${y(p.up)}`), ...fc.slice().reverse().map((p) => `${x(p.w)},${y(p.dn)}`)].join(" ");
  const fcLine = fc.map((p) => `${x(p.w)},${y(p.v)}`).join(" ");
  const actBy = a.warning ? Math.max(0, failW - a.warning.leadDays / 7) : null;
  const c = RAG_HEX[rag(a.health)];

  return (
    <div className="px-6 py-5">
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {assets.map((x2) => (
          <Gauge key={x2.id} a={x2} on={x2.id === sel} onClick={() => onSelect(x2.id)} />
        ))}
      </div>
      <div className="mb-1 flex flex-wrap items-center gap-3">
        <p className="cx-label">{a.name} · {a.signal} · forecast</p>
        <span className="ml-auto flex flex-wrap gap-4 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-white" /> Measured</span>
          <span className="flex items-center gap-1"><i className="h-0.5 w-4" style={{ background: c }} /> Forecast</span>
          <span className="flex items-center gap-1"><i className="h-2 w-4 rounded-sm" style={{ background: c, opacity: 0.25 }} /> 95% range</span>
          <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-red-400" /> Failure threshold</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <defs>
          <clipPath id="plot"><rect x={L} y={T} width={W - L - R} height={H - T - B} /></clipPath>
          <linearGradient id="cone" x1="0" x2="1">
            <stop offset="0%" stopColor={c} stopOpacity="0.35" />
            <stop offset="100%" stopColor={c} stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="hist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* grid */}
        {Array.from({ length: totalW + 1 }, (_, i) => i).filter((i) => i % 2 === 0).map((i) => (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="#1e293b" strokeDasharray="3 5" />
            <text x={x(i)} y={H - B + 18} textAnchor="middle" fill="#64748b" fontSize="10">{i === now ? "Today" : i < now ? `−${now - i} w` : `+${i - now} w`}</text>
          </g>
        ))}
        {/* failure threshold */}
        {!healthy && (
          <g>
            <line x1={L} x2={W - R} y1={y(threshold)} y2={y(threshold)} stroke="#f87171" strokeWidth="1.5" strokeDasharray="8 5" />
            <text x={W - R} y={y(threshold) - 8} textAnchor="end" fill="#fca5a5" fontSize="11" fontWeight="700">Failure threshold</text>
          </g>
        )}
        {/* act-by window: order the part before this point */}
        {actBy !== null && (
          <g>
            <rect x={x(now)} y={T} width={Math.max(2, x(now + actBy) - x(now))} height={H - T - B} fill="#22c7ff" fillOpacity="0.06" />
            <line x1={x(now + actBy)} x2={x(now + actBy)} y1={T} y2={H - B} stroke="#22c7ff" strokeWidth="1.5" />
            <text x={x(now + actBy) + 6} y={T + 14} fill="#22c7ff" fontSize="11" fontWeight="700">Act by · {Math.round(actBy * 7)} d</text>
            <line x1={x(now + failW)} x2={x(now + failW)} y1={T} y2={H - B} stroke="#f87171" strokeOpacity="0.6" />
            <text x={x(now + failW) + 6} y={H - B - 8} fill="#fca5a5" fontSize="11" fontWeight="700">Predicted failure · {a.warning?.soon}</text>
          </g>
        )}
        {/* history + forecast */}
        <polygon points={`${x(0)},${H - B} ${histPts} ${x(now)},${H - B}`} fill="url(#hist)" />
        <polygon points={cone} fill="url(#cone)" clipPath="url(#plot)" />
        <polyline points={histPts} fill="none" stroke="#ffffff" strokeWidth="2.4" />
        <polyline points={fcLine} fill="none" stroke={c} strokeWidth="2.4" strokeDasharray="7 5" clipPath="url(#plot)" />
        {hist.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="#0b1530" stroke="#fff" strokeWidth="1.5" />)}
        <circle cx={x(now)} cy={y(hist[n - 1])} r="6" fill={c} style={{ filter: `drop-shadow(0 0 6px ${c})` }} />
      </svg>
      <p className="mt-1 text-xs text-slate-400">
        {healthy ? "Holding steady inside its normal range — calendar service can be deferred." : `${a.warning!.sure}% sure · trend projected from the last three weeks, allowing for weather and load · retrained nightly.`}
      </p>
    </div>
  );
}
