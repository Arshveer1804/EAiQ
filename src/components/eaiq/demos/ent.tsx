"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { SampleRun } from "./SampleRun";
import { ReleaseIntel } from "./ReleaseIntel";
import { EstateIntel } from "./EstateIntel";
import { ApprovalGate, AuditLog, Bar, Btn, Panel, Pill, Slider, useAudit, useQueryParam } from "./kit";

/* ───────────────────────── E1 · Portfolio and architecture ───────────────────────── */

interface App {
  id: string;
  name: string;
  stack: string;
  hosting: string;
  value: number; // business value
  fit: number; // technical fit
  cost: number; // run cost pressure
  risk: number;
  debt: number;
  cloudReady: number;
  packageAlt: boolean;
  deps: string[];
  togaf: { domain: string; ok: boolean; why: string }[];
}

export const APPS: App[] = [
  { id: "crm", name: "Customer CRM", stack: "Java 8 · Struts · Oracle", hosting: "On-prem VM", value: 85, fit: 40, cost: 70, risk: 65, debt: 80, cloudReady: 35, packageAlt: false, deps: ["erp"], togaf: [
    { domain: "Business", ok: true, why: "Named business owner" }, { domain: "Data", ok: true, why: "Approved data store" },
    { domain: "Application", ok: false, why: "Struts 1 is out of support" }, { domain: "Technology", ok: false, why: "Hosting not on the approved list" }] },
  { id: "erp", name: "Finance ERP", stack: "COBOL core · API layer", hosting: "Mainframe", value: 95, fit: 55, cost: 60, risk: 50, debt: 55, cloudReady: 15, packageAlt: false, deps: [], togaf: [
    { domain: "Business", ok: true, why: "Named business owner" }, { domain: "Data", ok: true, why: "Approved data store" },
    { domain: "Application", ok: true, why: "Supported" }, { domain: "Technology", ok: false, why: "Mainframe not in target technology standard" }] },
  { id: "hr", name: "HR Portal", stack: ".NET 4.5 · SQL Server", hosting: "On-prem VM", value: 45, fit: 50, cost: 55, risk: 45, debt: 60, cloudReady: 70, packageAlt: true, deps: ["erp"], togaf: [
    { domain: "Business", ok: true, why: "Named business owner" }, { domain: "Data", ok: true, why: "Approved data store" },
    { domain: "Application", ok: false, why: ".NET 4.5 is out of support" }, { domain: "Technology", ok: true, why: "Approved hosting" }] },
  { id: "bi", name: "Reporting Warehouse", stack: "Python · Postgres", hosting: "Cloud VM", value: 70, fit: 80, cost: 35, risk: 25, debt: 30, cloudReady: 85, packageAlt: false, deps: ["erp", "crm"], togaf: [
    { domain: "Business", ok: true, why: "Named business owner" }, { domain: "Data", ok: true, why: "Approved data store" },
    { domain: "Application", ok: true, why: "Supported" }, { domain: "Technology", ok: true, why: "Approved hosting" }] },
  { id: "fax", name: "Legacy Fax Gateway", stack: "VB6 · Access", hosting: "Desktop server", value: 10, fit: 15, cost: 40, risk: 85, debt: 95, cloudReady: 5, packageAlt: false, deps: [], togaf: [
    { domain: "Business", ok: false, why: "No business owner" }, { domain: "Data", ok: false, why: "Unsupported data store" },
    { domain: "Application", ok: false, why: "VB6 is out of support" }, { domain: "Technology", ok: false, why: "Hosting not approved" }] },
  { id: "web", name: "Partner Web Store", stack: "PHP 7.2 · MySQL", hosting: "Colocation", value: 65, fit: 45, cost: 50, risk: 60, debt: 70, cloudReady: 60, packageAlt: true, deps: ["crm"], togaf: [
    { domain: "Business", ok: true, why: "Named business owner" }, { domain: "Data", ok: true, why: "Approved data store" },
    { domain: "Application", ok: false, why: "PHP 7.2 is out of support" }, { domain: "Technology", ok: true, why: "Approved hosting" }] },
];

