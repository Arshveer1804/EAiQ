"use client";

import { useState } from "react";
import { Check, GitBranch, X } from "lucide-react";
import { VariantCapabilityMap } from "./ent/VariantCapabilityMap";

export type R7 = "Retire" | "Retain" | "Rehost" | "Relocate" | "Replatform" | "Repurchase" | "Refactor";

export interface App {
  name: string;
  capability: string;
  value: number;
  debt: number;
  usage: number;
  cost: number; // ₹ lakh / year
  risk: string;
  r: R7;
  rupees: string;
  owner: string;
  date: string;
  why: string;
  deps: string[];
}

export const APPS: App[] = [
  { name: "LegacyCRM", capability: "Customer management", value: 30, debt: 82, usage: 8, cost: 64, risk: "Windows Server 2016 · end of support", r: "Retire", rupees: "₹ 64 lakh / yr saved", owner: "S. Menon", date: "31 Mar 2027", why: "8% usage, Salesforce already covers the same capability for 92% of users.", deps: ["Billing feed (nightly export)", "Sales reports"] },
  { name: "OrderHub", capability: "Order management", value: 92, debt: 74, usage: 88, cost: 120, risk: "Java 8 · 14 critical CVEs", r: "Refactor", rupees: "₹ 1.1 Cr risk avoided", owner: "R. Pillai", date: "30 Jun 2027", why: "Business-critical with high tech debt per line of code — refactor first.", deps: ["Payments", "Inventory", "Customer portal"] },
  { name: "HR Portal", capability: "HR self-service", value: 55, debt: 40, usage: 71, cost: 38, risk: "VMware renewal +140%", r: "Rehost", rupees: "₹ 22 lakh / yr saved", owner: "N. Joshi", date: "31 Jan 2027", why: "Healthy code, the cost problem is the hosting. Lift to Compute Engine.", deps: ["Payroll"] },
  { name: "DocVault", capability: "Document management", value: 48, debt: 35, usage: 22, cost: 45, risk: "Renews in 74 days", r: "Repurchase", rupees: "₹ 18 lakh / yr saved", owner: "A. Iyer", date: "15 Feb 2027", why: "Overlaps with Google Drive for 3 of 4 capabilities, renewal in 74 days.", deps: [] },
  { name: "Inventory", capability: "Stock and warehouse", value: 80, debt: 55, usage: 76, cost: 52, risk: "Self-managed Oracle", r: "Replatform", rupees: "₹ 30 lakh / yr saved", owner: "R. Pillai", date: "30 Sep 2027", why: "Move the database to AlloyDB, code changes are small.", deps: ["OrderHub"] },
  { name: "Payroll", capability: "Payroll", value: 85, debt: 20, usage: 95, cost: 40, risk: "None", r: "Retain", rupees: "—", owner: "N. Joshi", date: "Review Q3 2027", why: "High value, low debt, well used.", deps: [] },
  { name: "AI assistants ×4", capability: "Writing and search assistants", value: 50, debt: 10, usage: 35, cost: 58, risk: "Data leaves the perimeter on 2 tools", r: "Retire", rupees: "₹ 41 lakh / yr saved", owner: "CIO office", date: "31 Jan 2027", why: "Four assistants do the same job, keep one main assistant plus one specialist tool.", deps: [] },
];

export const R_CLS: Record<R7, string> = { Retire: "bg-red-500", Retain: "bg-slate-500", Rehost: "bg-sky-500", Relocate: "bg-indigo-500", Replatform: "bg-violet-500", Repurchase: "bg-amber-500", Refactor: "bg-emerald-600" };

