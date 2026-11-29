"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Check, Package, Sparkles, ThumbsDown, ThumbsUp, Wrench, X } from "lucide-react";
import { VariantForecast } from "./pm/VariantForecast";

export type Rag = "red" | "amber" | "green";

export interface Asset {
  id: string;
  name: string;
  site: string;
  type: string;
  signal: string;
  trend: number[];
  health: number; // 0–100
  heatSensitive: boolean;
  warning?: {
    what: string;
    sure: number;
    soon: string;
    rupees: string;
    customers: string[];
    fixCost: string;
    leadDays: number;
    failDays: number;
    steps: string[];
    window: string;
  };
}

export const ASSETS: Asset[] = [
  {
    id: "ups2", name: "UPS-2 · battery string B", site: "Mumbai-1", type: "Battery", signal: "Cell 14 voltage spread", trend: [2.1, 2.2, 2.4, 2.9, 3.4, 4.1, 4.8], health: 41, heatSensitive: true,
    warning: { what: "Cell 14 is weakening and dragging down string B", sure: 85, soon: "3–5 weeks", rupees: "₹ 38 lakh", customers: ["Tenant Alpha", "Tenant Delta", "Tenant Gamma"], fixCost: "₹ 40,000", leadDays: 14, failDays: 21, steps: ["Isolate string B at the battery breaker", "Measure cell 14 internal resistance", "Replace cell 14 and torque links to spec", "Run a 10-minute discharge test", "Return string to service and log readings"], window: "Thu 02:00–04:00 · outside all tenant blackout dates" },
  },
  {
    id: "ats1", name: "ATS-1 · transfer switch", site: "Mumbai-1", type: "Transfer switch", signal: "Transfer time", trend: [18, 19, 21, 24, 27, 30, 32], health: 58, heatSensitive: false,
    warning: { what: "Worn contacts are switching slowly", sure: 72, soon: "6–9 weeks", rupees: "₹ 21 lakh", customers: ["Tenant Beta"], fixCost: "₹ 1.2 lakh", leadDays: 35, failDays: 49, steps: ["Schedule bypass of ATS-1", "Inspect and dress main contacts", "Thermograph the terminations", "Run transfer test under load"], window: "Sun 03:00–05:00 · Tenant Beta blackout ends Saturday" },
  },
  {
    id: "gen2", name: "GEN-2 · generator", site: "Pune-2", type: "Generator", signal: "Start time", trend: [8.9, 9.1, 9.4, 10.2, 11.0, 12.6, 13.9], health: 52, heatSensitive: false,
    warning: { what: "Start time is creeping up after long idle", sure: 78, soon: "2–4 weeks", rupees: "₹ 16 lakh", customers: ["Tenant Epsilon"], fixCost: "₹ 65,000", leadDays: 5, failDays: 18, steps: ["Test fuel quality and polish if needed", "Check starter batteries and charger", "Run a 2-hour load-bank test", "Record start time and load acceptance"], window: "Tue 10:00–12:00 · low load window" },
  },
  {
    id: "ch3", name: "CH-3 · chiller", site: "Mumbai-1", type: "Chiller", signal: "kW per tonne", trend: [0.62, 0.63, 0.64, 0.66, 0.68, 0.7, 0.71], health: 66, heatSensitive: true,
    warning: { what: "Efficiency is drifting, approach temperature up 1.8 °C", sure: 81, soon: "Before summer peak", rupees: "₹ 9 lakh", customers: ["Tenant Alpha"], fixCost: "₹ 85,000", leadDays: 10, failDays: 60, steps: ["Clean condenser tubes", "Check refrigerant charge", "Recalibrate approach sensors", "Verify kW per tonne at 70% load"], window: "Wed 01:00–05:00 · CH-4 carries the load" },
  },
  { id: "bb4", name: "Busbar joint B-4", site: "Chennai-1", type: "Electrical joint", signal: "Thermography ΔT", trend: [3, 3, 4, 5, 7, 9, 11], health: 47, heatSensitive: true,
    warning: { what: "A loose joint is running 11 °C above its neighbours", sure: 88, soon: "1–3 weeks", rupees: "₹ 27 lakh", customers: ["Tenant Zeta", "Tenant Eta"], fixCost: "₹ 30,000", leadDays: 2, failDays: 12, steps: ["Plan isolation of busway B", "Re-torque joint B-4 to spec", "Thermograph after 24 hours at load"], window: "Sat 00:00–02:00 · both tenants approved" } },
  { id: "ups1", name: "UPS-1 · battery string A", site: "Mumbai-1", type: "Battery", signal: "Cell voltage spread", trend: [1.9, 2.0, 1.9, 2.0, 2.0, 1.9, 2.0], health: 92, heatSensitive: true },
  { id: "crah2", name: "CRAH-2", site: "Pune-2", type: "Cooling unit", signal: "Fan current", trend: [11, 11, 11.2, 11.1, 11, 11.2, 11.1], health: 89, heatSensitive: true },
];