const R_PATHS = ["Retire", "Retain", "Rehost", "Replatform", "Repurchase", "Refactor", "Relocate"] as const;
type RPath = (typeof R_PATHS)[number];

export function score7R(a: App): Record<RPath, number> {
  return {
    Retire: (100 - a.value) * 0.6 + (100 - a.fit) * 0.2 + a.cost * 0.2,
    Retain: a.value * 0.4 + a.fit * 0.4 + (100 - a.risk) * 0.2,
    Rehost: a.cloudReady * 0.35 + a.fit * 0.25 + a.value * 0.2 + (100 - a.debt) * 0.2,
    Replatform: a.cloudReady * 0.3 + a.debt * 0.25 + a.value * 0.25 + (100 - a.fit) * 0.2,
    Repurchase: (a.packageAlt ? 45 : 5) + (100 - a.fit) * 0.25 + a.debt * 0.15 + (100 - a.value) * 0.15,
    Refactor: a.value * 0.35 + a.debt * 0.35 + (100 - a.fit) * 0.2 + (100 - a.cloudReady) * 0.1,
    Relocate: (a.hosting === "Desktop server" || a.hosting === "Colocation" ? 40 : 10) + a.fit * 0.3 + a.cloudReady * 0.2 + (100 - a.debt) * 0.1,
  };
}

