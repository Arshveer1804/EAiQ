"use client";

import { useState } from "react";
import { ArrowRight, Bell, GitMerge, Layers, Siren, Sparkles } from "lucide-react";
import { VariantTopology } from "./correlation/VariantTopology";

interface Alarm {
  t: string;
  src: string;
  text: string;
  planned?: boolean;
}

interface Incident {
  id: string;
  title: string;
  cause: string;
  count: number;
  rupees: string;
  rupeesN: number;
  customers: string[];
  equipment: string[];
  why: string;
  alarms: Alarm[];
  planned?: boolean;
}

const INCIDENTS: Incident[] = [
  {
    id: "INC-2214", title: "Chiller 2 tripped in Hall 3", cause: "Chiller 2 compressor trip at 02:14", count: 312, rupees: "₹ 15 lakh / hour if not fixed in 40 min", rupeesN: 15,
    customers: ["Tenant Alpha", "Tenant Kappa (BFSI)"], equipment: ["CH-2", "CRAH-5", "CRAH-6", "22 racks in rows E–G"],
    why: "Every alarm sits downstream of CH-2 on the cooling map, all within 02:14–02:19. CH-2 fired first, rack and server temperatures followed.",
    alarms: [
      { t: "02:14:03", src: "BMS", text: "CH-2 compressor trip" },
      { t: "02:14:40", src: "BMS", text: "Chilled water supply temp high · loop 2" },
      { t: "02:15:12", src: "BMS", text: "CRAH-5 supply air high" },
      { t: "02:15:30", src: "BMS", text: "CRAH-6 supply air high" },
      { t: "02:16:05", src: "Rack sensors", text: "Inlet temp high · 22 racks rows E–G" },
      { t: "02:17:22", src: "Servers", text: "CPU thermal throttling · 140 hosts" },
      { t: "02:18:10", src: "Network", text: "Switch SW-E4 fan speed max" },
    ],
  },
  {
    id: "INC-2215", title: "PDU-4B breaker trip", cause: "Breaker 12 on PDU-4B opened at 02:21", count: 41, rupees: "₹ 2 lakh / hour · backup still held", rupeesN: 2,
    customers: ["Tenant Delta"], equipment: ["PDU-4B", "8 racks row R"], why: "All alarms share PDU-4B as their upstream source. Racks stayed up on the A feed but lost redundancy.",
    alarms: [
      { t: "02:21:00", src: "EPMS", text: "PDU-4B breaker 12 open" },
      { t: "02:21:02", src: "Rack PDUs", text: "B-feed lost · 8 racks" },
      { t: "02:21:05", src: "Servers", text: "PSU redundancy lost · 64 hosts" },
    ],
  },
  {
    id: "MW-0091", title: "UPS-1 planned maintenance", cause: "Inside approved window CHG-7731", count: 26, rupees: "Expected · no exposure", rupeesN: 0,
    customers: [], equipment: ["UPS-1"], planned: true, why: "All alarms come from UPS-1 inside its approved maintenance window, so they are marked planned.",
    alarms: [
      { t: "01:00:00", src: "EPMS", text: "UPS-1 on bypass", planned: true },
      { t: "01:00:04", src: "EPMS", text: "UPS-1 output from mains", planned: true },
    ],
  },
];

