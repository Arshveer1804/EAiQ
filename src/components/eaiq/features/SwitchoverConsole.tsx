"use client";

import { useState } from "react";
import { Check, CircleAlert, Pause, Play, RotateCcw, UserCheck } from "lucide-react";
import type { SwProps } from "./sw/state";
import { VariantOneLine } from "./sw/VariantOneLine";

interface Step {
  text: string;
  check: string;
  after: string;
}

interface Plan {
  id: string;
  title: string;
  when: string;
  steps: Step[];
  blockers: { id: string; text: string; fix: string }[];
  rupees: string;
}

const PLANS: Plan[] = [
  {
    id: "ups2", title: "UPS-2 to bypass for maintenance", when: "Sun 02:00–04:00", rupees: "₹ 38 lakh / day exposed if a step fails",
    steps: [
      { text: "Confirm UPS-1 healthy and not in maintenance", check: "UPS-1 load 62% · batteries 98%", after: "No change" },
      { text: "Transfer Hall 2 critical load to UPS-1", check: "UPS-1 will run at 91% — inside limit", after: "38 racks lose backup" },
      { text: "Place UPS-2 on maintenance bypass", check: "Bypass breaker interlock closed", after: "38 racks single-path · 2 customers exposed" },
      { text: "Isolate UPS-2 output breaker", check: "PDU-3B on bypass feed confirmed", after: "UPS-2 safe to work on" },
    ],
    blockers: [
      { id: "psu", text: "6 single-power-supply servers on PDU-3B would go down", fix: "Mark servers moved to dual feed" },
      { id: "freeze", text: "Tenant Kappa has a quarter-end freeze this Sunday", fix: "Move to next Sunday" },
    ],
  },
  {
    id: "feed", title: "Feed A to Feed B", when: "Thu 02:00–04:00", rupees: "₹ 0 exposed · every rack stays on N+1",
    steps: [
      { text: "Confirm Feed B transformer healthy", check: "TX-2 load 48%", after: "No change" },
      { text: "Close tie breaker", check: "Synchronisation within limits", after: "Both feeds paralleled" },
      { text: "Open Feed A incomer", check: "Feed B carries 100% at 81%", after: "Single feed for 2 hours" },
    ],
    blockers: [],
  },
];

const VERDICT_CLS = { GO: "bg-emerald-500 text-white", "NO-GO": "bg-red-500 text-white", "GO WITH CONDITIONS": "bg-amber-400 text-eaiq-navy" };

