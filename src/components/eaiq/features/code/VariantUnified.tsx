"use client";

import { useState } from "react";
import { Building2, Check, FileCode2, Gauge, IndianRupee, Replace, Users, X } from "lucide-react";
import { CHECKS, type CodeProps } from "./graph";
import { VariantRings } from "./VariantRings";
import { FILES } from "./files";

const BUSINESS = [
  { icon: Building2, k: "Downstream apps", v: "6", d: "GST e-invoicing, portal, reports +3" },
  { icon: IndianRupee, k: "Invoices affected", v: "₹ 3.2 Cr / day", d: "Every B2B e-invoice" },
  { icon: Users, k: "Teams to inform", v: "3", d: "Billing, Finance, Partners" },
  { icon: Gauge, k: "Found in", v: "1.8 s", d: "214 classes · 38 tables" },
];

const OPTIONS = [
  { name: "Round at the invoice total", pick: true, effort: "4 days", risk: "Low", breaks: "credit_note_job → expert", ok: "Matches the GST rule" },
  { name: "Keep per-line, add a correction line", pick: false, effort: "7 days", risk: "Medium", breaks: "GST portal rejects correction lines", ok: "Keeps stored line tax" },
];

export function VariantUnified({ step, fixed, onFix }: CodeProps) {
  const [file, setFile] = useState(0);
  const [replayed, setReplayed] = useState(false);
  const f = FILES[file];

  return (
    <div>
      <div>
        <div className="border-b border-white/[0.06]">
          <VariantRings step={step} fixed={fixed} onFix={onFix} compact />
        </div>

        <div className="p-6">
          {step === 0 && (
            <>
              <p className="cx-label mb-3">Business impact</p>
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {BUSINESS.map((b) => (
                  <div key={b.k} className="cx-panel !p-3.5">
                    <p className="flex items-center gap-1.5 text-[10.5px] text-slate-400"><b.icon className="h-3.5 w-3.5 text-eaiq-cyan" />{b.k}</p>
                    <p className="mt-1 text-xl font-black text-white">{b.v}</p>
                    <p className="text-[10.5px] leading-snug text-slate-400">{b.d}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p className="cx-label mb-3">Design options</p>
              <div className="grid gap-2.5 lg:grid-cols-2">
                {OPTIONS.map((o) => (
                  <div key={o.name} className={`rounded-xl border p-3.5 ${o.pick ? "border-eaiq-cyan/60 bg-eaiq-cyan/[0.07]" : "border-white/[0.07] bg-white/[0.03] opacity-80"}`}>
                    <p className="flex items-center gap-2 text-sm font-bold">{o.name}{o.pick && <span className="rounded-full bg-eaiq-cyan/30 px-2 text-[9px] font-black uppercase">Recommended</span>}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                      <p><span className="text-slate-400">Effort</span> <b>{o.effort}</b></p>
                      <p><span className="text-slate-400">Risk</span> <b className={o.risk === "Low" ? "text-emerald-300" : "text-amber-300"}>{o.risk}</b></p>
                    </div>
                    <p className="mt-1.5 text-[11px] text-red-200">Breaks: {o.breaks}</p>
                    <p className="text-[11px] text-slate-300">{o.ok}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <p className="cx-label mr-auto">Change set</p>
                {FILES.map((x, i) => (
                  <button key={x.path} type="button" onClick={() => setFile(i)} className={`flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10.5px] ${i === file ? "bg-eaiq-cyan/20 text-white" : "bg-white/[0.04] text-slate-400 hover:text-white"}`}>
                    <FileCode2 className="h-3 w-3" />{x.path.split("/").pop()?.replace(".java", "")}
                  </button>
                ))}
              </div>
              <div className="overflow-hidden rounded-xl border border-white/[0.07]">
                <div className="flex items-center justify-between bg-white/[0.04] px-3 py-1.5 text-[10.5px]">
                  <span className="font-mono text-slate-300">{f.path}</span>
                  <span className={f.owner === "Expert" ? "font-bold text-amber-300" : "text-slate-400"}>{f.owner} · <span className="text-emerald-400">+{f.add}</span> <span className="text-red-400">−{f.del}</span></span>
                </div>
                <div className="overflow-x-auto bg-[#050b1c] py-1.5 font-mono text-[11px] leading-6">
                  {f.diff.map((l, i) => (
                    <div key={i} className={`whitespace-pre px-3 ${l.t === "+" ? "bg-emerald-500/10 text-emerald-200" : l.t === "-" ? "bg-red-500/10 text-red-200" : "text-slate-300"}`}>
                      <span className="mr-2 inline-block w-3 select-none text-slate-600">{l.t === " " ? "" : l.t}</span>{l.s}
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Node: <b className="text-eaiq-cyan">{f.node}</b> · 3 AI-routine · 1 expert</p>
            </>
          )}

          {step === 3 && (
            <>
              <p className="cx-label mb-3">Verification</p>
              <div className="space-y-1.5">
                {CHECKS.map((c) => {
                  const ok = c.ok || fixed;
                  return (
                    <p key={c.c} className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-[11.5px] ${ok ? "bg-emerald-500/10 text-emerald-100" : "bg-red-500/10 text-red-100"}`}>
                      {ok ? <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" /> : <X className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />}{c.c}
                    </p>
                  );
                })}
              </div>
              <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                <p className="flex items-center gap-1.5 text-sm font-bold"><Replace className="h-4 w-4 text-eaiq-cyan" /> Old vs new replay</p>
                {replayed ? (
                  <p className="mt-1.5 text-[11.5px] text-slate-200">
                    <b className="text-emerald-300">{fixed ? "100%" : "99.4%"}</b> of 10,000 invoices match{fixed ? "" : " · 60 credit notes differ"}
                  </p>
                ) : (
                  <button type="button" onClick={() => setReplayed(true)} className="mt-2 rounded-md bg-eaiq-bright px-3 py-1.5 text-[11px] font-bold">Replay 10,000 invoices</button>
                )}
              </div>
              {!fixed && <button type="button" onClick={onFix} className="mt-3 w-full rounded-md bg-white/10 px-3 py-2 text-[11px] font-bold hover:bg-white/20">Fix: route credit_note_job via the Invoice API</button>}
              {fixed && <p className="mt-3 text-[11.5px] text-emerald-300">All gates pass · awaiting expert approval</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