export function E1Demo() {
  const { log, add } = useAudit();
  const qApp = useQueryParam("app");
  const [sel, setSel] = useState(APPS.some((a) => a.id === qApp) ? (qApp as string) : "crm");
  const [approved, setApproved] = useState<Record<string, RPath>>({});
  const app = APPS.find((a) => a.id === sel)!;
  const scores = score7R(app);
  const ranked = R_PATHS.map((p) => ({ p, s: scores[p] })).sort((a, b) => b.s - a.s);
  const best = ranked[0];
  const failed = app.togaf.filter((t) => !t.ok);

  // Waves: an app goes after everything it depends on (among approved apps).
  const waves = useMemo(() => {
    const ids = Object.keys(approved);
    const wave: Record<string, number> = {};
    const resolve = (id: string, seen = new Set<string>()): number => {
      if (wave[id]) return wave[id];
      if (seen.has(id)) return 1;
      seen.add(id);
      const a = APPS.find((x) => x.id === id)!;
      const w = 1 + Math.max(0, ...a.deps.filter((d) => ids.includes(d)).map((d) => resolve(d, seen)));
      wave[id] = w;
      return w;
    };
    ids.forEach((i) => resolve(i));
    return wave;
  }, [approved]);

  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.4fr]">
      <Panel title="Applications">
        <ul className="space-y-2">
          {APPS.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setSel(a.id)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${sel === a.id ? "border-eaiq-bright bg-eaiq-ice" : "border-slate-200 hover:bg-slate-50"}`}
              >
                <span>
                  <span className="block font-bold text-eaiq-deep">{a.name}</span>
                  <span className="text-xs text-slate-500">{a.stack}</span>
                </span>
                {approved[a.id] ? <Pill tone="green">{approved[a.id]}</Pill> : <Pill>Open</Pill>}
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="space-y-5">
        <Panel title={`${app.name} · stack facts`}>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {([["Stack", app.stack], ["Hosting", app.hosting], ["Depends on", app.deps.map((d) => APPS.find((x) => x.id === d)!.name).join(", ") || "None"]] as const).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="font-bold text-eaiq-deep">{v}</dd></div>
            ))}
          </dl>
          <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">TOGAF check</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {app.togaf.map((t) => (
              <li key={t.domain} className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${t.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}>
                {t.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />}
                <span><b>{t.domain}</b> · {t.why}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="7R scores from fit, cost, risk and debt">
          <div className="space-y-2">
            {ranked.map((r, i) => (
              <div key={r.p} className="flex items-center gap-3 text-sm">
                <span className={`w-24 font-bold ${i === 0 ? "text-eaiq-bright" : "text-slate-600"}`}>{r.p}</span>
                <div className="flex-1"><Bar value={r.s} tone={i === 0 ? "bg-eaiq-bright" : "bg-slate-300"} /></div>
                <span className="w-8 text-right text-slate-500">{Math.round(r.s)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Recommended path: <b className="text-eaiq-deep">{best.p}</b>
            {failed.length > 0 && <> · <span className="text-red-700">{failed.length} TOGAF exception(s) need the architect</span></>}
          </p>
        </Panel>

        <ApprovalGate
          key={app.id}
          title="Human gate"
          body={`The architect approves the path${failed.length ? " and each TOGAF exception" : ""}.`}
          approveLabel={`Approve ${best.p}`}
          doneText="Path approved and added to the waves below."
          role="architect"
          onApprove={() => {
            setApproved((m) => ({ ...m, [app.id]: best.p }));
            add("Architect", `Approved ${best.p} for ${app.name}${failed.length ? ` with ${failed.length} TOGAF exception(s)` : ""}`);
          }}
        />

        {Object.keys(approved).length > 0 && (
          <Panel title="Approved paths ordered into waves (dependency first)">
            <ul className="space-y-1.5 text-sm">
              {Object.entries(waves).sort((a, b) => a[1] - b[1]).map(([id, w]) => (
                <li key={id} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2">
                  <Pill tone="blue">Wave {w}</Pill>
                  <b className="text-eaiq-deep">{APPS.find((a) => a.id === id)!.name}</b>
                  <span className="text-slate-500">→ {approved[id]}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <AuditLog log={log} />
      </div>
    </div>
  );
}

/* ───────────────────────── E2 · Code and dependency ───────────────────────── */

export const COMP = [
  { id: "web", label: "Customer Portal", x: 70, y: 60 },
  { id: "gw", label: "API Gateway", x: 250, y: 60 },
  { id: "ord", label: "Orders", x: 430, y: 20 },
  { id: "bil", label: "Billing", x: 430, y: 110 },
  { id: "inv", label: "Inventory", x: 610, y: 20 },
  { id: "mq", label: "Event Bus", x: 610, y: 110 },
  { id: "db", label: "Orders DB", x: 790, y: 20 },
  { id: "erp", label: "ERP Adapter", x: 790, y: 110 },
];
export const LINKS: { id: string; from: string; to: string; conf: number }[] = [
  { id: "l1", from: "web", to: "gw", conf: 0.98 },
  { id: "l2", from: "gw", to: "ord", conf: 0.97 },
  { id: "l3", from: "gw", to: "bil", conf: 0.95 },
  { id: "l4", from: "ord", to: "db", conf: 0.99 },
  { id: "l5", from: "ord", to: "inv", conf: 0.93 },
  { id: "l6", from: "ord", to: "mq", conf: 0.88 },
  { id: "l7", from: "bil", to: "mq", conf: 0.55 },
  { id: "l8", from: "inv", to: "erp", conf: 0.52 },
  { id: "l9", from: "mq", to: "erp", conf: 0.6 },
];
export const THRESH = 0.8;

export function E2Demo() {
  const { log, add } = useAudit();
  const qComp = useQueryParam("component");
  const [sel, setSel] = useState(COMP.some((c) => c.id === qComp) ? (qComp as string) : "inv");
  const [decided, setDecided] = useState<Record<string, "approved" | "rejected">>({});
  const lab = (id: string) => COMP.find((c) => c.id === id)!.label;

  const trusted = LINKS.filter((l) => l.conf >= THRESH || decided[l.id] === "approved");
  const queue = LINKS.filter((l) => l.conf < THRESH && !decided[l.id]);

  // Impact of changing `sel`: everything that depends on it, directly or not.
  const impact = (links: typeof LINKS) => {
    const out = new Set<string>();
    const stack = [sel];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const l of links) if (l.to === cur && !out.has(l.from)) { out.add(l.from); stack.push(l.from); }
    }
    return out;
  };
  const sure = impact(trusted);
  const possible = impact(LINKS.filter((l) => !decided[l.id] || decided[l.id] === "approved"));
  const maybe = [...possible].filter((x) => !sure.has(x));

  const pos = (id: string) => COMP.find((c) => c.id === id)!;

  return (
    <div className="space-y-5">
      <SampleRun onFocus={setSel} />
      <Panel title="Verified dependency map · click a component to change it">
        <div className="overflow-x-auto">
          <svg viewBox="0 0 900 170" className="min-w-[720px]">
            {LINKS.map((l) => {
              const a = pos(l.from), b = pos(l.to);
              const ok = l.conf >= THRESH || decided[l.id] === "approved";
              const rej = decided[l.id] === "rejected";
              if (rej) return null;
              return (
                <g key={l.id}>
                  <line x1={a.x + 55} y1={a.y + 20} x2={b.x - 55} y2={b.y + 20} stroke={ok ? "#005eb8" : "#f59e0b"} strokeWidth="2" strokeDasharray={ok ? "" : "5 5"} />
                  <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 + 14} fontSize="10" fill="#64748b" textAnchor="middle">{Math.round(l.conf * 100)}%</text>
                </g>
              );
            })}
            {COMP.map((c) => (
              <g key={c.id} onClick={() => setSel(c.id)} className="cursor-pointer" tabIndex={0} role="button" aria-label={c.label}
                 onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(c.id)}>
                <rect x={c.x - 55} y={c.y} width="110" height="40" rx="9" fill={c.id === sel ? "#1e49e2" : sure.has(c.id) ? "#b91c1c" : maybe.includes(c.id) ? "#b45309" : "#0a1a4a"} />
                <text x={c.x} y={c.y + 25} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">{c.label}</text>
              </g>
            ))}
          </svg>
        </div>
        <p className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-eaiq-bright" />Selected</span>
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-red-700" />In the verified impact set</span>
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-amber-700" />Possible, waiting on a low-confidence link</span>
          <span>Solid line = verified · dashed = low confidence</span>
        </p>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`Impact of changing ${lab(sel)}`}>
          <p className="text-3xl font-black text-eaiq-deep">{sure.size} <span className="text-base font-semibold text-slate-500">verified</span></p>
          <ul className="mt-2 space-y-1 text-sm">
            {[...sure].map((x) => <li key={x} className="font-semibold text-red-700">{lab(x)}</li>)}
            {sure.size === 0 && <li className="text-slate-500">Nothing verified depends on it.</li>}
          </ul>
          {maybe.length > 0 && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <b>{maybe.length} more possible</b> ({maybe.map(lab).join(", ")}) once the review queue is cleared.
            </p>
          )}
        </Panel>

        <Panel title={`Low-confidence links · review queue (${queue.length})`}>
          {queue.length === 0 ? (
            <p className="text-sm italic text-slate-400">Queue is clear.</p>
          ) : (
            <ul className="space-y-2">
              {queue.map((l) => (
                <li key={l.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">
                  <p className="font-bold text-eaiq-deep">{lab(l.from)} → {lab(l.to)} <Pill tone="amber">{Math.round(l.conf * 100)}%</Pill></p>
                  <div className="mt-2 flex gap-2">
                    <Btn variant="gate" onClick={() => { setDecided((d) => ({ ...d, [l.id]: "approved" })); add("Architect", `Confirmed link ${lab(l.from)} → ${lab(l.to)}`); }}>Confirm</Btn>
                    <Btn variant="ghost" onClick={() => { setDecided((d) => ({ ...d, [l.id]: "rejected" })); add("Architect", `Rejected link ${lab(l.from)} → ${lab(l.to)}`); }}>Reject</Btn>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">An architect confirms each link before it is used. Nothing is trusted silently.</p>
        </Panel>
      </div>
      <AuditLog log={log} />
    </div>
  );
}

/* ───────────────────────── E3 · Pipeline support ───────────────────────── */

export function E3Demo() {
  const { log, add } = useAudit();
  const [coverage, setCoverage] = useState(86);
  const [failing, setFailing] = useState(0);
  const [vulns, setVulns] = useState(0);
  const [signed, setSigned] = useState(true);
  const [alert, setAlert] = useState(false);

  const checks = [
    { name: "Test coverage ≥ 80%", ok: coverage >= 80, val: `${coverage}%` },
    { name: "No failing tests", ok: failing === 0, val: `${failing} failing` },
    { name: "No critical vulnerabilities", ok: vulns === 0, val: `${vulns} critical` },
    { name: "Artifact is signed", ok: signed, val: signed ? "signed" : "unsigned" },
  ];
  const pass = checks.every((c) => c.ok);

  return (
    <div className="space-y-5">
      <ReleaseIntel onLog={add} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <Panel title="Release candidate · run data">
        <div className="space-y-5">
          <Slider label="Test coverage" value={coverage} min={40} max={100} unit="%" onChange={setCoverage} />
          <Slider label="Failing tests" value={failing} min={0} max={10} onChange={setFailing} />
          <Slider label="Critical vulnerabilities" value={vulns} min={0} max={5} onChange={setVulns} />
          <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} className="h-4 w-4 accent-[#1e49e2]" />
            Artifact signed
          </label>
        </div>
        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[["Lead time", "1.8 days"], ["Failure rate", "6%"], ["Time to restore", "42 min"]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="text-lg font-black text-eaiq-deep">{v}</dd></div>
          ))}
        </dl>
      </Panel>

      <div className="space-y-5">
        <Panel title="Gate verdict · the engine alone passes or blocks">
          <p className={`text-4xl font-black ${pass ? "text-emerald-600" : "text-red-600"}`}>{pass ? "PASS" : "BLOCKED"}</p>
          <ul className="mt-3 space-y-1.5">
            {checks.map((c) => (
              <li key={c.name} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${c.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"}`}>
                <span className="flex items-center gap-2 font-semibold">{c.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{c.name}</span>
                <span className="text-xs">{c.val}</span>
              </li>
            ))}
          </ul>
          {!pass && <p className="mt-3 text-sm text-slate-600">The fix arrives only as a pull request. A person merges it.</p>}
        </Panel>

        <ApprovalGate
          key={String(pass)}
          title="Human gate · release"
          body="The owner signs off the release to production."
          approveLabel="Sign off release"
          doneText="Release signed off and deployed. Written to the audit log."
          role="service owner"
          disabledReason={pass ? undefined : "Blocked by the gate."}
          onApprove={() => add("Service owner", "Signed off release 2026.11.6")}
        />

        <Panel title="Production support">
          <Btn variant="ghost" onClick={() => setAlert(true)} disabled={alert}>Simulate a production alert</Btn>
          {alert && (
            <div className="mt-4 space-y-3 text-sm">
              <p className="rounded-lg bg-red-50 p-3 font-bold text-red-900">ALERT · Orders p95 latency up 4×</p>
              <p><b>Most likely change:</b> Release 2026.11.6 on Orders, deployed 14 minutes before the alert.</p>
              <ul className="list-disc pl-5 text-slate-600">
                <li>Latency started within 2 minutes of the deploy</li>
                <li>No infrastructure change in the same window</li>
                <li>The previous release did not show the pattern</li>
              </ul>
              <p><b>Blast radius (from the E2 graph):</b> Customer Portal, API Gateway, Billing.</p>
              <ApprovalGate
                title="Human gate · rollback"
                body="No rollback starts without the on-call person’s approval."
                approveLabel="Approve rollback of 2026.11.6"
                doneText="Rollback started. Written to the audit log."
                role="on-call engineer"
                onApprove={() => add("On-call engineer", "Approved rollback of 2026.11.6")}
              />
            </div>
          )}
        </Panel>
        <AuditLog log={log} />
      </div>
    </div>
    </div>
  );
}

