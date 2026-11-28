"use client";

import { useState } from "react";

/** Hall 3, Mumbai-1: rows A–F × 12 cabinets, coloured by the chosen overlay. */
const ROWS = ["A", "B", "C", "D", "E", "F"];
const COLS = 12;
const TENANTS = ["Tenant Alpha", "Tenant Delta", "Tenant Kappa (BFSI)", "Tenant Beta"];

interface Rack {
  id: string;
  tenant: string | null;
  used: number; // kW
  budget: number; // kW
  inlet: number; // °C
  reserved: boolean;
}

function seed(r: number, c: number) {
  return Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1;
}

const RACKS: Rack[] = ROWS.flatMap((row, r) =>
  Array.from({ length: COLS }, (_, c) => {
    const s = seed(r + 1, c + 1);
    const empty = s < 0.14;
    const reserved = !empty && s > 0.9;
    const budget = r < 2 ? 20 : r < 4 ? 40 : 60;
    const used = empty || reserved ? 0 : Math.round(budget * (0.35 + s * 0.62));
    return {
      id: `${row}${String(c + 1).padStart(2, "0")}`,
      tenant: empty ? null : TENANTS[Math.floor(s * 97) % TENANTS.length],
      used,
      budget,
      inlet: empty ? 0 : Math.round((19 + s * 9 + (c > 8 ? 2 : 0)) * 10) / 10,
      reserved,
    };
  }),
);

type Overlay = "power" | "thermal";

function color(rk: Rack, o: Overlay) {
  if (!rk.tenant) return "bg-white/[0.04] border-white/[0.08]";
  if (rk.reserved) return "bg-violet-500/30 border-violet-400/60";
  const v = o === "power" ? rk.used / rk.budget : (rk.inlet - 18) / 10;
  if (v >= 0.85) return "bg-red-500/55 border-red-300/50";
  if (v >= 0.65) return "bg-amber-400/50 border-amber-200/50";
  return "bg-emerald-500/40 border-emerald-300/40";
}

export function FloorView() {
  const [overlay, setOverlay] = useState<Overlay>("power");
  const [sel, setSel] = useState("C07");
  const rk = RACKS.find((x) => x.id === sel)!;
  const near = RACKS.filter((x) => x.tenant && !x.reserved && x.used / x.budget >= 0.85).length;
  const empty = RACKS.filter((x) => !x.tenant).length;
  const hot = RACKS.filter((x) => x.inlet >= 28).length;

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[1.4fr_0.6fr]">
      <div className="cx-panel">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="cx-label">Mumbai-1 · Hall 3 · floor view</p>
          <div className="ml-auto flex rounded-lg bg-white/[0.05] p-0.5 text-xs font-bold">
            {(["power", "thermal"] as const).map((o) => (
              <button key={o} type="button" onClick={() => setOverlay(o)} className={`rounded-md px-3 py-1 ${overlay === o ? "bg-eaiq-bright text-white" : "text-slate-300"}`}>{o === "power" ? "Power vs budget" : "Inlet temperature"}</button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {ROWS.map((row, r) => (
            <div key={row} className={`flex items-center gap-1.5 ${r % 2 === 1 ? "mb-4" : ""}`}>
              <span className="w-5 text-[0.65rem] font-bold text-slate-500">{row}</span>
              {RACKS.filter((x) => x.id.startsWith(row)).map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setSel(x.id)}
                  title={x.id}
                  className={`h-8 flex-1 rounded-[4px] border transition-transform hover:scale-110 ${color(x, overlay)} ${x.id === sel ? "ring-2 ring-white" : ""}`}
                />
              ))}
            </div>
          ))}
          <p className="pl-6 text-[0.6rem] uppercase tracking-[0.2em] text-slate-500">Cold aisle ↔ hot aisle alternate between row pairs</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-[0.65rem] text-slate-400">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" /> Healthy</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-amber-400/70" /> Watch</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-red-500/70" /> {overlay === "power" ? "Near budget" : "Hot spot"}</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-violet-500/40" /> Reserved for a signed customer</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm border border-white/20" /> Empty</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="cx-panel">
          <p className="cx-label">Cabinet {rk.id}</p>
          {rk.tenant ? (
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-400">Tenant</dt><dd className="font-semibold">{rk.tenant}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Power</dt><dd className="font-semibold">{rk.reserved ? "Reserved" : `${rk.used} / ${rk.budget} kW`}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Inlet</dt><dd className="font-semibold">{rk.inlet} °C</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Feeds</dt><dd className="font-semibold">A + B (2N)</dd></div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-300">Empty position · {rk.budget} kW budget · cooling design supports it.</p>
          )}
        </div>
        <div className="cx-panel grid grid-cols-3 gap-3 text-center">
          <div><p className="text-2xl font-black">{near}</p><p className="text-[0.65rem] text-slate-400">near budget</p></div>
          <div><p className="text-2xl font-black">{hot}</p><p className="text-[0.65rem] text-slate-400">hot spots</p></div>
          <div><p className="text-2xl font-black">{empty}</p><p className="text-[0.65rem] text-slate-400">empty</p></div>
        </div>
      </div>
    </div>
  );
}