export function rag(h: number): Rag {
  return h < 50 ? "red" : h < 75 ? "amber" : "green";
}
const RAG_CLS: Record<Rag, string> = { red: "bg-red-400", amber: "bg-amber-400", green: "bg-emerald-400" };

function Spark({ data, tone }: { data: number[]; tone: string }) {
  const lo = Math.min(...data), hi = Math.max(...data), mid = (lo + hi) / 2;
  const span = Math.max(hi - lo, Math.abs(mid) * 0.25 || 1);
  const min = mid - span / 2, max = mid + span / 2, w = 90, h = 26;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * h}`).join(" ");
  return <svg width={w} height={h} className="overflow-visible"><polyline points={pts} fill="none" stroke={tone} strokeWidth="2" /></svg>;
}

export function PredictiveMaintenanceConsole() {
  const [season, setSeason] = useState(false);
  const [sel, setSel] = useState("ups2");
  const [done, setDone] = useState<Record<string, string[]>>({});
  const [feedback, setFeedback] = useState<Record<string, "right" | "wrong">>({});

  const assets = useMemo(
    () => ASSETS.map((a) => ({ ...a, health: season && a.heatSensitive ? a.health - 8 : a.health })).sort((x, y) => x.health - y.health),
    [season],
  );
  const a = assets.find((x) => x.id === sel)!;
  const w = a.warning;
  const steps = done[a.id] ?? [];
  const act = (k: string) => setDone((d) => ({ ...d, [a.id]: [...(d[a.id] ?? []), k] }));
  const totalRisk = assets.filter((x) => x.warning && rag(x.health) !== "green").length;
  const right = Object.values(feedback).filter((f) => f === "right").length;
  const judged = Object.keys(feedback).length;

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Predictive Maintenance</p>
        <span className="text-xs text-slate-400">{totalRisk} warnings · ₹ 1.11 Cr exposed across 3 sites</span>
        <label className="ml-auto flex items-center gap-2 text-xs text-slate-300">
          <input type="checkbox" checked={season} onChange={(e) => setSeason(e.target.checked)} className="accent-eaiq-cyan" />
          Summer readiness: tighten heat-sensitive rules
        </label>
      </div>

      <div className="border-b border-white/[0.06]">
        <VariantForecast assets={assets} sel={sel} onSelect={setSel} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-2">
          <p className="cx-label">Health · riskiest first</p>
          {assets.map((x) => (
            <button key={x.id} type="button" onClick={() => setSel(x.id)} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${x.id === sel ? "border-eaiq-cyan bg-eaiq-cyan/10" : "border-white/[0.07] bg-white/[0.035] hover:bg-white/10"}`}>
              <i className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${RAG_CLS[rag(x.health)]}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{x.name}</span>
                <span className="block text-xs text-slate-400">{x.site} · {x.signal}</span>
              </span>
              <Spark data={x.trend} tone={rag(x.health) === "green" ? "#34d399" : rag(x.health) === "amber" ? "#fbbf24" : "#f87171"} />
              <span className="w-10 text-right text-sm font-black">{x.health}</span>
            </button>
          ))}
          <p className="pt-2 text-xs text-slate-400">Model accuracy from engineer feedback: <b className="text-white">{judged ? `${Math.round((right / judged) * 100)}% of ${judged}` : "awaiting first feedback"}</b></p>
        </div>

        <div className="cx-panel">
          {!w ? (
            <div>
              <p className="text-lg font-black">{a.name}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-emerald-300"><Check className="h-4 w-4" /> Healthy · {a.health}/100. Calendar service can be safely deferred.</p>
            </div>
          ) : (
            <>
              <p className="text-[0.65rem] font-bold uppercase tracking-wider text-red-300">Predictive warning · {a.site}</p>
              <p className="mt-1 text-lg font-black">{a.name}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <p className="rounded-lg bg-white/5 p-2"><span className="block text-[0.65rem] text-slate-400">What</span>{w.what}</p>
                <p className="rounded-lg bg-white/5 p-2"><span className="block text-[0.65rem] text-slate-400">How sure · how soon</span>{w.sure}% · {w.soon}</p>
                <p className="rounded-lg bg-white/5 p-2"><span className="block text-[0.65rem] text-slate-400">At risk</span>{w.rupees} SLA exposure</p>
                <p className="rounded-lg bg-white/5 p-2"><span className="block text-[0.65rem] text-slate-400">Customers</span>{w.customers.join(", ")}</p>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-300"><Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-eaiq-cyan" /> Fixing now costs {w.fixCost} against {w.rupees} of exposure.</p>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 rounded-lg bg-white/5 p-2">
                  <Package className="h-4 w-4 text-eaiq-cyan" />
                  <span className="flex-1">Part lead time {w.leadDays} days vs predicted failure in ~{w.failDays} days{w.leadDays >= w.failDays * 0.5 ? " — order now" : ""}</span>
                  {steps.includes("part") ? <Check className="h-4 w-4 text-emerald-400" /> : <button type="button" onClick={() => act("part")} className="rounded bg-eaiq-bright px-2 py-1 text-xs font-bold">Order part</button>}
                </div>
                <div className="rounded-lg bg-white/5 p-2">
                  <div className="flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-eaiq-cyan" /><span className="flex-1">Work order drafted from the manual</span>
                    {steps.includes("wo") ? <Check className="h-4 w-4 text-emerald-400" /> : <button type="button" onClick={() => act("wo")} className="rounded bg-eaiq-bright px-2 py-1 text-xs font-bold">Draft</button>}
                  </div>
                  {steps.includes("wo") && <ol className="mt-2 list-decimal space-y-0.5 pl-8 text-xs text-slate-300">{w.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-white/5 p-2">
                  <CalendarClock className="h-4 w-4 text-eaiq-cyan" /><span className="flex-1">{w.window}</span>
                  {steps.includes("win") ? <Check className="h-4 w-4 text-emerald-400" /> : <button type="button" onClick={() => act("win")} className="rounded bg-orange-400 px-2 py-1 text-xs font-bold text-eaiq-navy">Approve window</button>}
                </div>
              </div>

              {steps.includes("win") && (
                <div className="mt-4 rounded-lg border border-white/[0.07] p-3 text-sm">
                  {feedback[a.id] ? (
                    <p className="text-emerald-300">Marked {feedback[a.id]} by the engineer · thresholds retrain tonight.</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-slate-300">Fix done. Was the warning right?</span>
                      <button type="button" onClick={() => setFeedback((f) => ({ ...f, [a.id]: "right" }))} className="flex items-center gap-1 rounded bg-emerald-500 px-2 py-1 text-xs font-bold"><ThumbsUp className="h-3 w-3" /> Right</button>
                      <button type="button" onClick={() => setFeedback((f) => ({ ...f, [a.id]: "wrong" }))} className="flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-xs font-bold"><ThumbsDown className="h-3 w-3" /> Wrong</button>
                    </div>
                  )}
                </div>
              )}
              {!steps.length && <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><X className="h-3 w-3" /> Nothing is ordered or scheduled until a person acts.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