/* ───────────────────────── E4 · Estate scan and optimization ───────────────────────── */

export const MEASURES = [
  { area: "Landscape", name: "Technology diversity", score: 48, weight: 3, effort: 4 },
  { area: "Landscape", name: "End-of-life exposure", score: 35, weight: 5, effort: 3 },
  { area: "Landscape", name: "Hosting footprint", score: 62, weight: 2, effort: 4 },
  { area: "Applications", name: "Redundant applications", score: 44, weight: 4, effort: 3 },
  { area: "Applications", name: "Modernization debt", score: 38, weight: 5, effort: 5 },
  { area: "Applications", name: "Ownership coverage", score: 71, weight: 2, effort: 1 },
  { area: "Pipelines", name: "Release gate coverage", score: 58, weight: 4, effort: 2 },
  { area: "Pipelines", name: "Lead time", score: 66, weight: 3, effort: 3 },
  { area: "Pipelines", name: "Change failure rate", score: 52, weight: 4, effort: 3 },
  { area: "Cloud", name: "Idle resources", score: 41, weight: 4, effort: 1 },
  { area: "Cloud", name: "Commitment coverage", score: 57, weight: 3, effort: 2 },
  { area: "Cloud", name: "Cost allocation tags", score: 33, weight: 3, effort: 1 },
];

