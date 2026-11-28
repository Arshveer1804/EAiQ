"use client";

import { useState } from "react";
import { Check, Eye, PenTool, ShieldCheck, Wrench, X } from "lucide-react";

const STEPS = [
  { k: "see", label: "See", icon: Eye },
  { k: "design", label: "Design", icon: PenTool },
  { k: "change", label: "Change", icon: Wrench },
  { k: "verify", label: "Verify", icon: ShieldCheck },
] as const;

const IMPACT = [
  { node: "TaxRuleService.calculate()", kind: "Method", why: "Owns the rule" },
  { node: "InvoiceBuilder.addLine()", kind: "Caller", why: "Calls calculate() per line" },
  { node: "credit_note_job", kind: "Batch job", why: "Recomputes tax on returns" },
  { node: "invoice_lines", kind: "Table", why: "Stores line tax" },
  { node: "GST e-invoice adapter", kind: "Downstream app", why: "Reads invoice_lines.tax" },
];

const CHECKS = [
  { c: "Every caller of calculate() updated", ok: true },
  { c: "Unit and regression tests (412)", ok: true },
  { c: "Architecture rule: no service reads another's tables", ok: false, fix: "credit_note_job read invoice_lines directly — moved to the Invoice API" },
  { c: "Open-source CVEs before → after", ok: true, note: "7 → 2" },
];

export function ReforgeConsole() {
  const [step, setStep] = useState(0);
  const [fixed, setFixed] = useState(false);
  const [approved, setApproved] = useState(false);
  const cur = STEPS[step].k;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Code Intelligence</p>
        <span className="text-xs text-slate-400">Change request: “Change the invoice tax rule to round per invoice”</span>
      </div>
      <div className="flex border-b border-white/10">
        {STEPS.map((s, i) => (
          <button key={s.k} type="button" onClick={() => setStep(i)} className={`flex flex-1 items-center justify-center gap-1.5 py-3 text-xs font-bold ${i === step ? "bg-eaiq-cyan/15 text-white" : i < step ? "text-emerald-300" : "text-slate-400"}`}>
            <s.icon className="h-3.5 w-3.5" /> {i + 1}. {s.label}
          </button>
        ))}
      </div>
      <div className="p-5 text-sm">
        {cur === "see" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-bold">Billing app, explained from the graph</p>
              <p className="mt-2 text-xs text-slate-300">A Java service that builds invoices from orders, calculates GST per line in TaxRuleService and sends e-invoices to the GST portal through an adapter. 214 classes · 38 tables · 6 downstream apps.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-bold">Impact map · 5 nodes</p>
              <ul className="mt-2 space-y-1 text-xs">{IMPACT.map((n) => <li key={n.node}><b>{n.node}</b> <span className="text-slate-400">· {n.kind} · {n.why}</span></li>)}</ul>
            </div>
          </div>
        )}
        {cur === "design" && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            <p className="text-sm font-bold text-white">What-if: move rounding from addLine() to InvoiceBuilder.finalise()</p>
            <p className="mt-2">Moves: 1 method · Breaks: credit_note_job (recomputes per line) · Effort: 3 days routine + 1 day expert review.</p>
            <p className="mt-2">Routine (AI): callers, tests, adapter mapping. Expert: credit-note logic — rounding rules for returns differ.</p>
          </div>
        )}
        {cur === "change" && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="font-bold">Change set · linked to graph nodes</p>
            <ul className="mt-2 space-y-1 font-mono text-xs text-slate-300">
              <li>M TaxRuleService.java · calculate() → 18 lines</li>
              <li>M InvoiceBuilder.java · finalise() → 24 lines</li>
              <li>M CreditNoteJob.java · uses Invoice API → 31 lines (expert)</li>
              <li>A TaxRoundingTest.java · 26 new tests</li>
            </ul>
          </div>
        )}
        {cur === "verify" && (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            {CHECKS.map((c) => {
              const ok = c.ok || fixed;
              return (
                <div key={c.c} className="border-t border-white/5 py-2 text-xs first:border-0">
                  <p className="flex items-center gap-2">{ok ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-red-400" />}{c.c}{c.note ? ` · ${c.note}` : ""}</p>
                  {!ok && <p className="pl-6 text-amber-200">{c.fix} <button type="button" onClick={() => setFixed(true)} className="ml-2 rounded bg-white/10 px-2 py-0.5 font-bold">Apply</button></p>}
                </div>
              );
            })}
            {fixed && (approved ? <p className="mt-3 text-xs text-emerald-300">Expert approved · change set accepted · 7R score for Billing updated (Retain → Refactor done).</p> : <button type="button" onClick={() => setApproved(true)} className="mt-3 rounded bg-orange-400 px-2.5 py-1 text-xs font-bold text-eaiq-navy">Expert approves the change</button>)}
          </div>
        )}
        <div className="mt-4 flex justify-between">
          <button type="button" disabled={step === 0} onClick={() => setStep((s) => s - 1)} className="rounded bg-white/10 px-3 py-1 text-xs font-bold disabled:opacity-40">Back</button>
          <button type="button" disabled={step === STEPS.length - 1} onClick={() => setStep((s) => s + 1)} className="rounded bg-eaiq-bright px-3 py-1 text-xs font-bold disabled:opacity-40">Next: {STEPS[Math.min(step + 1, 3)].label}</button>
        </div>
      </div>
    </div>
  );
}
