"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { NODES, blastRadius } from "@/lib/eaiq/graph";
import { ApprovalGate, AuditLog, Bar, Btn, Panel, Pill, Slider, Sparkline, useAudit, useQueryParam } from "./kit";

/* ───────────────────────── D1 · Correlation and incident ───────────────────────── */

const CAUSES = [
  { id: "ups1", label: "UPS-1 input breaker trip" },
  { id: "feedA", label: "Feed A utility sag" },
  { id: "pdu", label: "PDU-A1 fault" },
  { id: "cool", label: "Cooling fault (CRAH-3)" },
] as const;

type CauseId = (typeof CAUSES)[number]["id"];

const ALARMS: { t: string; src: string; text: string; w: Record<CauseId, number> }[] = [
  { t: "02:14:03", src: "BMS", text: "UPS-1 input breaker open", w: { ups1: 6, feedA: 2, pdu: 1, cool: 0 } },
  { t: "02:14:05", src: "EPMS", text: "Feed A voltage sag detected", w: { ups1: 1, feedA: 5, pdu: 0, cool: 0 } },
  { t: "02:14:09", src: "DCIM", text: "PDU-A1 output load lost", w: { ups1: 3, feedA: 1, pdu: 2, cool: 0 } },
  { t: "02:14:12", src: "NMS", text: "Rack R12 top-of-rack switch unreachable", w: { ups1: 2, feedA: 1, pdu: 2, cool: 0 } },
  { t: "02:14:15", src: "NMS", text: "Rack R14 link flapping", w: { ups1: 1, feedA: 1, pdu: 1, cool: 1 } },
  { t: "02:14:21", src: "BMS", text: "CRAH-3 fan speed low", w: { ups1: 0, feedA: 0, pdu: 0, cool: 3 } },
  { t: "02:14:30", src: "ITSM", text: "Tenant Alpha service degraded", w: { ups1: 2, feedA: 1, pdu: 1, cool: 0 } },
  { t: "02:14:44", src: "EPMS", text: "UPS-1 running on battery", w: { ups1: 6, feedA: 2, pdu: 0, cool: 0 } },
];