export function CorrelationConsole() {
  const [grouped, setGrouped] = useState(true);
  const [hidePlanned, setHidePlanned] = useState(true);
  const [sel, setSel] = useState("INC-2214");
  const [moved, setMoved] = useState(false);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [notified, setNotified] = useState<Record<string, boolean>>({});

  const list = INCIDENTS.filter((i) => !(hidePlanned && i.planned)).sort((a, b) => b.rupeesN - a.rupeesN);
  const inc = INCIDENTS.find((i) => i.id === sel)!;
  const raw = INCIDENTS.reduce((s, i) => s + i.count, 0);
  const alarms = moved && inc.id === "INC-2214" ? inc.alarms.filter((a) => !a.text.startsWith("Switch SW-E4")) : inc.alarms;

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Event Correlation</p>
        <span className="text-xs text-slate-400">Mumbai-1 · last 30 min</span>
        <span className="ml-auto flex items-center gap-4 text-xs text-slate-300">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={grouped} onChange={(e) => setGrouped(e.target.checked)} className="accent-eaiq-cyan" /> Group by dependency map</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={hidePlanned} onChange={(e) => setHidePlanned(e.target.checked)} className="accent-eaiq-cyan" /> Hide planned-work noise</label>
        </span>
      </div>

      <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-3 text-sm">
        <Bell className="h-4 w-4 text-amber-300" />
        <b>{raw - (hidePlanned ? 26 : 0)} alarms</b>
        <ArrowRight className="h-4 w-4 text-slate-500" />
        <Layers className="h-4 w-4 text-eaiq-cyan" />
        <b>{grouped ? `${list.length} incident${list.length > 1 ? "s" : ""}` : "not grouped"}</b>
        <span className="text-xs text-slate-400">ranked by customers and ₹ at risk</span>
      </div>

      {grouped && (
        <div className="border-b border-white/[0.06]">
          <VariantTopology selected={sel === "INC-2215" ? "INC-2215" : "INC-2214"} />
        </div>
      )}

      {!grouped ? (
        <div className="max-h-80 space-y-1 overflow-y-auto p-5 font-mono text-xs">
          {INCIDENTS.flatMap((i) => i.alarms).filter((a) => !(hidePlanned && a.planned)).sort((a, b) => a.t.localeCompare(b.t)).concat(Array.from({ length: 12 }, (_, k) => ({ t: `02:1${6 + (k % 3)}:${10 + k}`, src: "Servers", text: `Thermal throttling · host e-${200 + k}` }))).map((a, k) => (
            <p key={k} className="text-slate-300"><span className="text-slate-500">{a.t}</span> [{a.src}] {a.text}</p>
          ))}
          <p className="pt-2 font-sans text-slate-400">…and hundreds more. Turn grouping on to see what is actually happening.</p>
        </div>
      ) : (
        <div className="grid gap-6 p-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-2">
            {list.map((i) => (
              <button key={i.id} type="button" onClick={() => setSel(i.id)} className={`block w-full rounded-lg border p-3 text-left ${i.id === sel ? "border-eaiq-cyan bg-eaiq-cyan/10" : "border-white/[0.07] bg-white/[0.035] hover:bg-white/10"}`}>
                <p className="flex items-center gap-2 text-sm font-bold"><i className={`h-2 w-2 rounded-full ${i.planned ? "bg-slate-400" : i.rupeesN > 5 ? "bg-red-400" : "bg-amber-400"}`} />{i.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">{i.id} · {i.count} alarms · {i.rupees}</p>
              </button>
            ))}
          </div>

          <div className="cx-panel">
            <p className="text-lg font-black">{inc.title}</p>
            <p className="mt-1 text-sm text-slate-300">Likely cause: <b className="text-white">{inc.cause}</b></p>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <p className="rounded bg-white/5 p-2"><span className="block text-[0.65rem] text-slate-400">Customers</span>{inc.customers.join(", ") || "None"}</p>
              <p className="rounded bg-white/5 p-2"><span className="block text-[0.65rem] text-slate-400">Equipment</span>{inc.equipment.join(", ")}</p>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-300"><Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-eaiq-cyan" /> Why grouped: {inc.why}</p>
            <div className="mt-3 space-y-1 rounded bg-black/20 p-3 font-mono text-[0.7rem]">
              {alarms.map((a) => <p key={a.t + a.text} className="text-slate-300"><span className="text-slate-500">{a.t}</span> [{a.src}] {a.text}</p>)}
            </div>
            {inc.id === "INC-2214" && (
              <button type="button" disabled={moved} onClick={() => setMoved(true)} className="mt-3 flex items-center gap-1.5 rounded bg-white/10 px-2.5 py-1 text-xs font-bold hover:bg-white/20 disabled:opacity-60">
                <GitMerge className="h-3.5 w-3.5" /> {moved ? "Split recorded · the engine learns from this correction" : "Split “Switch SW-E4 fan” into its own incident"}
              </button>
            )}
            {!inc.planned && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.07] pt-3">
                <button type="button" onClick={() => setOpened((o) => ({ ...o, [inc.id]: true }))} className="flex items-center gap-1.5 rounded bg-red-500 px-3 py-1.5 text-xs font-bold">
                  <Siren className="h-3.5 w-3.5" /> {opened[inc.id] ? "Incident Command open · CERT-In clock started" : "Open Incident Command"}
                </button>
                <button type="button" onClick={() => setNotified((o) => ({ ...o, [inc.id]: true }))} className="rounded bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">
                  {notified[inc.id] ? "Account managers alerted" : "Alert account managers"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
