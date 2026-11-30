"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, GitCommit, RotateCcw, ShieldCheck, UserCheck } from "lucide-react";

/* ───────── shared data: the last five releases and what happened after ───────── */

const GATES = ["Unit", "Contract", "Security", "Performance", "UI snapshot", "Change risk"] as const;
type Gate = (typeof GATES)[number];

interface Release {
  id: string;
  service: string;
  day: string;
  x: number; // 0–100 along the week
  outcome: "clean" | "held" | "incident";
  heldBy?: Gate;
  incident?: string;
}

const RELEASES: Release[] = [
  { id: "2026.11.1", service: "Payments", day: "Mon", x: 8, outcome: "clean" },
  { id: "2026.11.2", service: "Orders", day: "Tue", x: 27, outcome: "held", heldBy: "Contract" },
  { id: "2026.11.3", service: "Recommendations", day: "Wed", x: 46, outcome: "incident", incident: "INC-31" },
  { id: "2026.11.4", service: "Inventory", day: "Thu", x: 66, outcome: "clean" },
  { id: "2026.11.5", service: "Customer Portal", day: "Fri", x: 86, outcome: "incident", incident: "INC-32" },
];

interface Incident {
  id: string;
  title: string;
  x: number;
  release: string;
  slipped: Gate;
  why: string;
  reach: string[];
  rupees: string;
  rollback: string;
  severity: "high" | "low";
}

const INCIDENTS: Incident[] = [
  {
    id: "INC-31", title: "Checkout 5xx 0.2% → 6.8%", x: 50, release: "2026.11.3", slipped: "Performance", severity: "high",
    why: "The performance gate load-tests Recommendations alone, so it never saw 4× DB connections exhaust the shared orders-db pool.",
    reach: ["Checkout API", "Customer Portal", "Billing"], rupees: "₹ 3.1 lakh / min",
    rollback: "Roll back Recommendations only · raise orders-db pool cap",
  },
  {
    id: "INC-32", title: "Portal layout broken on mobile", x: 90, release: "2026.11.5", slipped: "UI snapshot", severity: "low",
    why: "The UI snapshot gate was muted after repeated flaky failures, so a real layout break went through unchecked.",
    reach: ["Customer Portal"], rupees: "₹ 0.2 lakh / hour",
    rollback: "Roll back the portal stylesheet change",
  },
];

/* ───────── gate effectiveness over 90 days ───────── */

interface GateStat {
  g: Gate;
  caught: number; // real failures caught
  delay: number; // hours of pipeline delay per week
  flaky: number; // % of failures that were not real
  missed: number; // production incidents it should have caught
  advice: string;
  q: "Keep" | "Speed up" | "Fix" | "Retire";
}

const GATE_STATS: GateStat[] = [
  { g: "Unit", caught: 13, delay: 2.4, flaky: 4, missed: 0, q: "Keep", advice: "Keep as is." },
  { g: "Contract", caught: 9, delay: 1.5, flaky: 2, missed: 0, q: "Keep", advice: "Keep · it held 2026.11.2 before it reached customers." },
  { g: "Change risk", caught: 6, delay: 0.8, flaky: 5, missed: 0, q: "Keep", advice: "Keep · the cheapest gate per real failure caught." },
  { g: "Security", caught: 8, delay: 7, flaky: 9, missed: 0, q: "Speed up", advice: "Speed up · run incremental scans on changed modules only (−5 h a week)." },
  { g: "Performance", caught: 1, delay: 3, flaky: 12, missed: 1, q: "Fix", advice: "Fix · load-test shared dependencies from the E2 graph, not one service at a time." },
  { g: "UI snapshot", caught: 0, delay: 10, flaky: 38, missed: 1, q: "Retire", advice: "Retire and replace · 38% flaky, muted and missed INC-32. Use visual checks on the 5 critical journeys only." },
];

const OUTCOME_CLS = { clean: "#10b981", held: "#f59e0b", incident: "#ef4444" };

