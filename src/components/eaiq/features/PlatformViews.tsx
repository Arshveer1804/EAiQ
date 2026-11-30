"use client";

import { useState } from "react";
import { ArrowRight, Ban, Check, CircleCheck, CircleX, Download, Lock, ShieldCheck } from "lucide-react";
import { ApprovalGate, AuditLog, Btn, Panel, Pill, useAudit } from "../demos/kit";

/* ───────── Guarded answers ───────── */

const FACTS = [
  { id: "F-1021", text: "Tenant Alpha SLA exposure", value: "₹ 1.6 Cr" },
  { id: "F-1022", text: "UPS-2 runtime at current load", value: "7.5 min" },
  { id: "F-1023", text: "Generator start window", value: "10 min" },
];

export function GuardedAnswersView() {
  const [gemini, setGemini] = useState(true);
  const [stray, setStray] = useState(false);
  const rejected = gemini && stray;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Engine facts">
        <ul className="space-y-2 text-sm">
          {FACTS.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
              <span><span className="font-mono text-xs text-slate-400">{f.id}</span> · {f.text}</span>
              <b className="text-eaiq-deep">{f.value}</b>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={gemini} onChange={(e) => setGemini(e.target.checked)} className="accent-[#1e49e2]" /> Gemini writing</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={stray} disabled={!gemini} onChange={(e) => setStray(e.target.checked)} className="accent-[#1e49e2]" /> Draft contains a number not in the facts</label>
        </div>
      </Panel>
      <Panel title="Answer delivered">
        {rejected ? (
          <p className="mb-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
            <Ban className="h-4 w-4" /> Draft rejected: “₹ 2.1 Cr” matches no engine fact. Template answer used.
          </p>
        ) : (
          <p className="mb-3"><Pill tone={gemini ? "blue" : "slate"}>{gemini ? "Gemini answer · facts verified" : "Template answer"}</Pill></p>
        )}
        <p className="text-sm leading-relaxed text-slate-700">
          {gemini && !rejected
            ? "If UPS-1 trips, UPS-2 holds the load for about 7.5 minutes — short of the 10-minute generator start window — so Tenant Alpha's ₹ 1.6 Cr SLA exposure is real. Replace battery string B first."
            : "UPS-2 runtime: 7.5 min [F-1022]. Generator start window: 10 min [F-1023]. Tenant Alpha SLA exposure: ₹ 1.6 Cr [F-1021]."}
        </p>
        <p className="mt-3 text-xs text-slate-500">Cites F-1021 · F-1022 · F-1023</p>
      </Panel>
    </div>
  );
}

/* ───────── One front door ───────── */

const ROUTES = [
  { q: "Can we take 2 MW at 60 kW per rack?", path: ["Orchestrator", "D2 Capacity", "D3 Risk"], depth: 2 },
  { q: "Which change caused this incident?", path: ["Orchestrator", "E3 Pipeline", "E2 graph (read)"], depth: 2 },
  { q: "Switch Feed A to Feed B on Thursday", path: ["Orchestrator", "D4 Change", "S1 Knowledge"], depth: 2 },
];