export function RationalizationConsole() {
  const [filter, setFilter] = useState<R7 | "All">("All");
  const [sel, setSel] = useState("LegacyCRM");
  const [view, setView] = useState<"register" | "triage">("register");
  const [decided, setDecided] = useState<Record<string, "accepted" | "rejected">>({});
  const [checked, setChecked] = useState(false);
  const app = APPS.find((a) => a.name === sel)!;
  const list = APPS.filter((a) => filter === "All" || a.r === filter);
  const counts = APPS.reduce<Record<string, number>>((m, a) => ({ ...m, [a.r]: (m[a.r] ?? 0) + 1 }), {});

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Application Rationalization</p>
        <span className="text-xs text-slate-400">412 apps scanned · custom, SaaS, cloud and AI tools · ₹ 4.8 Cr / yr savings identified</span>
        <div className="ml-auto flex gap-2">
          {(["register", "triage"] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} className={`rounded-full border px-3 py-1 text-xs font-bold ${view === v ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300"}`}>{v === "register" ? "Decision register" : "Triage chart"}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 border-b border-white/[0.06] px-6 py-3">
        {(["All", "Retire", "Retain", "Rehost", "Replatform", "Repurchase", "Refactor"] as const).map((r) => (
          <button key={r} type="button" onClick={() => setFilter(r)} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${filter === r ? "bg-white text-eaiq-navy" : "bg-white/10 text-slate-300"}`}>
            {r}{r !== "All" && counts[r] ? ` · ${counts[r]}` : ""}
          </button>
        ))}
      </div>

      <div className="border-b border-white/[0.06]">
        <VariantCapabilityMap sel={sel} onSelect={(n) => { setSel(n); setChecked(false); }} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
        {view === "register" ? (
          <div className="space-y-1.5">
            {list.map((a) => (
              <button key={a.name} type="button" onClick={() => { setSel(a.name); setChecked(false); }} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm ${a.name === sel ? "border-eaiq-cyan bg-eaiq-cyan/10" : "border-white/[0.07] bg-white/[0.035] hover:bg-white/10"}`}>
                <span className={`w-24 rounded px-2 py-0.5 text-center text-[0.65rem] font-black ${R_CLS[a.r]}`}>{a.r}</span>
                <span className="flex-1"><b>{a.name}</b> <span className="text-xs text-slate-400">· {a.capability}</span></span>
                <span className="hidden text-xs text-slate-300 sm:block">{a.rupees}</span>
                {decided[a.name] && <span className={`text-[0.65rem] font-bold ${decided[a.name] === "accepted" ? "text-emerald-300" : "text-slate-400"}`}>{decided[a.name]}</span>}
              </button>
            ))}
          </div>
        ) : (
          <div className="cx-panel">
            <svg viewBox="0 0 400 260" className="w-full">
              <line x1="40" y1="230" x2="390" y2="230" stroke="#334155" />
              <line x1="40" y1="10" x2="40" y2="230" stroke="#334155" />
              <text x="215" y="252" fill="#94a3b8" fontSize="10" textAnchor="middle">Tech debt per line of code →</text>
              <text x="14" y="120" fill="#94a3b8" fontSize="10" textAnchor="middle" transform="rotate(-90 14 120)">Business impact →</text>
              <text x="380" y="22" fill="#f87171" fontSize="9" textAnchor="end">Refactor first</text>
              {APPS.filter((a) => filter === "All" || a.r === filter).map((a) => (
                <g key={a.name} onClick={() => setSel(a.name)} className="cursor-pointer">
                  <circle cx={40 + a.debt * 3.4} cy={230 - a.value * 2.1} r={6 + a.cost / 10} fill={a.name === sel ? "#22c7ff" : "#3b82f6"} fillOpacity={0.55} stroke="#fff" strokeOpacity={0.4} />
                  <text x={40 + a.debt * 3.4} y={230 - a.value * 2.1 + 3} fill="#fff" fontSize="8" textAnchor="middle">{a.name.split(" ")[0]}</text>
                </g>
              ))}
            </svg>
            <p className="text-xs text-slate-400">Bubble size = annual cost. Click a bubble to open its decision.</p>
          </div>
        )}

        <div className="cx-panel text-sm">
          <p className="flex items-center gap-2"><span className={`rounded px-2 py-0.5 text-xs font-black ${R_CLS[app.r]}`}>{app.r}</span><b>{app.name}</b></p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {[["Value", app.value], ["Tech debt", app.debt], ["Usage", app.usage]].map(([k, v]) => (
              <div key={k as string}><p className="text-slate-400">{k}</p><div className="mt-1 h-1.5 rounded bg-white/10"><div className="h-full rounded bg-eaiq-cyan" style={{ width: `${v}%` }} /></div></div>
            ))}
            <div><p className="text-slate-400">Cost</p><p className="font-bold">₹ {app.cost} lakh / yr</p></div>
          </div>
          <p className="mt-3 text-xs text-slate-300"><b className="text-white">Why:</b> {app.why}</p>
          <p className="mt-1 text-xs text-slate-300"><b className="text-white">Risk:</b> {app.risk}</p>
          <p className="mt-1 text-xs text-slate-300"><b className="text-white">₹ impact · owner · date:</b> {app.rupees} · {app.owner} · {app.date}</p>
          <p className="mt-1 text-xs text-slate-400">Confidence 86% · evidence: code scan, 90-day usage, licence invoices</p>
          {app.r === "Retire" && (
            <div className="mt-3 rounded bg-black/20 p-2 text-xs">
              {checked ? (
                <p><GitBranch className="mr-1 inline h-3 w-3 text-eaiq-cyan" />Depends on it: {app.deps.length ? app.deps.join(", ") : "nothing"} — {app.deps.length ? "re-point before switch-off" : "safe to switch off"}.</p>
              ) : (
                <button type="button" onClick={() => setChecked(true)} className="font-bold text-eaiq-cyan">Check dependencies before retiring →</button>
              )}
            </div>
          )}
          {decided[app.name] ? (
            <p className="mt-3 text-xs text-emerald-300">Owner {decided[app.name]} the decision · recorded in the register.</p>
          ) : (
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setDecided((d) => ({ ...d, [app.name]: "accepted" }))} className="flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-xs font-bold"><Check className="h-3 w-3" /> Owner accepts</button>
              <button type="button" onClick={() => setDecided((d) => ({ ...d, [app.name]: "rejected" }))} className="flex items-center gap-1 rounded bg-white/15 px-2.5 py-1 text-xs font-bold"><X className="h-3 w-3" /> Reject with reason</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