export function SwitchoverConsole() {
  const [pid, setPid] = useState("ups2");
  const [fixed, setFixed] = useState<Record<string, boolean>>({});
  const [approved, setApproved] = useState(false);
  const [run, setRun] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [rolledBack, setRolledBack] = useState(false);
  const p = PLANS.find((x) => x.id === pid)!;
  const open = p.blockers.filter((b) => !fixed[b.id]);
  const verdict: keyof typeof VERDICT_CLS = open.length ? "NO-GO" : p.blockers.length ? "GO WITH CONDITIONS" : "GO";
  const [preview, setPreview] = useState(0);
  const reset = (id: string) => { setPid(id); setFixed({}); setApproved(false); setRun(0); setBlocked(false); setRolledBack(false); setPreview(0); };
  const sw: SwProps = {
    pid,
    steps: p.steps.map((s) => s.text),
    pos: rolledBack ? 0 : approved ? run : preview,
    setPos: setPreview,
    live: approved && !rolledBack,
    fixed,
    setFixed,
    psuOpen: !fixed.psu,
  };

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Switchover Planner</p>
        <span className="text-xs text-slate-400">Mumbai-1 · plan built from site MOPs</span>
        <div className="ml-auto flex gap-2">
          {PLANS.map((x) => (
            <button key={x.id} type="button" onClick={() => reset(x.id)} className={`rounded-full border px-3 py-1 text-xs font-bold ${x.id === pid ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300"}`}>{x.title}</button>
          ))}
        </div>
      </div>

      <div className="border-b border-white/[0.06]">
        <VariantOneLine {...sw} />
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-2">
          {p.steps.map((s, i) => {
            const state = rolledBack ? "rolled" : i < run ? "done" : i === run && approved ? (blocked ? "blocked" : "next") : "todo";
            return (
              <div key={s.text} className={`rounded-lg border p-3 ${state === "blocked" ? "border-red-400/60 bg-red-500/10" : state === "done" ? "border-emerald-400/40 bg-emerald-500/10" : state === "next" ? "border-eaiq-cyan bg-eaiq-cyan/10" : "border-white/[0.07] bg-white/[0.035]"}`}>
                <p className="flex items-center gap-2 text-sm font-bold">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[0.65rem]">{state === "done" ? <Check className="h-3 w-3" /> : i + 1}</span>
                  {s.text}
                </p>
                <p className="mt-1 pl-7 text-xs text-slate-300">Live check: {state === "blocked" ? "UPS-1 load now 97% — above the 92% limit. Step paused." : s.check}</p>
                <p className="pl-7 text-xs text-slate-400">After this step: {s.after}</p>
              </div>
            );
          })}
          {approved && !rolledBack && (
            <div className="flex flex-wrap gap-2 pt-1">
              {run < p.steps.length && !blocked && (
                <button type="button" onClick={() => setRun((r) => r + 1)} className="flex items-center gap-1.5 rounded bg-eaiq-bright px-3 py-1.5 text-xs font-bold"><Play className="h-3.5 w-3.5" /> Re-check and mark step {run + 1} done</button>
              )}
              {run < p.steps.length && !blocked && run > 0 && (
                <button type="button" onClick={() => setBlocked(true)} className="flex items-center gap-1.5 rounded bg-white/10 px-3 py-1.5 text-xs font-bold"><Pause className="h-3.5 w-3.5" /> Live load rises mid-work</button>
              )}
              {blocked && (
                <button type="button" onClick={() => setRolledBack(true)} className="flex items-center gap-1.5 rounded bg-red-500 px-3 py-1.5 text-xs font-bold"><RotateCcw className="h-3.5 w-3.5" /> Run fallback steps</button>
              )}
              {run === p.steps.length && <p className="text-xs text-emerald-300">All steps done · outcome recorded against the plan.</p>}
            </div>
          )}
          {rolledBack && <p className="text-sm text-amber-200">Fallback complete: load returned to the starting state. Plan, checks, approvals and the reason for stopping are recorded.</p>}
        </div>

        <div className="space-y-4">
          <div className="cx-panel">
            <span className={`inline-block rounded-md px-3 py-1 text-sm font-black ${VERDICT_CLS[verdict]}`}>{verdict}</span>
            <p className="mt-2 text-xs text-slate-300">{p.when} · {p.rupees}</p>
            <p className="mt-1 text-xs text-slate-400">Decided by rules on the Digital Twin — never by the AI alone.</p>
          </div>
          {p.blockers.length > 0 && (
            <div className="cx-panel">
              <p className="cx-label mb-3">Blockers</p>
              {p.blockers.map((b) => (
                <div key={b.id} className="border-t border-white/5 py-2 text-xs">
                  <p className="flex items-start gap-1.5">{fixed[b.id] ? <Check className="mt-0.5 h-3.5 w-3.5 text-emerald-400" /> : <CircleAlert className="mt-0.5 h-3.5 w-3.5 text-red-400" />}{b.text}</p>
                  {!fixed[b.id] && <button type="button" onClick={() => setFixed((f) => ({ ...f, [b.id]: true }))} className="mt-1.5 rounded bg-white/10 px-2 py-0.5 font-bold hover:bg-white/20">{b.fix}</button>}
                </div>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-orange-300/40 bg-orange-400/10 p-4 text-xs">
            {approved ? (
              <p className="flex items-center gap-1.5 text-emerald-300"><UserCheck className="h-4 w-4" /> Approved by the change approver · customers&apos; account managers notified</p>
            ) : (
              <>
                <p className="text-orange-100">EAiQ never switches anything itself. A person approves before work starts.</p>
                <button type="button" disabled={verdict === "NO-GO"} onClick={() => setApproved(true)} className="mt-2 rounded bg-orange-400 px-3 py-1.5 font-bold text-eaiq-navy disabled:opacity-40">Approve plan</button>
                {verdict === "NO-GO" && <p className="mt-1 text-red-300">Clear the blockers first.</p>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
