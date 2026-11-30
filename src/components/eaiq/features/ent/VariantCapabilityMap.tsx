"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Check, Clock, Copy, Merge, ShieldAlert, Sparkles, Unplug } from "lucide-react";
import type { R7 } from "../RationalizationConsole";

export const R_HEX: Record<R7, string> = {
  Retire: "#ef4444", Retain: "#64748b", Rehost: "#0ea5e9", Relocate: "#6366f1", Replatform: "#8b5cf6", Repurchase: "#f59e0b", Refactor: "#059669",
};

type Risk = "eos" | "cve" | "data" | "renewal";
const RISK_META: Record<Risk, { icon: typeof ShieldAlert; label: string; cls: string }> = {
  eos: { icon: Clock, label: "End of support", cls: "text-amber-300" },
  cve: { icon: ShieldAlert, label: "Critical CVEs", cls: "text-red-300" },
  data: { icon: Unplug, label: "Data leaves the perimeter", cls: "text-red-300" },
  renewal: { icon: CalendarClock, label: "Renews within 90 days", cls: "text-amber-300" },
};

interface Tile {
  name: string;
  r: R7;
  /** ₹ lakh a year recovered by the decision. */
  lakh: number;
  /** ₹ lakh a year it costs today. */
  cost: number;
  usage: number;
  users: string;
  owner: string;
  renewal?: string;
  risks: Risk[];
  evidence: string;
  /** Name in the decision register, when the app has a full decision card. */
  focus?: string;
}

interface Overlap {
  with: string;
  pct: number;
  shared: string[];
  gap: string;
}

interface Capability {
  name: string;
  domain: string;
  keep?: string;
  overlap?: Overlap;
  apps: Tile[];
}

