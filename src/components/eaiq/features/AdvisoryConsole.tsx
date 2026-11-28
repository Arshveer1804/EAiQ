"use client";

import { useState } from "react";
import { CalendarClock, Flame, Send, ShieldAlert } from "lucide-react";

const STAGES = ["Open", "Planned", "Fixed", "Verified"] as const;
type Stage = (typeof STAGES)[number];

interface Device {
  id: string;
  site: string;
  reachable: boolean;
  customers: string[];
  rupees: number;
}

interface Advisory {
  id: string;
  title: string;
  source: string;
  exploited: boolean;
  match: string;
  devices: Device[];
}

const ADVISORIES: Advisory[] = [
  {
    id: "CISA-KEV-2026-118", title: "UPS network management card · authentication bypass", source: "CISA Known Exploited Vulnerabilities", exploited: true, match: "Make + model + firmware v2.1",
    devices: [
      { id: "NMC UPS-1", site: "Mumbai-1", reachable: true, customers: ["Tenant Alpha", "Tenant Delta"], rupees: 24 },
      { id: "NMC UPS-2", site: "Mumbai-1", reachable: true, customers: ["Tenant Alpha"], rupees: 14 },
      { id: "NMC UPS-3", site: "Pune-2", reachable: true, customers: ["Tenant Beta"], rupees: 9 },
      { id: "NMC UPS-4", site: "Pune-2", reachable: true, customers: ["Tenant Epsilon"], rupees: 6 },
      { id: "14 more cards", site: "3 sites", reachable: false, customers: ["—"], rupees: 0 },
    ],
  },
  {
    id: "CIAD-2026-0412", title: "BMS controller · weak default credentials", source: "CERT-In advisory", exploited: false, match: "Make + model, firmware 5.x",
    devices: [
      { id: "BMS-CTL-02", site: "Chennai-1", reachable: false, customers: ["Tenant Zeta"], rupees: 3 },
      { id: "BMS-CTL-05", site: "Mumbai-1", reachable: false, customers: ["Tenant Kappa (BFSI)"], rupees: 5 },
    ],
  },
];

export function AdvisoryConsole() {
  const [ai, setAi] = useState(0);
  const [stage, setStage] = useState<Record<string, Stage>>({});
  const [notice, setNotice] = useState<Record<string, boolean>>({});
  const a = ADVISORIES[ai];
  const ranked = [...a.devices].sort((x, y) => Number(y.reachable) - Number(x.reachable) || y.rupees - x.rupees);
  const reach = a.devices.filter((d) => d.reachable).length;
  const total = a.devices.reduce((s, d) => s + d.rupees, 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Advisory Grounding</p>
        <span className="text-xs text-slate-400">Pulled daily · CISA KEV · CERT-In · vendor firmware notices</span>
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-2">
          {ADVISORIES.map((x, i) => (
            <button key={x.id} type="button" onClick={() => setAi(i)} className={`block w-full rounded-lg border p-3 text-left ${i === ai ? "border-eaiq-cyan bg-eaiq-cyan/10" : "border-white/10 bg-white/5"}`}>
              <p className="flex items-center gap-1.5 text-sm font-bold">{x.exploited ? <Flame className="h-3.5 w-3.5 text-red-400" /> : <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />}{x.title}</p>
              <p className="mt-0.5 text-xs text-slate-400">{x.id} · {x.source}</p>
            </button>
          ))}
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm">
            <b>{a.devices.length > 4 ? 18 : a.devices.length} devices</b> match ({a.match}) · <b>{reach}</b> reachable from the office network · <b>₹ {total} lakh / hour</b> behind them
            {a.exploited && <span className="ml-2 rounded bg-red-500 px-1.5 py-0.5 text-[0.6rem] font-black uppercase">Actively exploited</span>}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="text-slate-400"><tr><th className="py-1.5">Fix order</th><th>Device</th><th>Site</th><th>Reachable</th><th>Customers</th><th>₹ / hour</th><th>Status</th></tr></thead>
              <tbody className="divide-y divide-white/5">
                {ranked.map((d, i) => {
                  const s = stage[d.id] ?? "Open";
                  const next = STAGES[STAGES.indexOf(s) + 1];
                  return (
                    <tr key={d.id}>
                      <td className="py-2 font-black">{i + 1}</td>
                      <td className="font-bold">{d.id}</td>
                      <td>{d.site}</td>
                      <td className={d.reachable ? "text-red-300" : "text-slate-400"}>{d.reachable ? "Yes" : "No"}</td>
                      <td className="text-slate-300">{d.customers.join(", ")}</td>
                      <td>{d.rupees ? `${d.rupees} lakh` : "—"}</td>
                      <td>{next ? <button type="button" onClick={() => setStage((st) => ({ ...st, [d.id]: next }))} className="rounded bg-white/10 px-2 py-0.5 font-bold hover:bg-white/20">{s} → {next}</button> : <span className="text-emerald-300">Verified</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-300">{a.exploited ? `Fix the ${reach} reachable cards this week, the rest next month.` : "Not exploited and not reachable: fix in the next routine window."}</p>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3 text-xs">
            <span className="flex items-center gap-1 text-slate-300"><CalendarClock className="h-3.5 w-3.5 text-eaiq-cyan" /> Proposed window: Thu 02:00–04:00 · Switchover Planner says GO (UPS on bypass)</span>
            {notice[a.id] ? <span className="text-emerald-300">Customer notices approved and sent</span> : <button type="button" onClick={() => setNotice((n) => ({ ...n, [a.id]: true }))} className="flex items-center gap-1 rounded bg-orange-400 px-2 py-0.5 font-bold text-eaiq-navy"><Send className="h-3 w-3" /> Approve customer notices</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