export function FrontDoorView() {
  const [i, setI] = useState(0);
  const r = ROUTES[i];
  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
      <Panel title="Request">
        <div className="space-y-2">
          {ROUTES.map((x, k) => (
            <button key={x.q} type="button" onClick={() => setI(k)} className={`block w-full rounded-lg border px-3 py-2 text-left text-sm font-semibold ${k === i ? "border-eaiq-bright bg-eaiq-ice text-eaiq-deep" : "border-slate-200 hover:bg-slate-50"}`}>
              {x.q}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Route taken">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold">Person</span>
          {r.path.map((p, k) => (
            <span key={p} className="flex items-center gap-2">
              <ArrowRight className="h-4 w-4 text-eaiq-bright" />
              <span className={`rounded-lg px-3 py-2 text-sm font-bold ${k === 0 ? "bg-eaiq-deep text-white" : "bg-eaiq-ice text-eaiq-deep"}`}>{p}</span>
            </span>
          ))}
        </div>
        <ul className="mt-5 space-y-2 text-sm text-slate-700">
          <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 text-emerald-600" /> Entered through the orchestrator only</li>
          <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 text-emerald-600" /> {r.depth} agents deep — the limit is two</li>
          <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 text-emerald-600" /> No specialist called the orchestrator back</li>
          <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 text-emerald-600" /> The orchestrator wrote the final answer</li>
        </ul>
      </Panel>
    </div>
  );
}

/* ───────── Approval before action ───────── */

export function ApprovalView() {
  const { log, add } = useAudit();
  const [k, setK] = useState(0);
  const items = [
    { title: "ITSM change · CHG-7731", body: "Switch Feed A to Feed B, Thursday 02:00–04:00. Verdict GO WITH CONDITIONS from the switchover engine.", role: "Change approver", done: "Change raised in ITSM and recorded." },
    { title: "Pull request · orders-service#482", body: "Fix the timeout on the payment call, the release gate passed all checks.", role: "Service owner", done: "Pull request opened for review and recorded." },
    { title: "Rollback · release 2026.11.6", body: "Roll back Orders after the latency alert, blast radius is three services.", role: "On-call engineer", done: "Rollback started and recorded." },
  ];
  const it = items[k];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {items.map((x, n) => (
            <Btn key={x.title} variant={n === k ? "solid" : "ghost"} onClick={() => setK(n)}>{x.title.split(" · ")[0]}</Btn>
          ))}
        </div>
        <ApprovalGate
          key={it.title}
          title={it.title}
          body={it.body}
          approveLabel="Approve"
          doneText={it.done}
          role={it.role}
          onApprove={() => add(it.role, `approved ${it.title}`)}
          onReject={() => add(it.role, `rejected ${it.title}`)}
        />
      </div>
      <AuditLog log={log} />
    </div>
  );
}

/* ───────── Decision log and audit ───────── */

const DECISIONS = [
  { id: "DEC-3108", what: "Feed A → Feed B switchover", verdict: "GO WITH CONDITIONS", facts: "F-2201, F-2204", by: "R. Iyer · Change approver", at: "27 Nov 2026 16:12" },
  { id: "DEC-3107", what: "Place 10 racks at 40 kW, Pune-2 Hall 2", verdict: "Approved", facts: "F-1988, F-1990", by: "A. Shah · Site engineer", at: "27 Nov 2026 11:40" },
  { id: "DEC-3106", what: "Replace UPS-2 battery string B", verdict: "Approved", facts: "F-1022, F-1931", by: "M. Rao · Head of DC Ops", at: "26 Nov 2026 09:05" },
  { id: "DEC-3105", what: "Retire legacy reporting app", verdict: "Approved", facts: "F-0877", by: "S. Menon · Architect", at: "25 Nov 2026 15:30" },
];

export function DecisionLogView() {
  const [done, setDone] = useState(false);
  const exportCsv = () => {
    const rows = [["id", "decision", "verdict", "fact_ids", "approver", "time"], ...DECISIONS.map((d) => [d.id, d.what, d.verdict, d.facts, d.by, d.at])];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "eaiq-decision-log.csv";
    a.click();
    URL.revokeObjectURL(url);
    setDone(true);
  };
  return (
    <Panel title="Decision log">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="py-2">ID</th><th>Decision</th><th>Verdict</th><th>Fact IDs</th><th>Approver</th><th>Time</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {DECISIONS.map((d) => (
              <tr key={d.id}>
                <td className="py-2 font-mono text-xs">{d.id}</td>
                <td className="font-semibold text-eaiq-deep">{d.what}</td>
                <td><Pill tone={d.verdict === "Approved" ? "green" : "amber"}>{d.verdict}</Pill></td>
                <td className="font-mono text-xs text-slate-500">{d.facts}</td>
                <td className="text-slate-600">{d.by}</td>
                <td className="text-slate-500">{d.at}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Btn onClick={exportCsv}><span className="flex items-center gap-1.5"><Download className="h-4 w-4" /> Export audit record (CSV)</span></Btn>
        {done && <span className="text-sm font-semibold text-emerald-700">Exported · the export itself is logged</span>}
      </div>
    </Panel>
  );
}

/* ───────── Role-based access ───────── */

const ACCESS: Record<string, { scope: string; can: string[]; cannot: string[] }> = {
  "Head of DC Operations": { scope: "All sites · all halls", can: ["See every site's incidents and risk", "Approve maintenance and switchovers", "Export the audit record"], cannot: ["See enterprise application code"] },
  "Site Manager · Mumbai-1": { scope: "Mumbai-1 only", can: ["See Mumbai-1 alarms, racks and tenants", "Approve placements in Mumbai-1"], cannot: ["See Pune-2 or Chennai-1", "Approve cross-site changes"] },
  "Account Manager": { scope: "Own tenants only", can: ["See own tenants' usage, SLA and growth", "View sellable capacity"], cannot: ["See other tenants' data", "Approve any facility change"] },
  "Architect": { scope: "Assigned applications", can: ["Approve 7R paths and TOGAF exceptions", "Confirm dependency links"], cannot: ["See facility tenants or contracts"] },
};

export function AccessView() {
  const roles = Object.keys(ACCESS);
  const [r, setR] = useState(roles[0]);
  const a = ACCESS[r];
  return (
    <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
      <Panel title="Signed in as">
        <div className="space-y-2">
          {roles.map((x) => (
            <button key={x} type="button" onClick={() => setR(x)} className={`block w-full rounded-lg border px-3 py-2 text-left text-sm font-semibold ${x === r ? "border-eaiq-bright bg-eaiq-ice text-eaiq-deep" : "border-slate-200 hover:bg-slate-50"}`}>
              {x}
            </button>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" /> Email or Microsoft sign-in · enforced on every server route</p>
      </Panel>
      <Panel title={`Scope · ${a.scope}`}>
        <ul className="space-y-2 text-sm">
          {a.can.map((c) => <li key={c} className="flex gap-2"><CircleCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />{c}</li>)}
          {a.cannot.map((c) => <li key={c} className="flex gap-2 text-slate-500"><CircleX className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />{c}</li>)}
        </ul>
        <p className="mt-5 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-eaiq-bright" /> Each agent also runs under its own identity with approved tools only.
        </p>
      </Panel>
    </div>
  );
}

/* ───────── Quality gate ───────── */

const SUITES = [
  { name: "Correlation · alert storms", cases: 40, pass: 40 },
  { name: "Capacity · fit checks", cases: 36, pass: 36 },
  { name: "Switchover · verdicts", cases: 28, pass: 28 },
  { name: "Guarded answers · stray numbers", cases: 50, pass: 50 },
  { name: "Retrieval · runbooks", cases: 32, pass: 31 },
];

export function QualityGateView() {
  const [fixed, setFixed] = useState(false);
  const suites = SUITES.map((s) => (fixed && s.pass < s.cases ? { ...s, pass: s.cases } : s));
  const ok = suites.every((s) => s.pass === s.cases);
  return (
    <Panel title="Release 2026.12.0 · golden test sets">
      <div className="space-y-2">
        {suites.map((s) => (
          <div key={s.name} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
            <span className="font-semibold text-eaiq-deep">{s.name}</span>
            <span className="flex items-center gap-2">
              <span className="text-slate-500">{s.pass}/{s.cases}</span>
              <Pill tone={s.pass === s.cases ? "green" : "red"}>{s.pass === s.cases ? "Pass" : "Fail"}</Pill>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Pill tone={ok ? "green" : "red"}>{ok ? "Release allowed" : "Release blocked"}</Pill>
        {!ok && <Btn onClick={() => setFixed(true)}>Fix the failing case and re-run</Btn>}
        {ok && fixed && <span className="text-sm text-slate-600">Re-run passed. Traces show no anomalies.</span>}
      </div>
    </Panel>
  );
}
