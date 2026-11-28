"use client";

import { useState } from "react";
import { AlertTriangle, Check, Clock, FileDown, KeyRound, Lock, UserMinus, UserPlus } from "lucide-react";

const USERS = [
  { name: "M. Rao", role: "Head of DC Operations", scope: "All sites" },
  { name: "A. Shah", role: "Site Manager", scope: "Mumbai-1" },
  { name: "P. Nair", role: "Account Manager", scope: "Tenant Alpha, Tenant Delta" },
  { name: "K. Das", role: "Site engineer", scope: "Pune-2", leaver: true },
  { name: "Vendor · ChillCo", role: "Contractor", scope: "Mumbai-1 Hall 3 · CH-2 only", temp: "Expires 18:00 today" },
];

const AI_LOG = [
  { agent: "D1 Correlation", trigger: "312 alarms in 5 min", data: "BMS, EPMS, graph v148", model: "Gemini 2.5 Flash · rules v12", approver: "A. Shah" },
  { agent: "Copilot", trigger: "Question from P. Nair", data: "Contract C-114 §7.2", model: "Gemini 2.5 Pro", approver: "— read-only" },
  { agent: "D4 Switchover", trigger: "Change request CHG-7731", data: "Twin snapshot 09:30", model: "Rules v12", approver: "R. Iyer" },
];

const REVIEW = ["M. Rao · all sites", "A. Shah · Mumbai-1", "P. Nair · 2 tenants", "S. Kulkarni · Chennai-1 (no login 94 days)"];

