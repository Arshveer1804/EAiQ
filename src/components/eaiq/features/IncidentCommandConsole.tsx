"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Clock, FileText, History, Send, Users } from "lucide-react";

const CLOCKS = [
  { name: "Tenant Alpha · SLA penalty band", mins: 22 },
  { name: "Tenant Kappa (BFSI) · SLA penalty band", mins: 47 },
  { name: "CERT-In 6-hour report", mins: 322 },
];

const QUICK = [
  { a: "Chiller 2 controller reset attempted", why: "Runbook step 4 · fixed the March incident" },
  { a: "Vendor called", why: "Reset did not restore the compressor" },
  { a: "CH-4 brought online", why: "Restores cooling to rows E–G" },
  { a: "Tenant Alpha informed", why: "22 minutes from the penalty band" },
];

const DRAFTS = {
  Customer: "Dear Tenant Alpha, at 02:14 a chiller in Hall 3 tripped. Your racks in row F warmed but stayed within limits. A backup chiller is now carrying the load. Next update by 03:30.",
  Executive: "Incident 2214 · Chiller 2 trip, Hall 3. 2 customers near penalty; ₹ 15 lakh/hour at risk. Backup chiller online; temperatures falling. No reportable data impact so far.",
  Regulator: "CERT-In report draft · Incident 2214. Detected 02:14 IST. Nature: facility cooling failure. No unauthorised access identified. Systems affected: none confirmed. Report due by 08:14 IST.",
} as const;

const RUNBOOK = ["Confirm CH-2 trip code on the controller", "Start CH-4 and verify chilled water flow", "Raise CRAH-5/6 fan speed to 100%", "Reset the CH-2 controller (worked in March)", "Call the chiller vendor if not restored in 15 min"];

const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);

export function IncidentCommandConsole() {
  const [elapsed, setElapsed] = useState(38);
  const [log, setLog] = useState<{ t: string; a: string; why: string }[]>([
    { t: "02:14", a: "Incident opened from correlated alarms", why: "312 alarms grouped under CH-2" },
    { t: "02:16", a: "Runbook “Chiller trip and recovery” attached", why: "Matches CH-2 equipment type" },
  ]);
  const [rb, setRb] = useState<number[]>([0]);
  const [tab, setTab] = useState<keyof typeof DRAFTS>("Customer");
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const [handover, setHandover] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const stamp = () => {
    const m = 14 + elapsed + log.length;
    return `02:${String(m % 60).padStart(2, "0")}`;
  };
  const add = (a: string, why: string) => setLog((l) => [...l, { t: stamp(), a, why }]);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-red-500/10 px-5 py-3">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-400" />
        <p className="text-sm font-black">Incident 2214 · Chiller 2 tripped in Hall 3</p>
        <span className="text-xs text-slate-300">{closed ? "Closed" : `Open ${elapsed} min`} · commander: M. Rao</span>
        <span className="ml-auto text-xs text-slate-300">₹ 15 lakh / hour at risk · 2 customers</span>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400"><Clock className="h-3 w-3" /> Clocks</p>
            {CLOCKS.map((c) => (
              <div key={c.name} className="flex items-center justify-between border-t border-white/5 py-1.5 text-xs">
                <span>{c.name}</span>
                <b className={c.mins < 30 ? "text-red-300" : c.mins < 60 ? "text-amber-300" : "text-slate-200"}>{fmt(Math.max(0, c.mins - (elapsed - 38)))} left</b>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <p className="mb-1 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400"><History className="h-3 w-3" /> Similar incident</p>
            <p>March 2026 · CH-2 trip in Hall 3. Fixed by resetting the chiller 2 controller — runbook step 4. Restored in 26 min.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <p className="mb-2 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400"><BookOpen className="h-3 w-3" /> Runbook · Chiller trip and recovery</p>
            {RUNBOOK.map((s, i) => (
              <label key={s} className="flex items-start gap-2 py-0.5">
                <input type="checkbox" checked={rb.includes(i)} onChange={() => { setRb((r) => (r.includes(i) ? r.filter((x) => x !== i) : [...r, i])); if (!rb.includes(i)) add(`Runbook step ${i + 1} done`, s); }} className="mt-0.5 accent-eaiq-cyan" />
                <span className={rb.includes(i) ? "text-slate-400 line-through" : ""}>{i + 1}. {s}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Timeline · what, and why</p>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {log.map((e, i) => (
              <div key={i} className="border-l-2 border-eaiq-cyan/50 pl-3 text-xs">
                <p><span className="font-mono text-slate-400">{e.t}</span> <b>{e.a}</b></p>
                <p className="text-slate-400">Why: {e.why}</p>
              </div>
            ))}
          </div>
          <p className="mb-1.5 mt-4 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Quick log</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK.map((q) => (
              <button key={q.a} type="button" onClick={() => add(q.a, q.why)} className="rounded bg-white/10 px-2 py-1 text-[0.7rem] font-semibold hover:bg-white/20">{q.a}</button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="mb-2 flex gap-1.5">
              {(Object.keys(DRAFTS) as (keyof typeof DRAFTS)[]).map((k) => (
                <button key={k} type="button" onClick={() => setTab(k)} className={`rounded px-2 py-0.5 text-[0.7rem] font-bold ${k === tab ? "bg-eaiq-bright" : "bg-white/10"}`}>{k}</button>
              ))}
            </div>
            <p className="rounded bg-black/20 p-2 text-xs leading-relaxed text-slate-200">{DRAFTS[tab]}</p>
            {sent[tab] ? (
              <p className="mt-2 flex items-center gap-1 text-xs text-emerald-300"><Check className="h-3 w-3" /> Approved and sent · logged</p>
            ) : (
              <button type="button" onClick={() => { setSent((s) => ({ ...s, [tab]: true })); add(`${tab} update sent`, "Approved by the incident commander"); }} className="mt-2 flex items-center gap-1.5 rounded bg-orange-400 px-2.5 py-1 text-xs font-bold text-eaiq-navy"><Send className="h-3 w-3" /> Approve and send</button>
            )}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <button type="button" onClick={() => setHandover(true)} className="flex items-center gap-1.5 rounded bg-white/10 px-2.5 py-1 font-bold hover:bg-white/20"><Users className="h-3 w-3" /> Shift handover summary</button>
            {handover && <p className="mt-2 text-slate-300">Done: {log.length} actions logged, {rb.length}/{RUNBOOK.length} runbook steps. Open: CH-2 vendor visit, Tenant Kappa update due 03:30, CERT-In report by 08:14.</p>}
            <button type="button" onClick={() => { setClosed(true); add("Incident closed", "Temperatures normal for 20 min"); }} className="mt-3 flex items-center gap-1.5 rounded bg-white/10 px-2.5 py-1 font-bold hover:bg-white/20"><FileText className="h-3 w-3" /> Close and draft the incident report</button>
            {closed && <p className="mt-2 text-slate-300">Report drafted from the timeline: cause CH-2 compressor trip; impact 22 racks warmed, no customer outage; {log.length} actions with reasons; lesson — move CH-4 to auto-start. Waiting for approval.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