export const LANDSCAPE: Capability[] = [
  {
    name: "Customer management", domain: "Customer", keep: "Salesforce",
    overlap: { with: "LegacyCRM ↔ Salesforce", pct: 92, shared: ["Accounts and contacts", "Leads and opportunities", "Quotes", "Activity history"], gap: "Fax-based order intake (2 users) — move to the Partner portal" },
    apps: [
      { name: "Salesforce", r: "Retain", lakh: 0, cost: 140, usage: 92, users: "1,840 users", owner: "S. Menon", risks: [], evidence: "Primary CRM · 92% of active users" },
      { name: "LegacyCRM", r: "Retire", lakh: 64, cost: 64, usage: 8, users: "150 users", owner: "S. Menon", renewal: "31 Mar 2027", risks: ["eos"], evidence: "8% usage; every function also in Salesforce", focus: "LegacyCRM" },
      { name: "Partner CRM", r: "Retire", lakh: 21, cost: 21, usage: 11, users: "40 users", owner: "K. Rao", renewal: "In 62 days", risks: ["renewal"], evidence: "Partner records already synced to Salesforce" },
    ],
  },
  { name: "Order management", domain: "Customer", apps: [{ name: "OrderHub", r: "Refactor", lakh: 0, cost: 120, usage: 88, users: "2,300 users", owner: "R. Pillai", risks: ["cve"], evidence: "Business-critical; Java 8 with 14 critical CVEs", focus: "OrderHub" }] },
  {
    name: "Stock and warehouse", domain: "Operations", keep: "Inventory",
    overlap: { with: "WMS Lite ↔ Inventory", pct: 81, shared: ["Stock levels", "Bin locations", "Goods receipt"], gap: "Mobile scanning — available in Inventory's next release" },
    apps: [
      { name: "Inventory", r: "Replatform", lakh: 30, cost: 52, usage: 76, users: "620 users", owner: "R. Pillai", risks: [], evidence: "Database moves to AlloyDB; small code changes", focus: "Inventory" },
      { name: "WMS Lite", r: "Retire", lakh: 12, cost: 12, usage: 14, users: "35 users", owner: "R. Pillai", risks: ["eos"], evidence: "One warehouse; 81% of functions in Inventory" },
    ],
  },
  {
    name: "Document management", domain: "Operations", keep: "Google Drive",
    overlap: { with: "DocVault ↔ Google Drive", pct: 88, shared: ["Storage and sharing", "Versioning", "Search"], gap: "Records retention rules — use Google Vault" },
    apps: [
      { name: "Google Drive", r: "Retain", lakh: 0, cost: 0, usage: 95, users: "All staff", owner: "IT", risks: [], evidence: "Part of Workspace licence" },
      { name: "DocVault", r: "Repurchase", lakh: 18, cost: 45, usage: 22, users: "300 users", owner: "A. Iyer", renewal: "In 74 days", risks: ["renewal"], evidence: "3 of 4 capabilities already in Drive", focus: "DocVault" },
      { name: "SharePoint 2013", r: "Retire", lakh: 26, cost: 26, usage: 6, users: "90 users", owner: "A. Iyer", risks: ["eos", "cve"], evidence: "Out of support since 2023; 6% usage" },
    ],
  },
  { name: "HR self-service", domain: "People", apps: [{ name: "HR Portal", r: "Rehost", lakh: 22, cost: 38, usage: 71, users: "4,100 users", owner: "N. Joshi", renewal: "VMware 1 Apr 2027", risks: [], evidence: "Healthy code; the cost is the hosting", focus: "HR Portal" }] },
  { name: "Payroll", domain: "People", apps: [{ name: "Payroll", r: "Retain", lakh: 0, cost: 40, usage: 95, users: "All staff", owner: "N. Joshi", risks: [], evidence: "High value, low debt, well used", focus: "Payroll" }] },
  {
    name: "Writing and search assistants", domain: "Workplace", keep: "Gemini Enterprise",
    overlap: { with: "4 assistants ↔ Gemini Enterprise", pct: 94, shared: ["Drafting", "Summaries", "Search across documents"], gap: "Code assistant for 60 engineers — keep one specialist tool" },
    apps: [
      { name: "Gemini Enterprise", r: "Retain", lakh: 0, cost: 0, usage: 78, users: "3,200 users", owner: "CIO office", risks: [], evidence: "Inside the Google perimeter; already licensed" },
      { name: "AI assistant B", r: "Retire", lakh: 15, cost: 15, usage: 9, users: "280 users", owner: "CIO office", risks: ["data"], evidence: "Sends prompts outside the perimeter", focus: "AI assistants ×4" },
      { name: "AI assistant C", r: "Retire", lakh: 14, cost: 14, usage: 7, users: "210 users", owner: "CIO office", risks: ["data", "renewal"], evidence: "Duplicate of B; renews in 45 days", focus: "AI assistants ×4" },
      { name: "AI assistant D", r: "Retire", lakh: 12, cost: 12, usage: 5, users: "120 users", owner: "CIO office", risks: [], evidence: "Pilot that was never closed", focus: "AI assistants ×4" },
    ],
  },
  {
    name: "Reporting and analytics", domain: "Workplace", keep: "Looker",
    overlap: { with: "Crystal Reports ↔ Looker", pct: 85, shared: ["Scheduled reports", "Dashboards", "Exports"], gap: "Pixel-perfect statutory forms — rebuild 6 in Looker" },
    apps: [
      { name: "Looker", r: "Retain", lakh: 0, cost: 30, usage: 64, users: "900 users", owner: "Data office", risks: [], evidence: "Governed semantic layer" },
      { name: "Crystal Reports", r: "Retire", lakh: 9, cost: 9, usage: 12, users: "60 users", owner: "Data office", risks: ["eos"], evidence: "Runs on Windows Server 2016" },
    ],
  },
];

const DOMAINS = ["Customer", "Operations", "People", "Workplace"];
const fmtL = (l: number) => (l === 0 ? "₹ 0" : l < 100 ? `₹ ${l} lakh` : `₹ ${(l / 100).toFixed(2)} Cr`);
const isExit = (t: Tile) => t.r === "Retire" || t.r === "Repurchase";