export function D1Demo() {
  const [n, setN] = useState(0);
  const { log, add } = useAudit();
  const seen = useMemo(() => ALARMS.slice(0, n), [n]);

  const ranked = useMemo(() => {
    const score: Record<CauseId, number> = { ups1: 0, feedA: 0, pdu: 0, cool: 0 };
    for (const a of seen) for (const c of CAUSES) score[c.id] += a.w[c.id];
    const total = Object.values(score).reduce((x, y) => x + y, 0) || 1;
    return CAUSES.map((c) => ({ ...c, conf: score[c.id] / total })).sort((a, b) => b.conf - a.conf);
  }, [seen]);

  const top = ranked[0];
  // Certain enough: a clear lead over the runner-up, not just the top score.
  const certain = n >= 4 && top.conf >= 0.45 && top.conf >= 1.4 * ranked[1].conf;
  const impacted = blastRadius("u1").affected.filter((x) => x.kind === "Tenant");

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      <Panel title={`Alarm feed · ${n} of ${ALARMS.length} received`}>
        <div className="mb-3 flex gap-2">
          <Btn onClick={() => setN((v) => Math.min(ALARMS.length, v + 1))} disabled={n >= ALARMS.length}>Next alarm</Btn>
          <Btn variant="ghost" onClick={() => setN(ALARMS.length)} disabled={n >= ALARMS.length}>Replay storm</Btn>
          <Btn variant="ghost" onClick={() => setN(0)}>Reset</Btn>
        </div>
        {seen.length === 0 ? (
          <p className="text-sm italic text-slate-400">Waiting for alarms…</p>
        ) : (
          <ul className="space-y-1.5">
            {seen.map((a) => (
              <li key={a.t} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span className="font-mono text-xs text-slate-400">{a.t}</span>
                <Pill tone="blue">{a.src}</Pill>
                <span className="text-slate-800">{a.text}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="space-y-5">
        <Panel title="One incident · ranked causes">
          {n === 0 ? (
            <p className="text-sm italic text-slate-400">No incident yet.</p>
          ) : (
            <>
              <p className="mb-3 text-sm text-slate-600">
                {n} alarms grouped into <b>one incident</b> over the facility graph.
              </p>
              <div className="space-y-3">
                {ranked.map((c, i) => (
                  <div key={c.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className={i === 0 ? "font-bold text-eaiq-deep" : "text-slate-600"}>{i + 1}. {c.label}</span>
                      <span className="font-bold">{Math.round(c.conf * 100)}%</span>
                    </div>
                    <Bar value={c.conf * 100} tone={i === 0 ? "bg-eaiq-bright" : "bg-slate-300"} />
                  </div>
                ))}
              </div>
              <p className={`mt-4 flex items-center gap-2 text-sm font-bold ${certain ? "text-emerald-700" : "text-amber-700"}`}>
                {certain ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                {certain ? "Top cause is certain enough." : "Not certain yet — the on-call engineer takes this one."}
              </p>
            </>
          )}
        </Panel>

        {certain && (
          <>
            <Panel title="Blast radius and SLA clocks">
              <ul className="space-y-2 text-sm">
                {impacted.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="font-bold text-eaiq-deep">{t.label}</span>
                    <span className="text-slate-600">
                      {t.id === "ta" ? "42 min to SLA threshold" : "118 min to SLA threshold"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-slate-600">
                <b>Next runbook step (from S1):</b> confirm UPS-1 is on battery, then transfer critical loads to UPS-2. Owner: on-call power engineer · limit 10 min.
              </p>
            </Panel>
            <ApprovalGate
              title="Human gate"
              body="An ITSM incident is raised only after the on-call engineer confirms the cause."
              approveLabel="Confirm cause and raise incident"
              doneText="ITSM incident raised. Written to the audit log."
              role="on-call engineer"
              onApprove={() => add("On-call engineer", `Confirmed “${top.label}” and raised ITSM incident`)}
            />
          </>
        )}
        <AuditLog log={log} />
      </div>
    </div>
  );
}

/* ───────────────────────── D2 · Capacity and twin ───────────────────────── */

export const POWER_HEADROOM_MW = 1.2;
export const AIR_LIMIT_KW = 40;
export const HALL_SLOTS = 48;
export const UPS_MODULE_MW = 0.4;

export function D2Demo() {
  const qMw = Number(useQueryParam("mw"));
  const qKw = Number(useQueryParam("kw"));
  const [mw, setMw] = useState(qMw >= 0.2 && qMw <= 4 ? qMw : 2.0);
  const [kw, setKw] = useState(qKw >= 10 && qKw <= 120 ? qKw : 60);

  const racks = Math.ceil((mw * 1000) / kw);
  const checks = {
    power: mw <= POWER_HEADROOM_MW,
    density: kw <= AIR_LIMIT_KW,
    space: racks <= HALL_SLOTS,
  };
  const fits = checks.power && checks.density && checks.space;

  const plan = [
    !checks.density && {
      t: "Add rear-door heat exchangers or direct liquid cooling",
      d: `${Math.min(racks, HALL_SLOTS)} racks run above the ${AIR_LIMIT_KW} kW air-cooled limit.`,
      out: "No outage: row by row.",
    },
    !checks.power && {
      t: `Add ${Math.ceil((mw - POWER_HEADROOM_MW) / UPS_MODULE_MW)} UPS module(s) and extend the power path`,
      d: `Request is ${(mw - POWER_HEADROOM_MW).toFixed(1)} MW above the ${POWER_HEADROOM_MW} MW headroom.`,
      out: "Planned switchover on the paired UPS (see D4).",
    },
    !checks.space && {
      t: "Open a second hall",
      d: `${racks} racks needed, ${HALL_SLOTS} slots available.`,
      out: "No outage: new build.",
    },
  ].filter(Boolean) as { t: string; d: string; out: string }[];

  const tiles = Array.from({ length: HALL_SLOTS }, (_, i) => i);
  const used = Math.min(racks, HALL_SLOTS);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-5">
        <Panel title="The request">
          <div className="space-y-5">
            <Slider label="Capacity requested" value={mw} min={0.2} max={4} step={0.1} unit=" MW" onChange={setMw} />
            <Slider label="Density per rack" value={kw} min={10} max={120} step={5} unit=" kW" onChange={setKw} />
          </div>
          <p className="mt-4 text-sm text-slate-600">
            D2 turns “{mw.toFixed(1)} MW at {kw} kW per rack” into <b>{racks} racks</b>.
          </p>
        </Panel>
        <Panel title="Reference hall">
          <ul className="space-y-1.5 text-sm text-slate-700">
            <li>Power headroom: <b>{POWER_HEADROOM_MW} MW</b></li>
            <li>Air-cooled limit: <b>{AIR_LIMIT_KW} kW per rack</b></li>
            <li>Rack slots: <b>{HALL_SLOTS}</b></li>
          </ul>
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title="3D-style hall view">
          <div className="grid grid-cols-12 gap-1.5">
            {tiles.map((i) => {
              const isNew = i < used;
              const hot = isNew && kw > AIR_LIMIT_KW;
              return (
                <div
                  key={i}
                  className={`aspect-[3/4] rounded ${isNew ? (hot ? "bg-red-500" : "bg-eaiq-bright") : "bg-slate-200"}`}
                  title={`Slot ${i + 1}`}
                />
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-slate-200" />Free</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-eaiq-bright" />New racks, within limits</span>
            <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-red-500" />New racks above cooling limit</span>
          </p>
          {racks > HALL_SLOTS && (
            <p className="mt-2 text-sm font-semibold text-red-700">{racks - HALL_SLOTS} more racks than the hall can hold.</p>
          )}
        </Panel>

        <Panel title="Fit check">
          <div className="grid gap-2 sm:grid-cols-3">
            {(
              [
                ["Power", checks.power],
                ["Density / cooling", checks.density],
                ["Space", checks.space],
              ] as const
            ).map(([label, ok]) => (
              <div key={label} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold ${ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
                {ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />} {label}
              </div>
            ))}
          </div>
          {fits ? (
            <p className="mt-4 text-lg font-black text-emerald-700">It fits. No upgrade needed.</p>
          ) : (
            <div className="mt-4">
              <p className="text-lg font-black text-red-700">No fit. Here is the ordered upgrade plan:</p>
              <ol className="mt-3 space-y-3">
                {plan.map((p, i) => (
                  <li key={p.t} className="flex gap-3 rounded-xl bg-slate-50 p-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-eaiq-bright text-xs font-black text-white">{i + 1}</span>
                    <div>
                      <p className="font-bold text-eaiq-deep">{p.t}</p>
                      <p className="text-sm text-slate-600">{p.d}</p>
                      <p className="text-xs font-semibold text-eaiq-blue">Outage impact: {p.out}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ───────────────────────── D3 · Risk ───────────────────────── */

export const ASSETS = [
  { id: "b07", name: "Battery string B-07", metric: "Cell temperature (°C)", data: [24, 24, 25, 24, 25, 25, 26, 26, 27, 27, 28, 29, 29, 30, 31, 31, 32, 33, 33, 34, 35, 36, 36, 37] },
  { id: "u2f", name: "UPS-2 cooling fan", metric: "Vibration (mm/s)", data: [2.1, 2.1, 2.2, 2.1, 2.2, 2.3, 2.3, 2.4, 2.4, 2.5, 2.7, 2.8, 2.8, 3.0, 3.1, 3.3, 3.4, 3.4, 3.6, 3.7, 3.9, 4.0, 4.2, 4.3] },
  { id: "crah3", name: "CRAH-3 coil", metric: "Delta-T (°C)", data: [11, 11, 11.2, 11, 11.1, 10.9, 10.8, 10.7, 10.7, 10.6, 10.6, 10.5, 10.5, 10.4, 10.4, 10.3, 10.3, 10.2, 10.2, 10.2, 10.1, 10.1, 10.0, 10.0] },
  { id: "pdub1", name: "PDU-B1 breaker", metric: "Load (kW)", data: [31, 32, 31, 32, 31, 32, 32, 31, 31, 32, 32, 31, 32, 31, 32, 32, 31, 31, 32, 32, 31, 32, 31, 32] },
  { id: "ch1", name: "Chiller-1 compressor", metric: "Current (A)", data: [88, 90, 91, 93] },
];

export function drift(data: number[]) {
  if (data.length < 12) return null;
  const k = Math.floor(data.length / 4);
  const first = data.slice(0, k).reduce((a, b) => a + b, 0) / k;
  const last = data.slice(-k).reduce((a, b) => a + b, 0) / k;
  return Math.max(0, ((last - first) / first) * 100);
}

export function D3Demo() {
  const { log, add } = useAudit();
  const qAsset = useQueryParam("asset");
  const [sel, setSel] = useState(ASSETS.some((a) => a.id === qAsset) ? (qAsset as string) : "b07");

  const rows = ASSETS.map((a) => {
    const d = drift(a.data);
    const score = d === null ? null : Math.min(100, Math.round(d * 3));
    const actBy = score === null ? null : Math.max(3, Math.round(45 - score * 0.45));
    const replaceBy = score === null ? null : Math.max(14, Math.round(180 - score * 1.6));
    return { ...a, score, actBy, replaceBy };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  const cur = rows.find((r) => r.id === sel)!;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
      <Panel title="Ranked watchlist · scanned this hour">
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setSel(r.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${sel === r.id ? "border-eaiq-bright bg-eaiq-ice" : "border-slate-200 hover:bg-slate-50"}`}
              >
                <span className="w-5 text-center font-black text-slate-400">{r.score === null ? "–" : i + 1}</span>
                <div className="flex-1">
                  <p className="font-bold text-eaiq-deep">{r.name}</p>
                  {r.score === null ? (
                    <p className="text-xs font-semibold text-amber-700">Held back: only {r.data.length} readings, data too thin to score.</p>
                  ) : (
                    <Bar value={r.score} tone={r.score > 60 ? "bg-red-500" : r.score > 25 ? "bg-amber-500" : "bg-emerald-500"} />
                  )}
                </div>
                <Sparkline data={r.data} w={90} h={30} color={r.score !== null && r.score > 25 ? "#dc2626" : "#005eb8"} />
                {r.score !== null && <Pill tone={r.score > 60 ? "red" : r.score > 25 ? "amber" : "green"}>{r.score}</Pill>}
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="space-y-5">
        <Panel title={cur.name}>
          <p className="text-sm text-slate-600">{cur.metric}</p>
          <div className="mt-2"><Sparkline data={cur.data} w={420} h={90} color={cur.score !== null && cur.score > 25 ? "#dc2626" : "#005eb8"} /></div>
          {cur.score === null ? (
            <p className="mt-3 text-sm font-semibold text-amber-700">D3 holds back instead of guessing. More telemetry is needed before this asset is scored.</p>
          ) : (
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Drift score</dt><dd className="text-2xl font-black text-eaiq-deep">{cur.score}</dd></div>
              <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Act by</dt><dd className="text-2xl font-black text-eaiq-deep">{cur.actBy}<span className="text-xs"> days</span></dd></div>
              <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Replace by</dt><dd className="text-2xl font-black text-eaiq-deep">{cur.replaceBy}<span className="text-xs"> days</span></dd></div>
            </dl>
          )}
        </Panel>
        <ApprovalGate
          key={cur.id}
          title="Human gate"
          body="A maintenance ticket is raised only after approval."
          approveLabel="Approve maintenance ticket"
          doneText="Maintenance ticket raised. Written to the audit log."
          role="maintenance lead"
          disabledReason={cur.score === null ? "Nothing to raise: asset not scored." : undefined}
          onApprove={() => add("Maintenance lead", `Approved ticket for ${cur.name} (act by ${cur.actBy} days)`)}
        />
        <AuditLog log={log} />
      </div>
    </div>
  );
}

/* ───────────────────────── D4 · Change and switchover ───────────────────────── */

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const OPTIONS = ["fa", "fb", "u1", "u2", "pa", "pb"].map((id) => NODES.find((n) => n.id === id)!);

export function D4Demo() {
  const { log, add } = useAudit();
  const qAsset = useQueryParam("asset");
  const [asset, setAsset] = useState(OPTIONS.some((o) => o.id === qAsset) ? (qAsset as string) : "fa");
  const { status, affected } = useMemo(() => blastRadius(asset), [asset]);

  const lost = affected.filter((n) => status[n.id] === "lost");
  const degraded = affected.filter((n) => status[n.id] === "degraded");
  const lostRacks = lost.filter((n) => n.kind === "Rack" || n.kind === "Tenant");
  const verdict: "GO" | "GO WITH CONDITIONS" | "NO-GO" = lostRacks.length ? "NO-GO" : degraded.length ? "GO WITH CONDITIONS" : "GO";
  const tone = verdict === "GO" ? "green" : verdict === "NO-GO" ? "red" : "amber";

  const windows = useMemo(
    () =>
      Array.from({ length: 14 }, (_, d) => {
        const weekend = d % 7 >= 5;
        const load = weekend ? 38 + ((d * 7) % 9) : 62 + ((d * 13) % 25);
        return { d, label: `Day ${d + 1} (${WEEKDAYS[d % 7]})`, load };
      })
        .sort((a, b) => a.load - b.load || a.d - b.d)
        .slice(0, 4),
    [],
  );

  const conditions = [
    degraded.length ? `Run ${degraded.map((n) => n.label).join(", ")} on a single path for the window.` : null,
    "Keep the rollback runbook staged and an engineer on the floor.",
    "Notify affected tenants before the window opens.",
  ].filter(Boolean) as string[];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-5">
        <Panel title="The planned change">
          <label className="block text-sm font-semibold text-slate-700">
            Take this asset out of service
            <select
              value={asset}
              onChange={(e) => setAsset(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-bold text-eaiq-deep"
            >
              {OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label} ({o.kind})</option>
              ))}
            </select>
          </label>
          <ul className="mt-4 space-y-1.5 text-sm">
            {affected.length === 0 && <li className="text-slate-500">Nothing depends on this asset.</li>}
            {affected.map((n) => (
              <li key={n.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                <span><b>{n.label}</b> <span className="text-slate-500">· {n.kind}</span></span>
                <Pill tone={status[n.id] === "lost" ? "red" : "amber"}>{status[n.id] === "lost" ? "Lost" : "Degraded"}</Pill>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Safest windows · next 14 days">
          <ol className="space-y-2 text-sm">
            {windows.map((w, i) => (
              <li key={w.d} className="flex items-center gap-3">
                <span className="w-5 font-black text-slate-400">{i + 1}</span>
                <span className="w-32 font-semibold text-eaiq-deep">{w.label}</span>
                <div className="flex-1"><Bar value={w.load} tone="bg-eaiq-bright" /></div>
                <span className="w-10 text-right text-slate-500">{w.load}%</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title="Verdict · the engine decides, so every run is identical">
          <p className={`text-4xl font-black ${tone === "green" ? "text-emerald-600" : tone === "red" ? "text-red-600" : "text-amber-600"}`}>{verdict}</p>
          <p className="mt-2 text-sm text-slate-600">
            {verdict === "NO-GO" && `${lostRacks.map((n) => n.label).join(", ")} would lose power. Stop here.`}
            {verdict === "GO WITH CONDITIONS" && "Nothing loses power, but redundancy is reduced for the window."}
            {verdict === "GO" && "No downstream impact."}
          </p>
          {verdict !== "NO-GO" && (
            <>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">Runbook (with rollback)</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
                <li>Confirm the window and notify tenants.</li>
                <li>Verify the paired path is healthy (D3) and carrying load.</li>
                <li>Take {OPTIONS.find((o) => o.id === asset)?.label} out of service.</li>
                <li>Hold, monitor, and restore the asset.</li>
                <li><b>Rollback:</b> restore {OPTIONS.find((o) => o.id === asset)?.label} and re-verify both paths.</li>
              </ol>
              {conditions.length > 0 && (
                <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  <p className="font-bold">Conditions</p>
                  <ul className="mt-1 list-disc pl-5">{conditions.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
              )}
            </>
          )}
          <p className="mt-4 text-xs font-semibold text-slate-500">This simulates only. Nothing runs on the facility.</p>
        </Panel>
        <ApprovalGate
          key={asset + verdict}
          title="Human gate"
          body="An approver signs before any ITSM change is raised."
          approveLabel="Approve ITSM change"
          doneText="ITSM change raised for the safest window. Written to the audit log."
          role="change approver"
          disabledReason={verdict === "NO-GO" ? "Blocked: NO-GO verdict." : undefined}
          onApprove={() => add("Change approver", `Approved ${OPTIONS.find((o) => o.id === asset)?.label} outage, ${windows[0].label} (${verdict})`)}
        />
        <AuditLog log={log} />
      </div>
    </div>
  );
}
