"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Cog, Sparkles, UserCheck, X } from "lucide-react";
import { FloorView } from "./FloorView";

interface Hall {
  id: string;
  site: string;
  racks: number; // free cabinet positions
  powerKw: number; // free after N+1
  coolingKw: number;
  ports: number;
  maxDensity: number; // kW per rack the cooling design supports
  resRacks: number;
  resKw: number;
  days: { power: number; cooling: number; space: number };
}

const HALLS: Hall[] = [
  { id: "Hall 1", site: "Mumbai-1", racks: 18, powerKw: 420, coolingKw: 380, ports: 96, maxDensity: 20, resRacks: 4, resKw: 80, days: { power: 260, cooling: 230, space: 300 } },
  { id: "Hall 2", site: "Mumbai-1", racks: 9, powerKw: 210, coolingKw: 260, ports: 40, maxDensity: 40, resRacks: 2, resKw: 60, days: { power: 210, cooling: 240, space: 190 } },
  { id: "Hall 3", site: "Mumbai-1", racks: 30, powerKw: 1150, coolingKw: 640, ports: 180, maxDensity: 60, resRacks: 6, resKw: 300, days: { power: 310, cooling: 140, space: 380 } },
  { id: "Hall 2", site: "Pune-2", racks: 24, powerKw: 900, coolingKw: 980, ports: 160, maxDensity: 80, resRacks: 4, resKw: 280, days: { power: 330, cooling: 360, space: 290 } },
];

const FAILURES = [
  { id: "UPS-1", label: "UPS-1 fails", lost: [], degraded: ["R10–R14", "R20–R28"], tenants: ["Tenant Alpha", "Tenant Delta"], exposure: "₹ 0", verdict: "GO WITH CONDITIONS", note: "Every rack stays up on UPS-2, but 14 racks run single-path until UPS-1 returns. Do not stack other work on UPS-2 that day." },
  { id: "UPS-2", label: "UPS-2 fails", lost: ["R12"], degraded: ["R14", "R20–R28"], tenants: ["Tenant Alpha", "Tenant Delta"], exposure: "₹ 1.6 Cr", verdict: "NO-GO", note: "Rack R12 has no second feed while PDU-B3 is unrestored, so it would lose power. Restore PDU-B3 first, then re-test." },
  { id: "PDU-A1", label: "PDU-A1 maintenance", lost: [], degraded: ["R10–R14"], tenants: ["Tenant Alpha"], exposure: "₹ 0", verdict: "GO", note: "All five racks keep power on their B feed. Safest window: Thursday 02:00–04:00, lowest load in 14 days." },
  { id: "CRAH-3", label: "CRAH-3 off for service", lost: [], degraded: ["Row D"], tenants: ["Tenant Beta"], exposure: "₹ 0", verdict: "GO WITH CONDITIONS", note: "Row D stays inside the ASHRAE range only if CRAH-4 runs at 100%. Keep the service under 3 hours." },
];

const DENSITIES = [10, 20, 40, 60];
const PORTS_PER_RACK = 4;

const VERDICT_TONE: Record<string, string> = {
  GO: "bg-emerald-500 text-white",
  "GO WITH CONDITIONS": "bg-amber-400 text-eaiq-navy",
  "NO-GO": "bg-red-500 text-white",
};

