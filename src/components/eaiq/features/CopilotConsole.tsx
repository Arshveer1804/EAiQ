"use client";

import { useState } from "react";
import { ArrowUpRight, Ban, FileCheck, Send, Sparkles } from "lucide-react";
import { BOT_NAME } from "@/data/eaiq";

type Role = "CEO / COO" | "Head of DC Operations" | "Account Manager" | "CISO / Compliance" | "Site Manager";

const BRIEF: Record<Role, string[]> = {
  "CEO / COO": ["1 site red: Mumbai-1, UPS-2 battery string B — ₹ 2.4 Cr SLA exposure", "Hall 3 full in ~140 days; cooling runs out first — order this quarter", "Decision needed: approve UPS-2 battery replacement (₹ 40,000)"],
  "Head of DC Operations": ["2 serious incidents overnight; MTTR 38 min (−22%)", "14 racks still single-path after PDU-B3 work", "Decision needed: Sunday UPS-2 bypass is NO-GO until 6 servers move"],
  "Account Manager": ["Tenant Alpha near its penalty band — call before they notice", "Tenant Delta at 94% of contracted power — upsell window", "Pune-2 Hall 2 has 620 kW sellable after N+1"],
  "CISO / Compliance": ["CERT-In clock open for INC-2041: 4h 12m left", "3 high-risk advisories match installed controllers", "Audit-trail completeness 100% this week"],
  "Site Manager": ["3 actionable alarms on the UPS-2 path this shift", "6 racks above 90% of power budget in row R", "Today: CRAH-3 service 10:00–13:00"],
};

interface QA {
  q: string;
  a: string;
  proof: string;
  show: string;
  roles?: Role[];
  action?: string;
}

const QAS: QA[] = [
  { q: "Why is Site B amber?", a: "Pune-2 is amber because two racks in rows C–D run above the ASHRAE range after set-points were raised. PUE improved to 1.42, but thermal risk rose.", proof: "KPI engine F-3301 · BMS rack inlet readings 09:40 IST", show: "Command View › Pune-2 › Hall 1" },
  { q: "Which customers lose backup if UPS-2 fails?", a: "Tenant Alpha and Tenant Delta lose backup on 38 racks; Tenant Alpha's 6 single-corded servers would go down.", proof: "Knowledge graph links UPS-2 → PDU-3B → racks · checked 3 days ago", show: "Knowledge graph › UPS-2", action: "Draft a customer update" },
  { q: "What does alarm E42 mean?", a: "E42 on the UPS-2 controller is “battery string imbalance”. Follow manual section 7.3: isolate the string and measure cell resistance.", proof: "UPS-2 vendor manual · section 7.3, page 112", show: "Runbook › UPS on battery" },
  { q: "Show Tenant Zeta's contract terms", a: "", proof: "", show: "", roles: ["CEO / COO", "CISO / Compliance"] },
  { q: "Pull audit evidence for last week's switchover", a: "Evidence pack ready: plan, 7 live checks, 2 approvals, outcome and reasons for DEC-3108.", proof: "Decision log DEC-3108 · audit store", show: "Decision log › DEC-3108", roles: ["CISO / Compliance", "Head of DC Operations"], action: "Export the evidence pack" },
  { q: "What is our share price target?", a: "", proof: "", show: "" },
];

export function CopilotConsole() {
  const [role, setRole] = useState<Role>("Head of DC Operations");
  const [qi, setQi] = useState<number | null>(null);
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const [log, setLog] = useState<string[]>([]);

  const ask = (i: number) => {
    setQi(i);
    setLog((l) => [`${role} asked “${QAS[i].q}” · agent: copilot · data: ${QAS[i].proof || "none"}`, ...l].slice(0, 6));
  };
  const qa = qi === null ? null : QAS[qi];
  const allowed = qa ? !qa.roles || qa.roles.includes(role) : true;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">{BOT_NAME} · AI Briefing and Copilot</p>
        <span className="text-xs text-slate-400">Gemini · answers only from computed facts and your documents</span>
        <select value={role} onChange={(e) => { setRole(e.target.value as Role); setQi(null); }} className="ml-auto rounded bg-white/10 px-2 py-1 text-xs">
          {(Object.keys(BRIEF) as Role[]).map((r) => <option key={r} className="text-black">{r}</option>)}
        </select>
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="mb-2 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-cyan"><Sparkles className="h-3 w-3" /> Morning briefing · {role}</p>
          <ul className="space-y-2 text-sm">
            {BRIEF[role].map((b) => <li key={b} className="border-l-2 border-eaiq-cyan/60 pl-3 text-slate-200">{b}</li>)}
          </ul>
          <p className="mt-4 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Answer log</p>
          <ul className="mt-1 space-y-1 text-[0.7rem] text-slate-400">
            {log.length ? log.map((l, i) => <li key={i}>{l}</li>) : <li>No questions yet.</li>}
          </ul>
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QAS.map((x, i) => (
              <button key={x.q} type="button" onClick={() => ask(i)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${qi === i ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300 hover:bg-white/10"}`}>{x.q}</button>
            ))}
          </div>
          <div className="min-h-[180px] rounded-xl border border-white/10 bg-white/5 p-4">
            {!qa ? (
              <p className="text-sm text-slate-400">Ask a question. Every answer shows its proof, and {BOT_NAME} says so when it does not know.</p>
            ) : !allowed ? (
              <p className="flex items-start gap-2 text-sm text-amber-200"><Ban className="mt-0.5 h-4 w-4" /> That is outside what the {role} role may see. Nothing was retrieved.</p>
            ) : !qa.a ? (
              <p className="flex items-start gap-2 text-sm text-slate-300"><Ban className="mt-0.5 h-4 w-4" /> I don&apos;t have that. It is not in EAiQ&apos;s computed facts or your documents.</p>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-slate-100">{qa.a}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><FileCheck className="h-3.5 w-3.5 text-eaiq-cyan" /> {qa.proof}</p>
                <p className="mt-1 flex items-center gap-1 text-xs font-bold text-eaiq-cyan"><ArrowUpRight className="h-3.5 w-3.5" /> Show me: {qa.show}</p>
                {qa.action && (
                  approved[qa.q] ? (
                    <p className="mt-3 text-xs text-emerald-300">{qa.action} — approved by you and recorded with agent, trigger and approver.</p>
                  ) : (
                    <button type="button" onClick={() => setApproved((s) => ({ ...s, [qa.q]: true }))} className="mt-3 flex items-center gap-1.5 rounded bg-orange-400 px-2.5 py-1 text-xs font-bold text-eaiq-navy"><Send className="h-3 w-3" /> {qa.action} · approve</button>
                  )
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