/* ───────── A · Release loop ───────── */

function ReleaseLoop({ onLog }: { onLog: (who: string, what: string) => void }) {
  const [sel, setSel] = useState("INC-31");
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const inc = INCIDENTS.find((i) => i.id === sel)!;
  const rel = RELEASES.find((r) => r.id === inc.release)!;
  const W = 720;
  const xs = (v: number) => 50 + (v / 100) * (W - 100);

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <svg viewBox={`0 0 ${W} 340`} className="w-full">
          {/* lanes */}
          <text x="40" y="22" fill="#64748b" fontSize="11" fontWeight="700" letterSpacing="2">SDLC · COMMIT TO PRODUCTION</text>
          <line x1="40" x2={W - 40} y1="86" y2="86" stroke="#cbd5e1" strokeWidth="2" />
          <text x="40" y="232" fill="#64748b" fontSize="11" fontWeight="700" letterSpacing="2">PRODUCTION · SIGNALS AND INCIDENTS</text>
          <line x1="40" x2={W - 40} y1="276" y2="276" stroke="#cbd5e1" strokeWidth="2" />

          {/* incident ↔ release links */}
          {INCIDENTS.map((i) => {
            const r = RELEASES.find((x) => x.id === i.release)!;
            const on = i.id === sel;
            return (
              <path key={i.id} d={`M ${xs(r.x)} 100 C ${xs(r.x)} 190, ${xs(i.x)} 180, ${xs(i.x)} 262`} fill="none" stroke={on ? "#ef4444" : "#fca5a5"} strokeWidth={on ? 2.5 : 1.5} strokeDasharray="6 5" className={on ? "eaiq-flow" : ""} />
            );
          })}

          {/* releases with their gate dots */}
          {RELEASES.map((r) => {
            const on = r.id === inc.release;
            return (
              <g key={r.id}>
                <circle cx={xs(r.x)} cy={86} r={on ? 13 : 10} fill="#fff" stroke={OUTCOME_CLS[r.outcome]} strokeWidth={on ? 4 : 3} />
                <text x={xs(r.x)} y={56} textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="700">{r.service}</text>
                <text x={xs(r.x)} y={40} textAnchor="middle" fill="#94a3b8" fontSize="10">{r.day} · {r.id}</text>
                {GATES.map((g, k) => {
                  const held = r.heldBy === g;
                  const slipped = INCIDENTS.some((i) => i.release === r.id && i.slipped === g);
                  return (
                    <rect key={g} x={xs(r.x) - 33 + k * 11} y={110} width="8" height="8" rx="2" fill={held ? "#f59e0b" : slipped ? "#ef4444" : "#10b981"} opacity={r.outcome === "held" && k > GATES.indexOf(r.heldBy!) ? 0.2 : 1}>
                      <title>{g}</title>
                    </rect>
                  );
                })}
                <text x={xs(r.x)} y={138} textAnchor="middle" fill={r.outcome === "held" ? "#b45309" : r.outcome === "incident" ? "#b91c1c" : "#047857"} fontSize="10" fontWeight="700">
                  {r.outcome === "held" ? `Held by ${r.heldBy}` : r.outcome === "incident" ? "Released, then incident" : "Released clean"}
                </text>
              </g>
            );
          })}

          {/* incidents */}
          {INCIDENTS.map((i) => {
            const on = i.id === sel;
            return (
              <g key={i.id} onClick={() => setSel(i.id)} className="cursor-pointer">
                {on && <circle cx={xs(i.x)} cy={276} r="22" fill="#ef4444" opacity="0.15" className="eaiq-pulse" />}
                <circle cx={xs(i.x)} cy={276} r={on ? 12 : 9} fill={i.severity === "high" ? "#ef4444" : "#f97316"} />
                <text x={xs(i.x)} y={306} textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="700">{i.id}</text>
                <text x={xs(i.x)} y={321} textAnchor="middle" fill="#64748b" fontSize="10">{i.title}</text>
              </g>
            );
          })}
        </svg>
        <p className="mt-1 flex flex-wrap gap-4 text-[11px] text-slate-500">
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-emerald-500" /> Gate passed</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-500" /> Gate held the release</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-red-500" /> Gate it slipped through</span>
          <span>Click an incident to trace it back to its release</span>
        </p>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">{inc.id} · traced to its change</p>
          <p className="mt-1 text-base font-black text-slate-900">{inc.title}</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-700"><GitCommit className="h-4 w-4 text-slate-500" /> Release <b>{rel.id}</b> · {rel.service}</p>
          <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-700"><CircleAlert className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" /> Slipped through the <b>{inc.slipped}</b> gate</p>
          <p className="mt-2 text-xs text-slate-600">{inc.why}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Reach (from the E2 graph)</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">{inc.reach.join(" · ")}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">At risk</p>
            <p className="mt-1 text-lg font-black text-red-600">{inc.rupees}</p>
          </div>
        </div>
        <div className="rounded-xl border-2 border-orange-300 bg-orange-50 p-4">
          <p className="flex items-center gap-1.5 text-sm font-black text-slate-900"><RotateCcw className="h-4 w-4 text-orange-600" /> {inc.rollback}</p>
          {approved[inc.id] ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> Approved by the on-call engineer · rollback running · logged</p>
          ) : (
            <button type="button" onClick={() => { setApproved((a) => ({ ...a, [inc.id]: true })); onLog("On-call engineer", `approved rollback for ${inc.id} (${rel.id})`); }} className="mt-2 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-bold text-white hover:bg-orange-600">
              Approve rollback as on-call engineer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────── B · Gate effectiveness ───────── */

function GateEffectiveness({ onLog }: { onLog: (who: string, what: string) => void }) {
  const [sel, setSel] = useState<Gate>("UI snapshot");
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const st = GATE_STATS.find((x) => x.g === sel)!;
  const W = 620;
  const H = 340;
  const P = 50;
  const sx = (h: number) => P + (h / 12) * (W - 2 * P);
  const sy = (c: number) => H - P - ((c + 1.5) / 17.5) * (H - 2 * P);
  const quad = (s: GateStat) => s.q;
  const QC: Record<string, string> = { Keep: "#10b981", "Speed up": "#0ea5e9", Fix: "#f59e0b", Retire: "#ef4444" };
  const savedH = GATE_STATS.filter((s) => applied[s.g]).reduce((t, s) => t + (s.g === "UI snapshot" ? 10 : s.g === "Security" ? 5 : 0), 0);

  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {[
            { l: "KEEP", x: 0, y: 5, c: "#10b981", sub: "catches real failures, little delay" },
            { l: "SPEED UP", x: 4, y: 5, c: "#0ea5e9", sub: "catches failures, slows releases" },
            { l: "FIX", x: 0, y: 0, c: "#f59e0b", sub: "missing what matters" },
            { l: "RETIRE", x: 4, y: 0, c: "#ef4444", sub: "slow and catches little" },
          ].map((q) => (
            <g key={q.l}>
              <rect x={sx(q.x === 0 ? 0 : 4)} y={sy(q.y === 5 ? 16 : 5)} width={q.x === 0 ? sx(4) - sx(0) : sx(12) - sx(4)} height={q.y === 5 ? sy(5) - sy(16) : sy(-1.5) - sy(5)} fill={q.c} fillOpacity="0.05" stroke="#e2e8f0" />
              <text x={(q.x === 0 ? sx(0) : sx(4)) + 10} y={(q.y === 5 ? sy(16) : sy(5)) + 18} fill={q.c} fontSize="11" fontWeight="800" letterSpacing="1.5">{q.l}</text>
            </g>
          ))}
          <text x={W / 2} y={H - 12} textAnchor="middle" fill="#64748b" fontSize="11">Delay added (hours a week) →</text>
          <text x={14} y={H / 2} textAnchor="middle" fill="#64748b" fontSize="11" transform={`rotate(-90 14 ${H / 2})`}>Real failures caught (90 days) →</text>
          {GATE_STATS.filter((s) => !(applied[s.g] && s.q === "Retire")).map((s) => {
            const on = s.g === sel;
            const c = QC[quad(s)];
            const x = sx(applied[s.g] && s.g === "Security" ? 2 : s.delay);
            const y = sy(s.caught);
            const r = 9 + s.flaky / 6;
            return (
              <g key={s.g} onClick={() => setSel(s.g)} className="cursor-pointer">
                {on && <circle cx={x} cy={y} r={r + 9} fill={c} opacity="0.15" className="eaiq-pulse" />}
                <circle cx={x} cy={y} r={r} fill={c} fillOpacity={on ? 0.4 : 0.22} stroke={c} strokeWidth={on ? 2.5 : 1.5} />
                {s.missed > 0 && !applied[s.g] && <circle cx={x + r * 0.75} cy={y - r * 0.75} r="5" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />}
                <text x={x} y={y - r - 6} textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight={on ? 800 : 600}>{s.g}</text>
              </g>
            );
          })}
        </svg>
        <p className="flex flex-wrap gap-4 text-[11px] text-slate-500">
          <span>Bubble size = flaky failures</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-red-500" /> Missed a production incident</span>
        </p>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: QC[quad(st)] }}>{quad(st)}</p>
          <p className="text-lg font-black text-slate-900">{st.g} gate</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <p className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-500">Real failures caught</span><b>{st.caught}</b></p>
            <p className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-500">Delay a week</span><b>{st.delay} h</b></p>
            <p className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-500">Flaky failures</span><b>{st.flaky}%</b></p>
            <p className="rounded-lg bg-slate-50 p-2"><span className="block text-[10px] text-slate-500">Missed incidents</span><b className={st.missed ? "text-red-600" : ""}>{st.missed}</b></p>
          </div>
          <p className="mt-3 text-sm text-slate-700">{st.advice}</p>
        </div>
        {quad(st) !== "Keep" && (
          <div className="rounded-xl border-2 border-orange-300 bg-orange-50 p-4">
            {applied[st.g] ? (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" /> Pipeline change approved by the owner{st.q === "Retire" ? " · gate retired, replaced by journey checks" : " · applied to the next run"}</p>
            ) : (
              <>
                <p className="flex items-center gap-1.5 text-sm font-black text-slate-900"><UserCheck className="h-4 w-4 text-orange-600" /> Pipeline change needs the owner’s approval</p>
                <button type="button" onClick={() => { setApplied((a) => ({ ...a, [st.g]: true })); onLog("Service owner", `approved pipeline change: ${st.g} gate (${quad(st)})`); }} className="mt-2 rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-bold text-white hover:bg-orange-600">
                  Approve as service owner
                </button>
              </>
            )}
          </div>
        )}
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span className="text-slate-700">Pipeline time saved: <b>{savedH} h a week</b></span>
        </div>
      </div>
    </div>
  );
}

/* ───────── panel ───────── */

export function ReleaseIntel({ onLog }: { onLog: (who: string, what: string) => void }) {
  const [tab, setTab] = useState<"loop" | "gates">("loop");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "gates") setTab("gates");
  }, []);
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Release intelligence · this week’s releases · 90 days of gate history</p>
        <div className="ml-auto flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
          {([["loop", "Release loop"], ["gates", "Gate effectiveness"]] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 ${tab === k ? "bg-eaiq-bright text-white shadow" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>
          ))}
        </div>
      </div>
      <p className="border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-sm text-slate-700">
        {tab === "loop"
          ? "Every production incident traced back to the release that caused it and the gate it slipped through."
          : "Which gates catch real failures and which only add delay — and what to change."}
      </p>
      <div className="p-5">{tab === "loop" ? <ReleaseLoop onLog={onLog} /> : <GateEffectiveness onLog={onLog} />}</div>
    </div>
  );
}
