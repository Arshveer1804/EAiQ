"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, RefreshCw, Server, UserCheck } from "lucide-react";
import { MEASURES } from "./ent";

/** What each measure is worth if fixed, where its score comes from, and its target. */
const EXTRA: Record<string, { lakh: number; source: string; target: number; owner: string }> = {
  "Technology diversity": { lakh: 18, source: "E1", target: 70, owner: "Enterprise architect" },
  "End-of-life exposure": { lakh: 62, source: "E1", target: 80, owner: "Head of IT Ops" },
  "Hosting footprint": { lakh: 24, source: "Cloud inventory", target: 75, owner: "Head of IT Ops" },
  "Redundant applications": { lakh: 85, source: "E1", target: 75, owner: "CIO office" },
  "Modernization debt": { lakh: 70, source: "E2", target: 70, owner: "Enterprise architect" },
  "Ownership coverage": { lakh: 6, source: "CMDB", target: 95, owner: "CIO office" },
  "Release gate coverage": { lakh: 30, source: "E3", target: 85, owner: "Head of IT Ops" },
  "Lead time": { lakh: 12, source: "E3", target: 80, owner: "Head of IT Ops" },
  "Change failure rate": { lakh: 34, source: "E3", target: 80, owner: "Head of IT Ops" },
  "Idle resources": { lakh: 21, source: "Cloud inventory", target: 85, owner: "CFO / FinOps" },
  "Commitment coverage": { lakh: 28, source: "Billing export", target: 80, owner: "CFO / FinOps" },
  "Cost allocation tags": { lakh: 9, source: "Cloud inventory", target: 90, owner: "CFO / FinOps" },
};

const AREAS = ["Landscape", "Applications", "Pipelines", "Cloud"] as const;

type Row = { id: string; what: string; tail: string; warn?: boolean };
const EVIDENCE: Record<string, { title: string; icon: "server" | "alert" | "copy"; rows: Row[] }> = {
  "Idle resources": {
    title: "Idle for 30+ days",
    icon: "server",
    rows: [
      { id: "vm-rpt-batch-07", what: "Reporting Warehouse · Data office", tail: "idle 61 d · ₹4.2L" },
      { id: "vm-legacycrm-db2", what: "LegacyCRM · S. Menon", tail: "idle 118 d · ₹3.8L" },
      { id: "gke-pool-old-2", what: "No app mapped · No owner", tail: "idle 92 d · ₹5.1L", warn: true },
      { id: "vm-uat-orders-3", what: "OrderHub (UAT) · R. Pillai", tail: "idle 44 d · ₹2.6L" },
    ],
  },
  "End-of-life exposure": {
    title: "Out of vendor support",
    icon: "alert",
    rows: [
      { id: "Windows Server 2012 R2", what: "14 servers · Billing, HR Portal", tail: "ended Oct 2023", warn: true },
      { id: "Oracle DB 12c", what: "LegacyCRM, Reporting Warehouse", tail: "ended Mar 2022", warn: true },
      { id: "Java 8 runtime", what: "9 apps · incl. ERP Adapter", tail: "paid support only" },
      { id: "CentOS 7", what: "22 VMs · batch and integration", tail: "ended Jun 2024", warn: true },
    ],
  },
  "Redundant applications": {
    title: "Same capability, paid twice",
    icon: "copy",
    rows: [
      { id: "LegacyCRM + SalesCloud", what: "Customer records · 61% user overlap", tail: "₹38L/yr" },
      { id: "3 reporting tools", what: "Reporting Warehouse, QuickBI, ExcelHub", tail: "₹24L/yr" },
      { id: "2 ticketing tools", what: "ServiceDesk, HelpTrack", tail: "₹14L/yr" },
      { id: "2 file-share platforms", what: "DocVault, ShareSpace", tail: "₹9L/yr" },
    ],
  },
};

const tone = (score: number, target: number) => (score >= target ? "#10b981" : score >= target - 20 ? "#f59e0b" : "#ef4444");
/** Weighted estate score, with any fixed measures lifted to their target. */
const estate = (fixed: Record<string, boolean>) =>
  Math.round(MEASURES.reduce((t, m) => t + (fixed[m.name] ? Math.max(m.score, EXTRA[m.name].target) : m.score) * m.weight, 0) / MEASURES.reduce((t, m) => t + m.weight, 0));
const TOTAL_LAKH = Object.values(EXTRA).reduce((t, x) => t + x.lakh, 0);
const cr = (lakh: number) => (lakh >= 100 ? `₹ ${(lakh / 100).toFixed(2)} Cr` : lakh ? `₹ ${lakh} L` : "₹ 0");

