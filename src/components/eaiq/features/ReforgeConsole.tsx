"use client";

import { useState } from "react";
import { Check, Eye, PenTool, ShieldCheck, Wrench, X } from "lucide-react";
import { VariantUnified } from "./code/VariantUnified";

const STEPS = [
  { k: "see", label: "See", icon: Eye },
  { k: "design", label: "Design", icon: PenTool },
  { k: "change", label: "Change", icon: Wrench },
  { k: "verify", label: "Verify", icon: ShieldCheck },
] as const;



export function ReforgeConsole() {
  const [step, setStep] = useState(0);
  const [fixed, setFixed] = useState(false);
  const [approved, setApproved] = useState(false);
  const cur = STEPS[step].k;

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Code Intelligence</p>
        <span className="text-xs text-slate-400">Change request: “Change the invoice tax rule to round per invoice”</span>
      </div>
      <div className="flex border-b border-white/[0.07]">
        {STEPS.map((s, i) => (
          <button key={s.k} type="button" onClick={() => setStep(i)} className={`flex flex-1 items-center justify-center gap-1.5 py-3 text-xs font-bold ${i === step ? "bg-eaiq-cyan/15 text-white" : i < step ? "text-emerald-300" : "text-slate-400"}`}>
            <s.icon className="h-3.5 w-3.5" /> {i + 1}. {s.label}
          </button>
        ))}
      </div>
      <div className="border-b border-white/[0.06]">
        <VariantUnified step={step} fixed={fixed} onFix={() => setFixed(true)} />
      </div>
      <div className="px-6 pb-5 pt-4 text-sm">
        {cur === "verify" && fixed && (
          approved ? <p className="text-xs text-emerald-300">Expert approved · change set accepted · Billing&apos;s 7R score updated (Refactor done).</p> : <button type="button" onClick={() => setApproved(true)} className="rounded bg-orange-400 px-2.5 py-1 text-xs font-bold text-eaiq-navy">Expert approves the change</button>
        )}
        <div className="mt-4 flex justify-between">
          <button type="button" disabled={step === 0} onClick={() => setStep((s) => s - 1)} className="rounded bg-white/10 px-3 py-1 text-xs font-bold disabled:opacity-40">Back</button>
          <button type="button" disabled={step === STEPS.length - 1} onClick={() => setStep((s) => s + 1)} className="rounded bg-eaiq-bright px-3 py-1 text-xs font-bold disabled:opacity-40">Next: {STEPS[Math.min(step + 1, 3)].label}</button>
        </div>
      </div>
    </div>
  );
}