export function CapacityPlannerConsole() {
  const [tab, setTab] = useState<"floor" | "fit" | "whatif" | "forecast">("floor");
  const [density, setDensity] = useState(40);
  const [count, setCount] = useState(10);
  const [holdRes, setHoldRes] = useState(true);
  const [failure, setFailure] = useState(FAILURES[1].id);
  const [aiGrowth, setAiGrowth] = useState(false);
  const [approved, setApproved] = useState<string | null>(null);

  const totalKw = density * count;

  const results = useMemo(
    () =>
      HALLS.map((h) => {
        const racks = h.racks - (holdRes ? h.resRacks : 0);
        const power = h.powerKw - (holdRes ? h.resKw : 0);
        const checks = [
          { r: "Space", ok: racks >= count, why: `${racks} free positions for ${count} racks` },
          { r: "Power", ok: power >= totalKw, why: `${power} kW free after N+1 for ${totalKw} kW` },
          { r: "Cooling", ok: h.coolingKw >= totalKw && density <= h.maxDensity, why: density > h.maxDensity ? `Cooling design tops out at ${h.maxDensity} kW per rack` : `${h.coolingKw} kW cooling for ${totalKw} kW` },
          { r: "Ports", ok: h.ports >= count * PORTS_PER_RACK, why: `${h.ports} free ports for ${count * PORTS_PER_RACK}` },
        ];
        return { h, checks, pass: checks.every((c) => c.ok), left: power - totalKw };
      }).sort((a, b) => Number(b.pass) - Number(a.pass) || b.left - a.left),
    [count, density, holdRes, totalKw],
  );
  const best = results.find((r) => r.pass);
  const f = FAILURES.find((x) => x.id === failure)!;

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Digital Twin and Capacity Planner</p>
        <span className="text-xs text-slate-400">Mumbai-1 · Pune-2</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-slate-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Twin synced 09:41 IST
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-6 py-3">
        {([
          ["floor", "Floor view"],
          ["fit", "Where can it go?"],
          ["whatif", "What if it fails?"],
          ["forecast", "When are we full?"],
        ] as const).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${tab === k ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300 hover:bg-white/10"}`}
          >
            {l}
          </button>
        ))}
        <Link
          href="/features/digital-twin-and-capacity-planner/detail"
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-eaiq-cyan px-3.5 py-1 text-xs font-bold text-eaiq-cyan shadow-[0_0_14px_rgba(34,211,238,0.25)] transition-colors hover:bg-eaiq-cyan/15 hover:text-white"
        >
          View in detail <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {tab === "floor" && <FloorView />}

      {tab === "fit" && (
        <div className="grid gap-6 p-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-4 cx-panel text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-eaiq-cyan">New deployment</p>
            <div>
              <p className="mb-1.5 text-xs text-slate-400">Density per rack</p>
              <div className="flex gap-2">
                {DENSITIES.map((d) => (
                  <button key={d} type="button" onClick={() => setDensity(d)} className={`rounded-md px-2.5 py-1 text-xs font-bold ${d === density ? "bg-eaiq-bright" : "bg-white/10 hover:bg-white/20"}`}>
                    {d} kW
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="text-xs text-slate-400">Racks: {count}</span>
              <input type="range" min={1} max={30} value={count} onChange={(e) => setCount(+e.target.value)} className="mt-1 w-full accent-eaiq-cyan" />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={holdRes} onChange={(e) => setHoldRes(e.target.checked)} className="accent-eaiq-cyan" />
              Hold space and power reserved for signed customers
            </label>
            <p className="rounded-lg bg-white/5 p-3 text-xs text-slate-300">
              Request: <b className="text-white">{totalKw} kW</b> across {count} racks at {density} kW, {count * PORTS_PER_RACK} network ports.
            </p>
          </div>

          <div className="space-y-3">
            {results.map(({ h, checks, pass }) => (
              <div key={h.site + h.id} className={`rounded-xl border p-4 ${pass ? (best?.h === h ? "border-emerald-400/60 bg-emerald-500/10" : "border-white/[0.07] bg-white/[0.035]") : "border-white/[0.07] bg-white/[0.02] opacity-80"}`}>
                <div className="flex items-center gap-2">
                  <p className="font-bold">{h.site} · {h.id}</p>
                  {best?.h === h && <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[0.6rem] font-black uppercase">Best fit</span>}
                  {!pass && <span className="rounded-full bg-red-500/80 px-2 py-0.5 text-[0.6rem] font-black uppercase">Rejected</span>}
                </div>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {checks.map((c) => (
                    <p key={c.r} className="flex items-start gap-1.5 text-xs text-slate-300">
                      {c.ok ? <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-400" /> : <X className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-red-400" />}
                      <span><b className="text-white">{c.r}</b> · {c.why}</span>
                    </p>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-start gap-2 rounded-lg border border-orange-300/40 bg-orange-400/10 p-3 text-xs">
              <UserCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-orange-300" />
              {best ? (
                approved === best.h.site + best.h.id + totalKw ? (
                  <p className="text-emerald-300">Placement approved · change ticket raised · twin updated and recorded in the decision log.</p>
                ) : (
                  <div>
                    <p className="text-orange-100">Placement in {best.h.site} {best.h.id} waits for an engineer&apos;s approval.</p>
                    <button type="button" onClick={() => setApproved(best.h.site + best.h.id + totalKw)} className="mt-2 rounded-md bg-orange-400 px-3 py-1.5 font-bold text-eaiq-navy hover:bg-orange-300">
                      Approve placement
                    </button>
                  </div>
                )
              ) : (
                <p className="text-orange-100">No hall passes all four checks. Upgrade plan: add cooling to Mumbai-1 Hall 3 first — it is the binding constraint — then re-run the fit check.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "whatif" && (
        <div className="grid gap-6 p-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-2">
            {FAILURES.map((x) => (
              <button key={x.id} type="button" onClick={() => setFailure(x.id)} className={`block w-full rounded-lg border px-4 py-3 text-left text-sm font-bold ${x.id === failure ? "border-eaiq-cyan bg-eaiq-cyan/15" : "border-white/[0.07] bg-white/[0.035] hover:bg-white/10"}`}>
                {x.label}
              </button>
            ))}
          </div>
          <div className="cx-panel">
            <span className={`inline-block rounded-md px-3 py-1 text-sm font-black ${VERDICT_TONE[f.verdict]}`}>{f.verdict}</span>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex gap-3"><dt className="w-28 text-slate-400">Lose power</dt><dd>{f.lost.length ? f.lost.join(", ") : "None"}</dd></div>
              <div className="flex gap-3"><dt className="w-28 text-slate-400">Lose backup</dt><dd>{f.degraded.join(", ")}</dd></div>
              <div className="flex gap-3"><dt className="w-28 text-slate-400">Tenants</dt><dd>{f.tenants.join(" · ")}</dd></div>
              <div className="flex gap-3"><dt className="w-28 text-slate-400">SLA exposure</dt><dd className="font-bold">{f.exposure}</dd></div>
            </dl>
            <p className="mt-4 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-cyan"><Sparkles className="h-3 w-3" /> Why</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{f.note}</p>
            <p className="mt-4 flex items-center gap-1.5 border-t border-white/[0.07] pt-3 text-xs text-slate-400">
              <Cog className="h-3 w-3 text-eaiq-cyan" /> Power path walked with N-1 redundancy rules · same input, same verdict
            </p>
          </div>
        </div>
      )}

      {tab === "forecast" && (
        <div className="p-6">
          <label className="mb-4 flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={aiGrowth} onChange={(e) => setAiGrowth(e.target.checked)} className="accent-eaiq-cyan" />
            Growth scenario: AI racks need twice the power
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            {HALLS.map((h) => {
              const d = aiGrowth ? { power: Math.round(h.days.power / 2), cooling: Math.round(h.days.cooling / 2), space: h.days.space } : h.days;
              const first = (Object.keys(d) as (keyof typeof d)[]).reduce((a, b) => (d[a] <= d[b] ? a : b));
              return (
                <div key={h.site + h.id} className="cx-panel">
                  <p className="font-bold">{h.site} · {h.id}</p>
                  <div className="mt-3 space-y-2">
                    {(Object.keys(d) as (keyof typeof d)[]).map((k) => (
                      <div key={k} className="text-xs">
                        <div className="mb-1 flex justify-between">
                          <span className="capitalize text-slate-300">{k}</span>
                          <span className={k === first ? "font-bold text-amber-300" : "text-slate-400"}>{d[k]} days{k === first ? " · runs out first" : ""}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10">
                          <div className={`h-full rounded-full ${k === first ? "bg-amber-400" : "bg-eaiq-cyan"}`} style={{ width: `${Math.min(100, (d[k] / 400) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-slate-400">Order more <b className="capitalize text-slate-200">{first}</b> {d[first] < 180 ? "this quarter" : "within two quarters"}.</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