export function TrustConsole() {
  const [tab, setTab] = useState<"access" | "audit" | "alerts" | "review">("access");
  const [removed, setRemoved] = useState(false);
  const [glass, setGlass] = useState(false);
  const [extract, setExtract] = useState(false);
  const [breach, setBreach] = useState(false);
  const [notices, setNotices] = useState<Record<string, boolean>>({});
  const [decisions, setDecisions] = useState<Record<string, "keep" | "remove">>({});

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Platform, Access and Audit</p>
        <span className="flex items-center gap-1 text-xs text-slate-400"><Lock className="h-3 w-3" /> Identity Platform · client-held KMS keys · VPC Service Controls</span>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-white/10 px-5 py-3">
        {([["access", "Access"], ["audit", "Audit and AI action log"], ["alerts", "Alerts and breach clocks"], ["review", "Quarterly access review"]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full border px-3 py-1 text-xs font-bold ${tab === k ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300"}`}>{l}</button>
        ))}
      </div>

      <div className="p-5">
        {tab === "access" && (
          <div className="space-y-2">
            {USERS.filter((u) => !(u.leaver && removed)).map((u) => (
              <div key={u.name} className="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm">
                <b className="w-36">{u.name}</b>
                <span className="w-44 text-slate-300">{u.role}</span>
                <span className="flex-1 text-slate-400">{u.scope}</span>
                {u.temp && <span className="flex items-center gap-1 text-xs text-amber-300"><Clock className="h-3 w-3" /> {u.temp}</span>}
                {u.leaver && <button type="button" onClick={() => setRemoved(true)} className="flex items-center gap-1 rounded bg-red-500 px-2 py-0.5 text-xs font-bold"><UserMinus className="h-3 w-3" /> Left today — remove</button>}
              </div>
            ))}
            {removed && <p className="text-xs text-emerald-300">K. Das removed the moment the identity provider reported the exit · logged.</p>}
            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={() => setGlass(true)} className="flex items-center gap-1.5 rounded bg-orange-400 px-3 py-1.5 text-xs font-bold text-eaiq-navy"><KeyRound className="h-3.5 w-3.5" /> Break-glass access for incident 2214</button>
              <span className="flex items-center gap-1 text-xs text-slate-400"><UserPlus className="h-3 w-3" /> Customer portal: read-only, own racks only</span>
            </div>
            {glass && <p className="text-xs text-amber-200">Granted to A. Shah for 2 hours · every action recorded · reviewed after the incident.</p>}
          </div>
        )}

        {tab === "audit" && (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-slate-400"><tr><th className="py-2">Agent</th><th>Trigger</th><th>Data used</th><th>Model / rule version</th><th>Approver</th></tr></thead>
                <tbody className="divide-y divide-white/5">
                  {AI_LOG.map((r) => <tr key={r.agent + r.trigger}><td className="py-2 font-bold">{r.agent}</td><td>{r.trigger}</td><td className="text-slate-300">{r.data}</td><td className="text-slate-300">{r.model}</td><td>{r.approver}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-400">Records cannot be edited afterwards. Each holds the decision, the rule applied and the evidence — not just the activity.</p>
            <button type="button" onClick={() => setExtract(true)} className="mt-4 flex items-center gap-1.5 rounded bg-eaiq-bright px-3 py-1.5 text-xs font-bold"><FileDown className="h-3.5 w-3.5" /> Auditor: who saw Tenant Alpha&apos;s risk data last quarter?</button>
            {extract && (
              <div className="mt-3 rounded-lg bg-white/5 p-3 text-xs text-slate-200">
                <p>3 users · 41 views · 6 copilot questions. Built in 2 minutes.</p>
                <p className="mt-1 text-slate-400">P. Nair · 14 Oct 10:12 · “Is Alpha at risk this week?” · data: SLA engine F-2811 · answer: “Yes, UPS-2 battery string B…”</p>
              </div>
            )}
          </div>
        )}

        {tab === "alerts" && (
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-300" />
              <div className="flex-1">
                <p className="font-bold">Unusual access · bulk export at 03:07</p>
                <p className="text-xs text-slate-300">Service account svc-report exported 12,400 rows of tenant data — 40× its normal volume.</p>
              </div>
              {!breach && <button type="button" onClick={() => setBreach(true)} className="rounded bg-red-500 px-2.5 py-1 text-xs font-bold">Confirm suspected breach</button>}
            </div>
            {breach && (
              <div className="grid gap-3 md:grid-cols-3">
                {[["CERT-In report", "5h 58m left"], ["DPDP Board notice", "Due now"], ["DPDP full report", "71h 58m left"]].map(([n, t]) => (
                  <div key={n} className="rounded-lg border border-white/10 bg-white/5 p-3 text-xs">
                    <p className="text-slate-400">{n}</p>
                    <p className="text-lg font-black text-red-300">{t}</p>
                    {notices[n] ? <p className="text-emerald-300">Draft approved and filed</p> : <button type="button" onClick={() => setNotices((s) => ({ ...s, [n]: true }))} className="mt-1 rounded bg-orange-400 px-2 py-0.5 font-bold text-eaiq-navy">Approve draft</button>}
                  </div>
                ))}
                <p className="text-xs text-slate-400 md:col-span-3">Notices to affected people drafted for approval. Logs kept in India · clocks NTP-synced · named point of contact on file.</p>
              </div>
            )}
          </div>
        )}

        {tab === "review" && (
          <div className="space-y-2">
            {REVIEW.map((r) => (
              <div key={r} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm">
                <span className="flex-1">{r}</span>
                {decisions[r] ? (
                  <span className={`flex items-center gap-1 text-xs font-bold ${decisions[r] === "keep" ? "text-emerald-300" : "text-red-300"}`}><Check className="h-3 w-3" /> {decisions[r] === "keep" ? "Kept" : "Removed"}</span>
                ) : (
                  <>
                    <button type="button" onClick={() => setDecisions((d) => ({ ...d, [r]: "keep" }))} className="rounded bg-white/10 px-2 py-0.5 text-xs font-bold">Keep</button>
                    <button type="button" onClick={() => setDecisions((d) => ({ ...d, [r]: "remove" }))} className="rounded bg-red-500/80 px-2 py-0.5 text-xs font-bold">Remove</button>
                  </>
                )}
              </div>
            ))}
            <p className="text-xs text-slate-400">{Object.keys(decisions).length} of {REVIEW.length} reviewed · Q4 2026</p>
          </div>
        )}
      </div>
    </div>
  );
}
