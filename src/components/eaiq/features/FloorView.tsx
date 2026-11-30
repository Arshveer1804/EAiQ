"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Box, Eye, Grid2x2, Move3d, Zap } from "lucide-react";
import type { Overlay, TwinRack, View } from "./Twin3D";

const Twin3D = dynamic(() => import("./Twin3D").then((m) => m.Twin3D), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs text-slate-400">
      <span className="mr-2 h-2 w-2 animate-pulse rounded-full bg-eaiq-cyan" /> Loading the digital twin…
    </div>
  ),
});

/** Hall 3, Mumbai-1: rows A–F × 12 cabinets. Deterministic values keep the twin stable between renders. */
const ROWS = ["A", "B", "C", "D", "E", "F"];
const TENANTS = ["Tenant Alpha", "Tenant Delta", "Tenant Kappa (BFSI)", "Tenant Beta"];

function seed(r: number, c: number) {
  return Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1;
}

const RACKS: TwinRack[] = ROWS.flatMap((row, r) =>
  Array.from({ length: 12 }, (_, c) => {
    const s = seed(r + 1, c + 1);
    const empty = s < 0.14;
    const reserved = !empty && s > 0.9;
    const budget = r < 2 ? 20 : r < 4 ? 40 : 60;
    return {
      id: `${row}${String(c + 1).padStart(2, "0")}`,
      row: r,
      col: c,
      tenant: empty ? null : TENANTS[Math.floor(s * 97) % TENANTS.length],
      used: empty || reserved ? 0 : Math.round(budget * (0.35 + s * 0.62)),
      budget,
      inlet: empty ? 0 : Math.round((19 + s * 9 + (c > 8 ? 2 : 0)) * 10) / 10,
      reserved,
      feed: (c % 5 === 2 ? "B" : "AB") as TwinRack["feed"],
    };
  }),
);

const OVERLAYS: { k: Overlay; label: string; icon: typeof Zap }[] = [
  { k: "power", label: "Power vs budget", icon: Zap },
  { k: "thermal", label: "Inlet temperature", icon: Eye },
  { k: "failure", label: "UPS-2 failure", icon: Box },
];

const VIEWS: { k: View; label: string; icon: typeof Grid2x2 }[] = [
  { k: "iso", label: "Isometric", icon: Move3d },
  { k: "top", label: "Plan", icon: Grid2x2 },
  { k: "aisle", label: "Cold aisle", icon: Eye },
];

export function FloorView() {
  const [overlay, setOverlay] = useState<Overlay>("power");
  const [sel, setSel] = useState("C07");
  const [view, setView] = useState<View>("iso");
  const [nonce, setNonce] = useState(0);
  const rk = RACKS.find((x) => x.id === sel)!;

  const live = RACKS.filter((x) => x.tenant && !x.reserved);
  const near = live.filter((x) => x.used / x.budget >= 0.85).length;
  const hot = live.filter((x) => x.inlet >= 27).length;
  const empty = RACKS.filter((x) => !x.tenant).length;
  const single = live.filter((x) => x.feed === "B").length;
  const usedKw = live.reduce((s, x) => s + x.used, 0);
  const budgetKw = live.reduce((s, x) => s + x.budget, 0);

  return (
    <div className="grid gap-6 p-6 xl:grid-cols-[1fr_300px]">
      <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#070e22]">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-4 py-3">
          <p className="cx-label mr-auto">Mumbai-1 · Hall 3 · live twin</p>
          <div className="flex rounded-lg bg-white/[0.05] p-0.5 text-xs font-semibold">
            {OVERLAYS.map((o) => (
              <button key={o.k} type="button" onClick={() => setOverlay(o.k)} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 ${overlay === o.k ? "bg-eaiq-bright text-white" : "text-slate-300 hover:text-white"}`}>
                <o.icon className="h-3.5 w-3.5" /> {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative h-[460px]">
          <Twin3D racks={RACKS} overlay={overlay} failed={overlay === "failure"} selected={sel} onSelect={setSel} view={view} viewNonce={nonce} />
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {VIEWS.map((v) => (
              <button key={v.k} type="button" onClick={() => { setView(v.k); setNonce((n) => n + 1); }} className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${view === v.k ? "border-eaiq-cyan/60 bg-eaiq-cyan/15 text-white" : "border-white/10 bg-black/30 text-slate-300 hover:text-white"}`}>
                <v.icon className="h-3 w-3" /> {v.label}
              </button>
            ))}
          </div>
          <p className="pointer-events-none absolute bottom-3 left-3 text-[10px] text-slate-500">Drag to orbit · scroll to zoom · click a cabinet</p>
          <div className="pointer-events-none absolute bottom-3 right-3 flex flex-wrap justify-end gap-3 rounded-md bg-black/30 px-3 py-1.5 text-[10px] text-slate-300 backdrop-blur">
            {overlay === "failure" ? (
              <>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-red-500" /> Loses power</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-400" /> Loses backup</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-emerald-500" /> Unaffected</span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-emerald-500" /> Healthy</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-400" /> Watch</span>
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-red-500" /> {overlay === "power" ? "Near budget" : "Hot spot"}</span>
              </>
            )}
            <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet-500" /> Reserved</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="cx-panel">
          <p className="cx-label">Cabinet {rk.id}</p>
          {rk.tenant ? (
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-400">Tenant</dt><dd className="font-semibold">{rk.tenant}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Power</dt><dd className="font-semibold">{rk.reserved ? "Reserved · install 12 Dec" : `${rk.used} / ${rk.budget} kW`}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Inlet</dt><dd className="font-semibold">{rk.inlet} °C</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Feeds</dt><dd className="font-semibold">{rk.feed === "AB" ? "A + B (2N)" : "B only"}</dd></div>
              {overlay === "failure" && (
                <p className={`rounded-md px-2.5 py-1.5 text-xs ${rk.feed === "B" ? "bg-red-500/15 text-red-200" : "bg-amber-400/10 text-amber-200"}`}>
                  {rk.feed === "B" ? "Loses power if UPS-2 fails — move to dual feed first." : "Stays up on the A feed but loses backup."}
                </p>
              )}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-300">Empty position · {rk.budget} kW budget · cooling design supports it.</p>
          )}
        </div>
        <div className="cx-panel">
          <p className="cx-label mb-3">Hall 3 at a glance</p>
          <div className="mb-4">
            <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Power used</span><span className="font-semibold">{usedKw} / {budgetKw} kW</span></div>
            <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-eaiq-cyan" style={{ width: `${(usedKw / budgetKw) * 100}%` }} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            {[[near, "near budget"], [hot, "hot spots"], [empty, "empty"], [single, "single-feed"]].map(([v, l]) => (
              <div key={l as string} className="rounded-lg bg-white/[0.04] py-2.5"><p className="text-xl font-black">{v}</p><p className="text-[0.65rem] text-slate-400">{l}</p></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