export function VariantCapabilityMap({ sel, onSelect }: { sel: string; onSelect: (name: string) => void }) {
  const [after, setAfter] = useState(false);
  const [merged, setMerged] = useState<Record<string, boolean>>({});
  const [tileSel, setTileSel] = useState("LegacyCRM");
  const [openOverlap, setOpenOverlap] = useState<string | null>("Customer management");

  const overlaps = LANDSCAPE.filter((c) => c.overlap);
  const isMerged = (c: Capability) => after || merged[c.name];
  const recoverable = overlaps.reduce((s, c) => s + c.apps.filter(isExit).reduce((t, a) => t + a.lakh, 0), 0);
  const recovered = overlaps.filter(isMerged).reduce((s, c) => s + c.apps.filter(isExit).reduce((t, a) => t + a.lakh, 0), 0);
  const pending = overlaps.filter((c) => merged[c.name]).flatMap((c) => c.apps.filter(isExit).map((a) => `${a.name} → ${a.r}`));

  const tile = useMemo(() => {
    for (const c of LANDSCAPE) for (const a of c.apps) if (a.name === tileSel) return { a, c };
    return null;
  }, [tileSel]);

  const pick = (a: Tile, c: Capability) => {
    setTileSel(a.name);
    if (c.overlap) setOpenOverlap(c.name);
    if (a.focus) onSelect(a.focus);
  };

  return (
    <div className="px-6 py-5">
      {/* header: counter + before/after */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <p className="cx-label">Business capability map · every app the scan found</p>
        <span className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
          <Copy className="h-3.5 w-3.5" /> {overlaps.length} overlapping capabilities
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
          {fmtL(recovered)} of {fmtL(recoverable)} / yr recovered
        </span>
        <div className="ml-auto flex rounded-lg bg-white/[0.05] p-0.5 text-xs font-semibold">
          {([[false, "Today"], [true, "After 90 days"]] as const).map(([v, l]) => (
            <button key={l} type="button" onClick={() => setAfter(v)} className={`rounded-md px-3 py-1 ${after === v ? "bg-eaiq-bright text-white" : "text-slate-300 hover:text-white"}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        {/* the map */}
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
          {DOMAINS.map((d) => (
            <div key={d} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400">{d}</p>
              <div className="space-y-3">
                {LANDSCAPE.filter((c) => c.domain === d).map((c) => {
                  const done = c.overlap && isMerged(c);
                  const shown = done ? c.apps.filter((a) => !isExit(a)) : c.apps;
                  return (
                    <div key={c.name} className={`rounded-lg border p-2.5 transition-colors ${c.overlap && !done ? "border-amber-400/40 bg-amber-400/[0.05]" : done ? "border-emerald-400/40 bg-emerald-400/[0.05]" : "border-white/[0.06] bg-white/[0.03]"}`}>
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-100">{c.name}</p>
                        {c.overlap && !done && (
                          <button type="button" onClick={() => setOpenOverlap(openOverlap === c.name ? null : c.name)} className="whitespace-nowrap rounded bg-amber-400/20 px-1.5 text-[9px] font-black text-amber-200 hover:bg-amber-400/30">
                            {c.apps.length} APPS · {c.overlap.pct}% OVERLAP
                          </button>
                        )}
                        {done && <span className="flex items-center gap-1 whitespace-nowrap rounded bg-emerald-400/20 px-1.5 text-[9px] font-black text-emerald-200"><Check className="h-2.5 w-2.5" /> CONSOLIDATED</span>}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {shown.map((a) => {
                          const on = a.name === tileSel;
                          return (
                            <button
                              key={a.name}
                              type="button"
                              onClick={() => pick(a, c)}
                              className={`relative overflow-hidden rounded-md px-2 pb-1.5 pt-1 text-left text-[10.5px] font-semibold text-white transition-all hover:scale-105 ${on ? "ring-2 ring-white" : ""}`}
                              style={{ background: `${R_HEX[a.r]}${a.r === "Retain" ? "55" : "cc"}`, boxShadow: on ? `0 0 14px ${R_HEX[a.r]}` : undefined }}
                            >
                              <span className="flex items-center gap-1">
                                {a.name}
                                {a.risks.map((r) => {
                                  const M = RISK_META[r];
                                  return <M.icon key={r} className={`h-2.5 w-2.5 ${r === "renewal" ? "animate-pulse" : ""}`} aria-label={M.label} />;
                                })}
                              </span>
                              <span className="block text-[9px] font-medium opacity-80">{a.r}{a.lakh ? ` · ₹${a.lakh}L` : ""}</span>
                              {/* usage bar */}
                              <span className="absolute inset-x-0 bottom-0 h-[3px] bg-black/30"><span className="block h-full bg-white/80" style={{ width: `${a.usage}%` }} /></span>
                            </button>
                          );
                        })}
                      </div>
                      {/* why these overlap */}
                      {c.overlap && !done && openOverlap === c.name && (
                        <div className="mt-2.5 rounded-md border border-white/10 bg-black/20 p-2 text-[10.5px]">
                          <p className="flex items-center gap-1 font-bold text-amber-200"><Sparkles className="h-3 w-3" /> {c.overlap.with} · {c.overlap.pct}% functional overlap</p>
                          <p className="mt-1 text-slate-300">Shared: {c.overlap.shared.join(" · ")}</p>
                          <p className="mt-0.5 text-slate-400">Gap: {c.overlap.gap}</p>
                          <button type="button" onClick={() => setMerged((m) => ({ ...m, [c.name]: true }))} className="mt-2 flex items-center gap-1 rounded bg-emerald-500 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-emerald-400">
                            <Merge className="h-3 w-3" /> Consolidate into {c.keep} · recover ₹{c.apps.filter(isExit).reduce((t, a) => t + a.lakh, 0)}L / yr
                          </button>
                        </div>
                      )}
                      {done && <p className="mt-2 text-[10px] text-emerald-200/80">Merged into {c.keep} · ₹{c.apps.filter(isExit).reduce((t, a) => t + a.lakh, 0)}L / yr recovered</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* selected tile card */}
        <div className="space-y-3">
          {tile && (
            <div className="cx-panel">
              <div className="flex items-center gap-2">
                <span className="rounded px-2 py-0.5 text-[10px] font-black text-white" style={{ background: R_HEX[tile.a.r] }}>{tile.a.r}</span>
                <p className="font-bold">{tile.a.name}</p>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">{tile.c.name}</p>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[11px]"><span className="text-slate-400">Usage</span><span className="font-semibold">{tile.a.usage}% · {tile.a.users}</span></div>
                <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${tile.a.usage}%`, background: tile.a.usage < 25 ? "#f87171" : tile.a.usage < 60 ? "#fbbf24" : "#34d399" }} /></div>
              </div>
              <dl className="mt-3 space-y-1.5 text-[11px]">
                <div className="flex justify-between"><dt className="text-slate-400">Costs today</dt><dd className="font-semibold">₹ {tile.a.cost} lakh / yr</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Decision recovers</dt><dd className="font-semibold text-emerald-300">{tile.a.lakh ? `₹ ${tile.a.lakh} lakh / yr` : "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Owner</dt><dd className="font-semibold">{tile.a.owner}</dd></div>
                {tile.a.renewal && <div className="flex justify-between"><dt className="text-slate-400">Renewal</dt><dd className="font-semibold">{tile.a.renewal}</dd></div>}
              </dl>
              {tile.a.risks.length > 0 && (
                <div className="mt-3 space-y-1">
                  {tile.a.risks.map((r) => {
                    const M = RISK_META[r];
                    return <p key={r} className={`flex items-center gap-1.5 text-[11px] ${M.cls}`}><M.icon className="h-3 w-3" /> {M.label}</p>;
                  })}
                </div>
              )}
              <p className="mt-3 border-t border-white/[0.06] pt-2 text-[11px] text-slate-300"><b className="text-white">Evidence:</b> {tile.a.evidence}</p>
              {!tile.a.focus && <p className="mt-1 text-[10px] text-slate-500">Full decision card opens when the owner reviews it.</p>}
            </div>
          )}
          {pending.length > 0 && (
            <div className="cx-panel">
              <p className="cx-label mb-2">Added to the register · awaiting owner sign-off</p>
              {pending.map((x) => <p key={x} className="flex items-center gap-1.5 text-[11px] text-slate-200"><Clock className="h-3 w-3 text-amber-300" /> {x}</p>)}
            </div>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
            {(Object.keys(RISK_META) as Risk[]).map((r) => {
              const M = RISK_META[r];
              return <span key={r} className="flex items-center gap-1"><M.icon className="h-3 w-3" /> {M.label}</span>;
            })}
            <span className="flex items-center gap-1"><i className="h-[3px] w-4 rounded bg-white/80" /> Line under a tile = usage</span>
          </div>
        </div>
      </div>
    </div>
  );
}