export function E4Demo() {
  const { log, add } = useAudit();
  const [byEffort, setByEffort] = useState(true);
  const [reran, setReran] = useState(false);

  const ranked = useMemo(
    () =>
      MEASURES.map((m) => ({ ...m, value: (100 - m.score) * m.weight, ratio: ((100 - m.score) * m.weight) / m.effort }))
        .sort((a, b) => (byEffort ? b.ratio - a.ratio : b.value - a.value) || a.name.localeCompare(b.name)),
    [byEffort],
  );
  const areas = ["Landscape", "Applications", "Pipelines", "Cloud"].map((a) => {
    const ms = MEASURES.filter((m) => m.area === a);
    return { a, s: Math.round(ms.reduce((x, m) => x + m.score, 0) / ms.length) };
  });
  const top = ranked[0];

  return (
    <div className="space-y-5">
      <EstateIntel onLog={add} />
    <div className="grid gap-5 lg:grid-cols-[0.8fr_1.5fr]">
      <div className="space-y-5">
        <Panel title="Scorecard · 4 areas, 12 measures">
          <div className="space-y-4">
            {areas.map((x) => (
              <div key={x.a}>
                <div className="mb-1 flex justify-between text-sm"><b className="text-eaiq-deep">{x.a}</b><span className="font-black">{x.s}</span></div>
                <Bar value={x.s} tone={x.s < 50 ? "bg-red-500" : x.s < 60 ? "bg-amber-500" : "bg-emerald-500"} />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-400">Scores from stored E1–E3 results. Trend is shown once targets are agreed.</p>
        </Panel>
        <Panel title="Determinism">
          <Btn variant="ghost" onClick={() => setReran(true)}>Re-run on unchanged data</Btn>
          {reran && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Same ranking. Same output for the same input.</p>}
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title="What to fix first">
          <div className="mb-3 flex gap-2">
            <Btn variant={byEffort ? "solid" : "ghost"} onClick={() => setByEffort(true)}>Value over effort</Btn>
            <Btn variant={byEffort ? "ghost" : "solid"} onClick={() => setByEffort(false)}>Value only</Btn>
          </div>
          <ol className="space-y-1.5">
            {ranked.map((m, i) => (
              <li key={m.name} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${i === 0 ? "bg-eaiq-ice ring-1 ring-eaiq-bright" : "bg-slate-50"}`}>
                <span className="w-5 font-black text-slate-400">{i + 1}</span>
                <span className="flex-1"><b className="text-eaiq-deep">{m.name}</b> <span className="text-slate-500">· {m.area}</span></span>
                <Pill tone={m.effort <= 2 ? "green" : m.effort >= 4 ? "red" : "amber"}>effort {m.effort}</Pill>
                <span className="w-14 text-right font-black text-eaiq-deep">{Math.round(byEffort ? m.ratio : m.value)}</span>
              </li>
            ))}
          </ol>
        </Panel>
        <ApprovalGate
          key={top.name + byEffort}
          title="Human gate"
          body="The owner approves which optimization starts."
          approveLabel={`Start “${top.name}”`}
          doneText="Optimization started as a pull request / ITSM change. Written to the audit log."
          role="estate owner"
          onApprove={() => add("Estate owner", `Approved optimization “${top.name}”`)}
        />
        <AuditLog log={log} />
      </div>
    </div>
    </div>
  );
}
