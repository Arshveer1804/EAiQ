"use client";

import { useState } from "react";
import { ArrowRight, CalendarDays, Check, MessageSquare } from "lucide-react";

const CHAIN = [
  { k: "Signal", v: "Checkout 5xx errors 0.2% → 6.8%" },
  { k: "Infrastructure", v: "orders-db connection pool 100%" },
  { k: "Service", v: "Checkout API" },
  { k: "Journey", v: "Pay and confirm order" },
  { k: "Transaction", v: "1,240 orders / min" },
  { k: "₹ at risk", v: "₹ 3.1 lakh / min" },
];

const PATH = [
  { t: "14:02", s: "Release 2026.11.3 deployed to Recommendations", e: "Deploy log" },
  { t: "14:05", s: "Recommendations opens 4× more DB connections per request", e: "Trace sample · 92% of spans" },
  { t: "14:06", s: "orders-db connection pool exhausted", e: "Pool metric at 100%" },
  { t: "14:07", s: "Checkout API times out on order insert", e: "Error logs · 6.8% 5xx" },
];

const AGENTS = [
  { name: "Support summariser", err: "0.4%", cost: "₹ 1,900 / day", status: "Healthy" },
  { name: "Invoice extractor", err: "7.9%", cost: "₹ 11,400 / day", status: "Error spike" },
];

export function ObservabilityConsole() {
  const [calendar, setCalendar] = useState(false);
  const [approved, setApproved] = useState(false);
  const [asked, setAsked] = useState(false);
  const [paused, setPaused] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Seamless Operations and Observability</p>
        <span className="text-xs text-slate-400">17 alerts in 10 min → 2 incidents · SLO checkout 99.9% at risk</span>
        <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-300">
          <input type="checkbox" checked={calendar} onChange={(e) => setCalendar(e.target.checked)} className="accent-eaiq-cyan" /> Overlay business calendar
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 px-5 py-3 text-xs">
        {CHAIN.map((c, i) => (
          <span key={c.k} className="flex items-center gap-1.5">
            {i > 0 && <ArrowRight className="h-3 w-3 text-slate-500" />}
            <span className={`rounded-lg px-2.5 py-1 ${i === CHAIN.length - 1 ? "bg-red-500/30 font-bold" : "bg-white/10"}`}><span className="block text-[0.6rem] text-slate-400">{c.k}</span>{c.v}</span>
          </span>
        ))}
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm font-bold">Incident 1 · Checkout errors after a deployment</p>
            <p className="text-xs text-slate-400">Causal path on the dependency graph · confidence 91%</p>
            <ol className="mt-3 space-y-2">
              {PATH.map((p) => (
                <li key={p.t} className="border-l-2 border-eaiq-cyan/60 pl-3 text-xs">
                  <span className="font-mono text-slate-400">{p.t}</span> {p.s} <span className="text-slate-500">· {p.e}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-slate-200"><b>Playbook:</b> raise the orders-db pool cap and roll back only Recommendations — do not roll back Checkout.</p>
            {approved ? <p className="mt-2 flex items-center gap-1 text-xs text-emerald-300"><Check className="h-3 w-3" /> Approved by on-call SRE · running · logged</p> : <button type="button" onClick={() => setApproved(true)} className="mt-2 rounded bg-orange-400 px-2.5 py-1 text-xs font-bold text-eaiq-navy">Approve playbook</button>}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <p className="text-sm font-bold">Incident 2 · Traffic 5× normal on the storefront</p>
            {calendar ? (
              <p className="mt-2 flex items-start gap-1.5 text-emerald-200"><CalendarDays className="mt-0.5 h-3.5 w-3.5" /> Matches the live Diwali sale campaign (started 14:00). Not an incident: scale up, do not throttle.</p>
            ) : (
              <p className="mt-2 text-amber-200">Anomaly detected. Turn on the business calendar to check for a campaign before calling it an incident.</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <p className="mb-2 flex items-center gap-1.5 font-bold"><MessageSquare className="h-3.5 w-3.5 text-eaiq-cyan" /> “p99 latency on checkout since my last commit?”</p>
            {asked ? (
              <>
                <svg viewBox="0 0 200 50" className="w-full"><polyline points="0,40 30,38 60,39 90,36 110,12 140,10 170,14 200,15" fill="none" stroke="#22c7ff" strokeWidth="2" /><line x1="100" y1="0" x2="100" y2="50" stroke="#f87171" strokeDasharray="3 3" /></svg>
                <p className="mt-1 text-slate-300">p99 went from 410 ms to 1.9 s after commit a3f9c2 (14:02). Query used: checkout_latency p99, 1-min buckets.</p>
              </>
            ) : (
              <button type="button" onClick={() => setAsked(true)} className="rounded bg-eaiq-bright px-2.5 py-1 font-bold">Ask</button>
            )}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <p className="mb-2 font-bold">AI agent health</p>
            {AGENTS.map((a) => (
              <div key={a.name} className="flex items-center gap-2 border-t border-white/5 py-1.5">
                <span className="flex-1">{a.name}</span>
                <span className="text-slate-400">{a.err} errors · {a.cost}</span>
                {a.status === "Error spike" && !paused ? <button type="button" onClick={() => setPaused(true)} className="rounded bg-red-500 px-2 py-0.5 font-bold">Pause agent</button> : <span className="text-emerald-300">{a.status === "Error spike" ? "Paused" : a.status}</span>}
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            <p className="font-bold text-white">Telemetry cost</p>
            <p className="mt-1">Log volume +40% this month · debug logs from 3 services carry no alerts — cut them to save ₹ 6.2 lakh / month.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