function Gauge({ score, target, ghost }: { score: number; target: number; ghost?: boolean }) {
  const r = 20;
  const len = Math.PI * r;
  const c = tone(score, target);
  const tA = Math.PI * (1 - target / 100);
  const arc = `M 8 30 A ${r} ${r} 0 0 1 48 30`;
  return (
    <svg width="56" height="34" viewBox="0 0 56 34">
      <path d={arc} fill="none" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
      {ghost && <path d={arc} fill="none" stroke="#0ea5e9" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(target / 100) * len} ${len}`} />}
      <path d={arc} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(score / 100) * len} ${len}`} />
      <line x1={28 + Math.cos(tA) * 15} y1={30 - Math.sin(tA) * 15} x2={28 + Math.cos(tA) * 25} y2={30 - Math.sin(tA) * 25} stroke="#0f172a" strokeWidth="1.5" />
      <text x="28" y="31" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">{score}</text>
    </svg>
  );
}

/* ───────── value strip (both tabs) ───────── */

function ValueStrip({ started }: { started: Record<string, boolean> }) {
  const flight = MEASURES.filter((m) => started[m.name]).reduce((t, m) => t + EXTRA[m.name].lakh, 0);
  const now = estate({});
  const next = estate(started);
  const pct = (flight / TOTAL_LAKH) * 100;
  return (
    <div className="grid gap-4 border-b border-slate-100 px-5 py-4 md:grid-cols-[1.6fr_1fr]">
      <div>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
          <span><b className="text-xl font-black text-slate-900">{cr(TOTAL_LAKH)}</b> <span className="text-slate-500">a year identified</span></span>
          <span><b className="text-xl font-black text-sky-600">{cr(flight)}</b> <span className="text-slate-500">approved, in flight</span></span>
          <span><b className="text-xl font-black text-emerald-600">₹ 0</b> <span className="text-slate-500">realised · counted after release</span></span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-sky-500 transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-3 md:justify-end">
        <span className="text-sm text-slate-500">Estate score</span>
        <span className="text-3xl font-black text-slate-900">{now}</span>
        {next > now && (
          <>
            <span className="text-slate-400">→</span>
            <span className="text-3xl font-black text-sky-600">{next}</span>
            <span className="text-xs text-slate-500">when approved work lands</span>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── A · Estate scorecard ───────── */

function Scorecard({ started }: { started: Record<string, boolean> }) {
  const [runs, setRuns] = useState(1);
  const [spin, setSpin] = useState(false);
  const top3 = useMemo(
    () => [...MEASURES].map((m) => ({ ...m, ratio: ((100 - m.score) * m.weight) / m.effort })).sort((a, b) => b.ratio - a.ratio).slice(0, 3).map((m) => m.name),
    [],
  );
  const rerun = () => {
    setSpin(true);
    setTimeout(() => { setSpin(false); setRuns((r) => r + 1); }, 900);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <span className="text-sm text-slate-600">Top 3 to fix: <b>{top3.join(" · ")}</b></span>
        <button type="button" onClick={rerun} className="ml-auto flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <RefreshCw className={`h-3.5 w-3.5 ${spin ? "animate-spin" : ""}`} /> Re-run scan
        </button>
      </div>
      {runs > 1 && <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">Run {runs} on unchanged data · same scores, same ranking.</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {AREAS.map((a) => (
          <div key={a} className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{a}</p>
            <div className="space-y-2">
              {MEASURES.filter((m) => m.area === a).map((m) => {
                const x = EXTRA[m.name];
                return (
                  <div key={m.name} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5">
                    <Gauge score={m.score} target={x.target} ghost={started[m.name]} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-slate-800">{m.name}</p>
                      <p className="text-[10.5px] text-slate-500">Target {x.target} · from {x.source}</p>
                    </div>
                    {started[m.name] && <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-sky-700">IN FLIGHT</span>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-slate-500">Needle = target · blue arc = where approved work takes it. Scores come from stored E1–E3 results, the CMDB and cloud billing.</p>
    </div>
  );
}

/* ───────── B · Fix-first plan ───────── */

function FixFirst({ started, onStart }: { started: Record<string, boolean>; onStart: (name: string) => void }) {
  const [sel, setSel] = useState("Idle resources");
  const [hover, setHover] = useState<string | null>(null);
  const items = MEASURES.map((m) => ({ ...m, ...EXTRA[m.name], value: (100 - m.score) * m.weight })).sort((a, b) => b.value / b.effort - a.value / a.effort);
  const s = items.find((i) => i.name === sel)!;
  const ev = EVIDENCE[s.name];
  const W = 520;
  const H = 320;
  const P = 44;
  const MAX = 95;
  const sx = (e: number) => P + ((e - 0.5) / 5) * (W - 2 * P);
  const sy = (v: number) => H - P - (v / MAX) * (H - 2 * P);
  const now = estate(started);
  const ifFixed = estate({ ...started, [s.name]: true });
  const Icon = ev?.icon === "alert" ? AlertTriangle : ev?.icon === "copy" ? Copy : Server;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="mx-auto w-full max-w-[480px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          <rect x={sx(0.5)} y={sy(MAX)} width={sx(2.5) - sx(0.5)} height={sy(0) - sy(MAX)} fill="#10b981" fillOpacity="0.06" rx="8" />
          <text x={sx(0.5) + 10} y={sy(MAX) + 18} fill="#059669" fontSize="11" fontWeight="800" letterSpacing="1.5">QUICK WINS</text>
          <rect x={sx(2.5)} y={sy(MAX)} width={sx(5.5) - sx(2.5)} height={sy(45) - sy(MAX)} fill="#0ea5e9" fillOpacity="0.06" rx="8" />
          <text x={sx(5.5) - 10} y={sy(MAX) + 18} textAnchor="end" fill="#0284c7" fontSize="11" fontWeight="800" letterSpacing="1.5">BIG BETS</text>
          {[0, 25, 50, 75].map((v) => (
            <g key={v}>
              <line x1={P} x2={W - P} y1={sy(v)} y2={sy(v)} stroke="#f1f5f9" />
              <text x={P - 6} y={sy(v) + 3} textAnchor="end" fill="#94a3b8" fontSize="10">{v}</text>
            </g>
          ))}
          {/* fix-first line: ₹ 15 lakh a year per unit of effort */}
          <line x1={sx(0.5)} y1={sy(7.5)} x2={sx(5.5)} y2={sy(82.5)} stroke="#6366f1" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="#cbd5e1" />
          <line x1={P} x2={P} y1={P / 2} y2={H - P} stroke="#cbd5e1" />
          {[1, 2, 3, 4, 5].map((e) => <text key={e} x={sx(e)} y={H - P + 14} textAnchor="middle" fill="#94a3b8" fontSize="10">{e}</text>)}
          <text x={W / 2} y={H - 8} textAnchor="middle" fill="#64748b" fontSize="11">Effort →</text>
          <text x={12} y={H / 2} textAnchor="middle" fill="#64748b" fontSize="11" transform={`rotate(-90 12 ${H / 2})`}>₹ lakh a year if fixed →</text>
          {items.map((i, k) => {
            const on = i.name === sel;
            const r = 5 + Math.sqrt(i.lakh) * 1.2;
            const same = items.filter((o, j) => j < k && o.effort === i.effort && Math.abs(o.lakh - i.lakh) < 14).length;
            const cx = sx(i.effort) + same * (r + 8);
            const cy = sy(i.lakh);
            const c = started[i.name] ? "#0ea5e9" : tone(i.score, i.target);
            const label = on || hover === i.name || k < 3;
            return (
              <g key={i.name} onClick={() => setSel(i.name)} onMouseEnter={() => setHover(i.name)} onMouseLeave={() => setHover(null)} className="cursor-pointer">
                {on && <circle cx={cx} cy={cy} r={r + 7} fill={c} opacity="0.18" className="eaiq-pulse" />}
                <circle cx={cx} cy={cy} r={r} fill={c} fillOpacity={on ? 0.85 : 0.5} stroke="#fff" strokeWidth="1.5" />
                {label && (
                  <text x={cx + r + 5} y={cy + 4} fill="#0f172a" fontSize="10.5" fontWeight={on ? 800 : 600} paintOrder="stroke" stroke="#fff" strokeWidth="3">
                    {k < 3 ? `${k + 1}. ` : ""}{i.name}{hover === i.name && !on ? ` · ₹${i.lakh}L` : ""}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <p className="text-[11px] text-slate-500">Dot size = ₹ a year if fixed · dashed line = ₹15L a year per effort point · hover or click a dot</p>
      </div>

      <div className="space-y-3">
        <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">
          {items.map((i, k) => (
            <button key={i.name} type="button" onClick={() => setSel(i.name)} className={`flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left text-sm last:border-0 ${i.name === sel ? "bg-eaiq-ice" : "hover:bg-slate-50"}`}>
              <span className="w-5 text-right font-black text-slate-400">{k + 1}</span>
              <span className="flex-1 font-semibold text-slate-800">{i.name}</span>
              <span className="text-xs text-slate-500">₹ {i.lakh}L/yr</span>
              {started[i.name] ? <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">In flight</span> : <span className="text-[10px] text-slate-400">effort {i.effort}</span>}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{s.area} · from {s.source}</p>
              <p className="text-base font-black text-slate-900">{s.name}</p>
              <p className="mt-1 text-sm text-slate-600">Score {s.score} → target {s.target} · <b className="text-emerald-700">₹ {s.lakh} lakh a year</b> · owner {s.owner}</p>
            </div>
            <div className="text-center">
              <Gauge score={s.score} target={s.target} ghost />
              <p className="text-[10px] text-slate-500">Estate <b className="text-slate-800">{now}</b>{ifFixed > now && <> → <b className="text-sky-600">{ifFixed}</b></>}</p>
            </div>
          </div>
          {ev && (
            <div className="mt-3">
              <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">{ev.title}</p>
              <div className="overflow-hidden rounded-lg border border-slate-200 text-[11.5px]">
                {ev.rows.map((v) => (
                  <div key={v.id} className="flex items-center gap-2 border-b border-slate-100 px-2.5 py-1.5 last:border-0">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${v.warn ? "text-red-500" : "text-slate-400"}`} />
                    <span className="w-40 truncate font-mono">{v.id}</span>
                    <span className={`flex-1 truncate ${v.warn && ev.icon === "server" ? "font-semibold text-red-600" : "text-slate-700"}`}>{v.what}</span>
                    <span className={v.warn && ev.icon === "alert" ? "font-semibold text-red-600" : "text-slate-500"}>{v.tail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border-2 border-orange-300 bg-orange-50 p-3.5">
          {started[s.name] ? (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> Approved by {s.owner} · work started · tracked to target</p>
          ) : (
            <>
              <p className="flex items-center gap-1.5 text-sm font-black text-slate-900"><UserCheck className="h-4 w-4 text-orange-600" /> The owner decides which optimization starts</p>
              <button type="button" onClick={() => onStart(s.name)} className="mt-2 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-bold text-white hover:bg-orange-600">Approve as {s.owner}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const FLOW: { t: string; d: string }[] = [
  { t: "Read", d: "Stored E1–E3 results, billing export, CMDB" },
  { t: "Score", d: "12 measures · same inputs, same scores" },
  { t: "Rank", d: "Value over effort, in ₹" },
  { t: "Approve", d: "Owner decides what starts" },
  { t: "Track", d: "Score and ₹ to target · realised after release" },
];

function Flow() {
  return (
    <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
      <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">How the scan works</p>
      <ol className="grid gap-2 sm:grid-cols-5">
        {FLOW.map((f, i) => (
          <li key={f.t} className="relative rounded-lg border border-slate-200 bg-white px-3 py-2">
            <p className="text-[12px] font-black text-slate-900"><span className="mr-1 text-eaiq-bright">{i + 1}</span>{f.t}</p>
            <p className="text-[11px] leading-snug text-slate-600">{f.d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[11px] text-slate-500">No new scans of production systems: E4 reuses what E1–E3 have already verified, and re-scores when they or the billing and CMDB feeds change.</p>
    </div>
  );
}

/* ───────── panel ───────── */

export function EstateIntel({ onLog }: { onLog: (who: string, what: string) => void }) {
  const [tab, setTab] = useState<"score" | "plan">("score");
  const [started, setStarted] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "plan") setTab("plan");
  }, []);
  const start = (name: string) => {
    setStarted((s) => ({ ...s, [name]: true }));
    onLog(EXTRA[name].owner, `approved optimization: ${name}`);
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Estate intelligence · 4 areas · 12 measures</p>
        <div className="ml-auto flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
          {([["score", "Estate scorecard"], ["plan", "Fix-first plan"]] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 ${tab === k ? "bg-eaiq-bright text-white shadow" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>
          ))}
        </div>
      </div>
      <ValueStrip started={started} />
      <p className="border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-sm text-slate-700">
        {tab === "score"
          ? "One scorecard across landscape, applications, pipelines and cloud, built from what E1–E3 already found."
          : "What to fix first, ranked by value over effort, with the rupees behind each item and the owner who approves it."}
      </p>
      <div className="p-5">{tab === "score" ? <Scorecard started={started} /> : <FixFirst started={started} onStart={start} />}</div>
      <Flow />
    </div>
  );
}
