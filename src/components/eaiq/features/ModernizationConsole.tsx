"use client";

import { useState } from "react";
import { Check, Play, ShieldCheck } from "lucide-react";

const EOS = [
  { item: "Windows Server 2016 · 46 servers", apps: "HR Portal, LegacyCRM, 9 more", deadline: "12 Jan 2027", days: 45, cost: "Extended support ₹ 1.4 Cr vs migrate ₹ 62 lakh" },
  { item: "SQL Server 2016 · 18 instances", apps: "Inventory, Reports", deadline: "14 Jul 2026 (passed)", days: 0, cost: "Already out of support" },
  { item: "VMware · 310 VMs", apps: "38 apps in 6 dependency groups", deadline: "Renewal 1 Apr 2027", days: 124, cost: "Quote +140% · move saves ₹ 2.1 Cr / yr" },
];

const WAVES = [
  { n: 1, apps: ["HR Portal", "Payroll export"], type: "Rehost to Compute Engine", risk: "Low", cost: "₹ 18 lakh", save: "₹ 22 lakh / yr", payback: "10 months" },
  { n: 2, apps: ["Inventory", "Reports"], type: "Replatform to AlloyDB", risk: "Medium", cost: "₹ 45 lakh", save: "₹ 30 lakh / yr", payback: "18 months" },
  { n: 3, apps: ["OrderHub", "Payments adapter"], type: "Refactor Java 8 → 21 on GKE", risk: "High", cost: "₹ 1.3 Cr", save: "₹ 1.1 Cr risk avoided", payback: "16 months" },
];

const RULES = [
  "Orders above ₹ 5 lakh need a second approver (PARA-2100)",
  "GST is rounded per line, not per invoice (CALC-TAX, line 412)",
  "Back-dated orders are rejected after the 3rd working day (VALID-DATE)",
];

export function ModernizationConsole() {
  const [tab, setTab] = useState<"eos" | "waves" | "code" | "prove">("eos");
  const [approved, setApproved] = useState<Record<number, boolean>>({});
  const [runs, setRuns] = useState(0);
  const [fixed, setFixed] = useState(false);
  const match = runs === 0 ? 0 : fixed ? 100 : 99.2;
  const [signed, setSigned] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Infrastructure and Legacy Code Modernization</p>
        <span className="text-xs text-slate-400">Understand → plan → change → prove</span>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-white/10 px-5 py-3">
        {([["eos", "Out-of-support register"], ["waves", "Wave plan"], ["code", "Understand old code"], ["prove", "Prove before cutover"]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full border px-3 py-1 text-xs font-bold ${tab === k ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300"}`}>{l}</button>
        ))}
      </div>
      <div className="p-5">
        {tab === "eos" && (
          <div className="space-y-2">
            {EOS.map((e) => (
              <div key={e.item} className="grid gap-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm sm:grid-cols-[1.3fr_1fr_0.6fr]">
                <div><p className="font-bold">{e.item}</p><p className="text-xs text-slate-400">{e.apps}</p></div>
                <p className="text-xs text-slate-300">{e.cost}</p>
                <p className={`text-right text-xs font-bold ${e.days === 0 ? "text-red-300" : e.days < 60 ? "text-amber-300" : "text-slate-200"}`}>{e.deadline}<br />{e.days ? `${e.days} days left` : "Act now"}</p>
              </div>
            ))}
          </div>
        )}
        {tab === "waves" && (
          <div className="grid gap-3 md:grid-cols-3">
            {WAVES.map((w) => (
              <div key={w.n} className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
                <p className="text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-cyan">Wave {w.n} · risk {w.risk}</p>
                <p className="mt-1 font-bold">{w.apps.join(" + ")}</p>
                <p className="text-xs text-slate-400">{w.type}</p>
                <p className="mt-2 text-xs text-slate-300">Cost {w.cost} · saves {w.save} · payback {w.payback}</p>
                <p className="mt-1 text-xs text-slate-400">Grouped because they share data flows on the dependency graph.</p>
                {approved[w.n] ? <p className="mt-2 flex items-center gap-1 text-xs text-emerald-300"><Check className="h-3 w-3" /> Business case approved</p> : <button type="button" onClick={() => setApproved((a) => ({ ...a, [w.n]: true }))} className="mt-2 rounded bg-orange-400 px-2.5 py-1 text-xs font-bold text-eaiq-navy">Approve business case</button>}
              </div>
            ))}
          </div>
        )}
        {tab === "code" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
              <p className="font-bold">ORDPROC · COBOL · 182,000 lines · no documentation</p>
              <p className="mt-2 text-xs text-slate-300">Business rules pulled from the source:</p>
              <ul className="mt-1 space-y-1 text-xs text-slate-200">{RULES.map((r) => <li key={r}>• {r}</li>)}</ul>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
              <p>Call graph: 64 programs · 212 calls · 31 DB2 tables</p>
              <p className="mt-1">Framework upgrades by recipe: 41 Java 8 repos → 21 · 37 builds passing, 4 failing</p>
              <p className="mt-1">Tests generated before change: coverage 12% → 71%</p>
              <p className="mt-3 flex items-center gap-1 text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" /> Security gate: 14 CVEs fixed · open-source licences clean · PASS</p>
            </div>
          </div>
        )}
        {tab === "prove" && (
          <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
              <p className="font-bold">Side-by-side run · Inventory, old vs new</p>
              <button type="button" onClick={() => setRuns((r) => r + 50000)} className="mt-3 flex items-center gap-1.5 rounded bg-eaiq-bright px-3 py-1.5 text-xs font-bold"><Play className="h-3.5 w-3.5" /> Replay 50,000 transactions on both</button>
              <p className="mt-3 text-3xl font-black">{match}%</p>
              <p className="text-xs text-slate-400">outputs matching · {runs.toLocaleString("en-IN")} transactions compared</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
              {runs > 0 && !fixed && (
                <>
                  <p className="text-amber-200">400 differences: stock rounding on fractional units (new system rounds half-up).</p>
                  <button type="button" onClick={() => setFixed(true)} className="mt-2 rounded bg-white/10 px-2.5 py-1 font-bold">Apply fix and re-run</button>
                </>
              )}
              {fixed && <p className="text-emerald-300">All outputs match after the rounding fix.</p>}
              <p className="mt-3 text-slate-400">AI writes; proof decides. No cutover until outputs match.</p>
              {match === 100 && (signed ? <p className="mt-2 text-emerald-300">Cutover sign-off recorded · owner, SRE and CISO.</p> : <button type="button" onClick={() => setSigned(true)} className="mt-2 rounded bg-orange-400 px-2.5 py-1 font-bold text-eaiq-navy">Sign off cutover</button>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
