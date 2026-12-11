"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Building2, Cable, Gauge, Layers, Radio, Thermometer, Wind, Zap, Box, Network, Users, Weight, AlertTriangle } from "lucide-react";
import { PRO_RACKS, SENSORS, TENANTS, TILE_KG, U_TOTAL, growth, type Device, type Level, type ProOverlay, type ProRack } from "./data";
import type { ProView } from "./TwinPro3D";

const TwinPro3D = dynamic(() => import("./TwinPro3D").then((m) => m.TwinPro3D), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs text-slate-400">
      <span className="mr-2 h-2 w-2 animate-pulse rounded-full bg-cyan-400" /> Building the facility twin…
    </div>
  ),
});

const OVERLAYS: { k: ProOverlay; label: string; icon: typeof Zap }[] = [
  { k: "power", label: "Power", icon: Zap },
  { k: "thermal", label: "Heat map", icon: Thermometer },
  { k: "airflow", label: "Airflow", icon: Wind },
  { k: "space", label: "Space (U)", icon: Layers },
  { k: "weight", label: "Weight", icon: Weight },
  { k: "ports", label: "Ports", icon: Network },
  { k: "tenant", label: "Tenant / SLA", icon: Users },
  { k: "failure", label: "UPS-2 failure", icon: AlertTriangle },
];

const VIEWS: { k: ProView; label: string }[] = [
  { k: "hall", label: "Isometric" },
  { k: "top", label: "Plan" },
  { k: "aisle", label: "Cold aisle" },
];

const DEV_COLOR: Record<Device["kind"], string> = {
  server: "#3b82f6",
  storage: "#a78bfa",
  network: "#22d3ee",
  pdu: "#f59e0b",
  gpu: "#10b981",
};

function Spark({ data, color = "#22d3ee", h = 28 }: { data: number[]; color?: string; h?: number }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${h - ((v - min) / (max - min || 1)) * (h - 4) - 2}`).join(" ");
  return (
    <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: h }} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const series = (base: number, amp: number, n = 24, k = 1) => Array.from({ length: n }, (_, i) => +(base + Math.sin(i * 0.55 * k) * amp + Math.sin(i * 1.7) * amp * 0.35).toFixed(2));

function Bar({ label, used, total, unit, tone = "bg-cyan-400" }: { label: string; used: number; total: number; unit: string; tone?: string }) {
  const pct = Math.min(100, (used / total) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px]"><span className="text-slate-400">{label}</span><span className="font-semibold">{used.toLocaleString("en-IN")} / {total.toLocaleString("en-IN")} {unit}</span></div>
      <div className="h-1.5 rounded-full bg-white/10"><div className={`h-full rounded-full ${pct >= 85 ? "bg-red-500" : pct >= 70 ? "bg-amber-400" : tone}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

function Elevation({ r }: { r: ProRack }) {
  const UH = 6;
  return (
    <svg viewBox={`0 0 120 ${U_TOTAL * UH + 8}`} className="h-[270px] w-full" aria-label={`Rack elevation ${r.id}`}>
      <rect x="10" y="2" width="100" height={U_TOTAL * UH + 4} rx="3" fill="#0b1328" stroke="#22d3ee" strokeOpacity="0.5" />
      {Array.from({ length: U_TOTAL }, (_, i) => (
        <line key={i} x1="14" x2="106" y1={4 + i * UH} y2={4 + i * UH} stroke="#1e293b" strokeWidth="0.4" />
      ))}
      {r.devices.map((d) => (
        <g key={`${d.u}-${d.label}`}>
          <rect x="16" y={4 + (U_TOTAL - (d.u + d.h - 1)) * UH + 0.5} width="88" height={d.h * UH - 1} rx="1" fill={DEV_COLOR[d.kind]} fillOpacity="0.75" />
          <circle cx="98" cy={4 + (U_TOTAL - (d.u + d.h - 1)) * UH + (d.h * UH) / 2} r="1.1" fill="#a7f3d0" />
        </g>
      ))}
      {[1, 10, 20, 30, 42].map((u) => (
        <text key={u} x="6" y={4 + (U_TOTAL - u) * UH + 4.5} fontSize="3.6" fill="#64748b" textAnchor="middle">{u}</text>
      ))}
    </svg>
  );
}

export function TwinDetail() {
  const [level, setLevel] = useState<Level>("hall");
  const [overlay, setOverlay] = useState<ProOverlay>("power");
  const [view, setView] = useState<ProView>("hall");
  const [nonce, setNonce] = useState(0);
  const [sel, setSel] = useState("C07");
  const [cables, setCables] = useState(true);
  const [sensorsOn, setSensorsOn] = useState(true);
  const [sensor, setSensor] = useState<string | null>(null);
  const [day, setDay] = useState(0);
  const g = growth(day);
  const failed = overlay === "failure";

  const rk = PRO_RACKS.find((x) => x.id === sel)!;
  const s = SENSORS.find((x) => x.id === sensor);

  const k = useMemo(() => {
    const live = PRO_RACKS.filter((x) => x.tenant && !x.reserved);
    const it = Math.round(live.reduce((a, x) => a + x.used * g, 0));
    const design = 2100;
    const coolCap = 2400;
    const uUsed = live.reduce((a, x) => a + x.uUsed, 0);
    const uTotal = PRO_RACKS.length * U_TOTAL;
    const hot = live.filter((x) => x.inlet >= 27).length;
    const over = live.reduce((a, x) => a + Math.max(0, x.inlet - 27), 0);
    const rciHi = Math.round((1 - over / (live.length * 5)) * 1000) / 10;
    const pue = +(1.32 + (it / design) * 0.08).toFixed(2);
    const stranded = Math.round(PRO_RACKS.filter((x) => x.tenant && x.uUsed / U_TOTAL > 0.9).reduce((a, x) => a + (x.budget - x.used), 0));
    const exposure = failed ? live.filter((x) => x.feed === "B").reduce((a, x) => a + x.exposureLakh, 0) : 0;
    const growthKwDay = it * 0.0021;
    const daysFull = Math.round((design * 0.9 - it) / growthKwDay);
    return {
      it, design, coolCap, uUsed, uTotal, hot, rciHi, pue, stranded, exposure,
      daysFull, single: live.filter((x) => x.feed === "B").length,
      near: live.filter((x) => (x.used * g) / x.budget >= 0.85).length,
      empty: PRO_RACKS.filter((x) => !x.tenant).length,
      budget: live.reduce((a, x) => a + x.budget, 0),
      energy: Math.round((it * pue * 24 * 8.4) / 1000), // ₹ thousand per day at ₹8.4/kWh
      carbon: +((it * pue * 24 * 0.71) / 1000).toFixed(1), // tCO2e/day, India grid
    };
  }, [g, failed]);

  const label = day === 0 ? "Now" : day < 0 ? "24 h ago" : `+${day} days`;

  return (
    <div className="min-h-screen bg-[#040a18] text-white">
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <Link href="/features/digital-twin-and-capacity-planner" className="flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to planner
        </Link>
        <span className="h-5 w-px bg-white/15" />
        <p className="text-sm font-bold">EAiQ · Facility Digital Twin</p>
        <span className="text-xs text-slate-400">Mumbai-1 · {level === "site" ? "Campus" : "Hall 3"}</span>
        <div className="ml-auto flex rounded-full border border-white/15 bg-white/[0.04] p-0.5 text-xs font-semibold">
          {([["site", "Site", Building2], ["hall", "Hall 3", Box]] as const).map(([k2, l, I]) => (
            <button key={k2} type="button" onClick={() => { setLevel(k2); setNonce((n) => n + 1); }} className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${level === k2 ? "bg-cyan-400/20 text-white" : "text-slate-300 hover:text-white"}`}>
              <I className="h-3.5 w-3.5" /> {l}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 text-xs text-slate-400"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Twin synced 09:41 IST</span>
      </div>

      <div className="grid gap-4 p-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {/* overlay bar */}
          {level === "hall" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {OVERLAYS.map((o) => (
                <button key={o.k} type="button" onClick={() => { setOverlay(o.k); setNonce((n) => n + 1); }} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${overlay === o.k ? "border-cyan-400 bg-cyan-400/20 text-white shadow-[0_0_14px_rgba(34,211,238,0.35)]" : "border-white/15 text-slate-300 hover:bg-white/10"}`}>
                  <o.icon className="h-3.5 w-3.5" /> {o.label}
                </button>
              ))}
              <span className="mx-1 h-5 w-px bg-white/15" />
              <button type="button" onClick={() => setCables((v) => !v)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${cables ? "border-blue-400/60 bg-blue-400/15" : "border-white/15 text-slate-400"}`}><Cable className="h-3.5 w-3.5" /> Cable trays</button>
              <button type="button" onClick={() => setSensorsOn((v) => !v)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${sensorsOn ? "border-lime-400/60 bg-lime-400/15" : "border-white/15 text-slate-400"}`}><Radio className="h-3.5 w-3.5" /> Sensors</button>
            </div>
          )}

          <div className="relative h-[620px] overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#050b1c] shadow-[0_0_60px_rgba(34,211,238,0.08)]">
            <TwinPro3D
              racks={PRO_RACKS} overlay={overlay} g={g} failed={failed} level={level} view={view} viewNonce={nonce}
              selected={sel} onSelect={setSel} onEnterHall={() => { setLevel("hall"); setNonce((n) => n + 1); }}
              sensors={sensorsOn} cables={cables} sensor={sensor} onSensor={setSensor}
            />
            {/* HUD corners */}
            <div className="pointer-events-none absolute inset-3 rounded-xl border border-cyan-400/10" />
            {level === "hall" && (
              <div className="absolute left-4 top-4 flex flex-col gap-1.5">
                {VIEWS.map((v) => (
                  <button key={v.k} type="button" onClick={() => { setView(v.k); setNonce((n) => n + 1); }} className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${view === v.k ? "border-cyan-400/60 bg-cyan-400/15 text-white" : "border-white/10 bg-black/30 text-slate-300 hover:text-white"}`}>
                    {v.label}
                  </button>
                ))}
              </div>
            )}
            <div className="pointer-events-none absolute right-4 top-4 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[10px] backdrop-blur">
              <p className="font-bold uppercase tracking-widest text-cyan-300">{level === "site" ? "Campus view" : OVERLAYS.find((o) => o.k === overlay)!.label}</p>
              <p className="mt-0.5 text-slate-300">{label}</p>
            </div>
            <p className="pointer-events-none absolute bottom-4 left-4 text-[10px] text-slate-500">
              {level === "site" ? "Click Hall 3 to enter · drag to orbit" : "Drag to orbit · scroll to zoom · click a cabinet or a sensor"}
            </p>
            {level === "hall" && (
              <div className="pointer-events-none absolute bottom-4 right-4 flex flex-wrap justify-end gap-3 rounded-md bg-black/40 px-3 py-1.5 text-[10px] text-slate-300 backdrop-blur">
                {overlay === "tenant" ? (
                  TENANTS.map((t) => <span key={t.name} className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm" style={{ background: t.color }} /> {t.name.replace("Tenant ", "")} · {t.sla}</span>)
                ) : overlay === "failure" ? (
                  <>
                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-red-500" /> Loses power</span>
                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-400" /> Loses backup</span>
                  </>
                ) : overlay === "thermal" || overlay === "airflow" ? (
                  <span className="flex items-center gap-2">18 °C <i className="h-2 w-28 rounded-full bg-gradient-to-r from-cyan-400 via-green-500 via-50% to-red-500" /> 30 °C</span>
                ) : (
                  <>
                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-emerald-500" /> Fits</span>
                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-amber-400" /> Tight</span>
                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-red-500" /> Full</span>
                  </>
                )}
                <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-violet-500" /> Reserved</span>
              </div>
            )}
          </div>

          {/* timeline */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400">Timeline</span>
              <span className="font-semibold text-cyan-200">{label} · IT load {k.it.toLocaleString("en-IN")} kW</span>
            </div>
            <input type="range" min={-1} max={90} value={day} onChange={(e) => setDay(Number(e.target.value))} className="w-full accent-cyan-400" aria-label="Timeline" />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>24 h ago</span><span>Now</span><span>+30 d</span><span>+60 d</span>
              <span className={k.daysFull <= 90 ? "font-bold text-amber-300" : ""}>+90 d{k.daysFull <= 90 ? ` · power full in ${k.daysFull} d` : ""}</span>
            </div>
          </div>
        </div>

        {/* right rail */}
        <div className="space-y-3">
          {s ? (
            <div className="cx-panel">
              <div className="flex items-center justify-between"><p className="cx-label">Sensor {s.id}</p><button type="button" onClick={() => setSensor(null)} className="text-xs text-slate-400 hover:text-white">Close</button></div>
              <p className="mt-2 text-sm text-slate-300">{s.kind}</p>
              <p className="text-2xl font-black">{s.unit ? `${s.value} ${s.unit}` : s.value ? "Alert" : "Normal"}</p>
              <div className="mt-2"><Spark data={series(s.base || 0.5, (s.base || 1) * 0.06)} color="#a3e635" /></div>
              <p className="mt-1 text-[10px] text-slate-500">Last 24 h</p>
            </div>
          ) : null}

          {level === "hall" && (
            <div className="cx-panel">
              <p className="cx-label">Cabinet {rk.id}</p>
              {rk.tenant ? (
                <>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
                    <dt className="text-slate-400">Tenant</dt><dd className="text-right font-semibold">{rk.tenant}</dd>
                    <dt className="text-slate-400">SLA</dt><dd className="text-right font-semibold">{rk.sla}</dd>
                    <dt className="text-slate-400">Power</dt><dd className="text-right font-semibold">{rk.reserved ? "Reserved" : `${Math.round(rk.used * g)} / ${rk.budget} kW`}</dd>
                    <dt className="text-slate-400">Inlet</dt><dd className="text-right font-semibold">{rk.inlet} °C</dd>
                    <dt className="text-slate-400">Space</dt><dd className="text-right font-semibold">{rk.uUsed} / {U_TOTAL} U</dd>
                    <dt className="text-slate-400">Weight</dt><dd className="text-right font-semibold">{rk.weight} / {TILE_KG} kg</dd>
                    <dt className="text-slate-400">Ports free</dt><dd className="text-right font-semibold">{rk.copperFree} Cu · {rk.fibreFree} fibre</dd>
                    <dt className="text-slate-400">Feeds</dt><dd className="text-right font-semibold">{rk.feed === "AB" ? "A + B (2N)" : "B only"}</dd>
                    <dt className="text-slate-400">₹ if it drops</dt><dd className="text-right font-semibold text-amber-200">₹{rk.exposureLakh} lakh</dd>
                  </dl>
                  {failed && (
                    <p className={`mt-2 rounded-md px-2.5 py-1.5 text-xs ${rk.feed === "B" ? "bg-red-500/15 text-red-200" : "bg-amber-400/10 text-amber-200"}`}>
                      {rk.feed === "B" ? "Loses power if UPS-2 fails. Move to dual feed first." : "Stays up on the A feed but loses backup."}
                    </p>
                  )}
                  {rk.devices.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Rack elevation</p>
                      <Elevation r={rk} />
                      <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-400">
                        {Object.entries(DEV_COLOR).map(([kk, c]) => <span key={kk} className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm" style={{ background: c }} /> {kk.toUpperCase() === "PDU" ? "PDU" : kk[0].toUpperCase() + kk.slice(1)}</span>)}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-300">Empty position · {rk.budget} kW budget · 42 U free · 48 copper and 24 fibre ports ready.</p>
              )}
            </div>
          )}

          <div className="cx-panel">
            <p className="cx-label mb-3">Hall 3 at a glance</p>
            <div className="mb-3">
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Power used</span><span className="font-semibold">{k.it} / {k.budget} kW</span></div>
              <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-eaiq-cyan" style={{ width: `${Math.min(100, (k.it / k.budget) * 100)}%` }} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              {[[k.near, "near budget"], [k.hot, "hot spots"], [k.empty, "empty"], [k.single, "single-feed"]].map(([v, l]) => (
                <div key={l as string} className="rounded-lg bg-white/[0.04] py-2"><p className="text-lg font-black">{v}</p><p className="text-[0.65rem] text-slate-400">{l}</p></div>
              ))}
            </div>
          </div>

          <div className="cx-panel space-y-3">
            <p className="cx-label">Facility health</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ["PUE", k.pue.toFixed(2)],
                ["WUE", "1.42 L/kWh"],
                ["CUE", "0.94"],
              ].map(([a, b]) => (
                <div key={a} className="rounded-lg bg-white/[0.04] py-2"><p className="text-[10px] text-slate-400">{a}</p><p className="text-sm font-black">{b}</p></div>
              ))}
            </div>
            <div><Spark data={series(k.pue, 0.025)} /><p className="text-[10px] text-slate-500">PUE · last 24 h</p></div>
            <Bar label="IT power" used={k.it} total={k.design} unit="kW" />
            <Bar label="Cooling" used={Math.round(k.it * 1.05)} total={k.coolCap} unit="kW" />
            <Bar label="Space" used={k.uUsed} total={k.uTotal} unit="U" />
            <p className="text-[11px] text-amber-200">{k.stranded} kW stranded: power is free but racks are out of space.</p>
          </div>

          <div className="cx-panel">
            <p className="cx-label mb-2">Thermal</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["RCI-HI", `${k.rciHi}%`], ["RTI", "96%"], ["Hot spots", String(k.hot)]].map(([a, b]) => (
                <div key={a} className="rounded-lg bg-white/[0.04] py-2"><p className="text-[10px] text-slate-400">{a}</p><p className="text-sm font-black">{b}</p></div>
              ))}
            </div>
          </div>

          <div className="cx-panel space-y-2 text-[12px]">
            <p className="cx-label">Resilience</p>
            {[
              ["UPS", failed ? "N · UPS-2 down" : "2N", failed],
              ["Chillers", "N+1", false],
              ["Generators", "N+1", false],
            ].map(([a, b, bad]) => (
              <div key={a as string} className="flex items-center justify-between"><span className="text-slate-400">{a}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${bad ? "bg-red-500/20 text-red-200" : "bg-emerald-500/15 text-emerald-200"}`}>{b}</span></div>
            ))}
            <div className="flex justify-between"><span className="text-slate-400">Generator fuel</span><span className="font-semibold">38 h autonomy</span></div>
            <div className="flex justify-between"><span className="text-slate-400">UPS-2 battery runtime</span><span className="font-semibold text-amber-200">7.6 min</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Single-feed racks</span><span className="font-semibold">{k.single}</span></div>
          </div>

          <div className="cx-panel space-y-2 text-[12px]">
            <p className="cx-label flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5" /> Business impact</p>
            <div className="flex justify-between"><span className="text-slate-400">₹ at risk now</span><span className="font-semibold text-amber-200">{failed ? `₹${Math.round(k.exposure)} lakh` : `₹${Math.round(PRO_RACKS.reduce((a, x) => a + x.exposureLakh, 0)).toLocaleString("en-IN")} lakh across 4 tenants`}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Days until power full</span><span className="font-semibold">{k.daysFull} days</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Energy cost today</span><span className="font-semibold">₹{k.energy.toLocaleString("en-IN")}k</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Carbon today</span><span className="font-semibold">{k.carbon} tCO₂e</span></div>
            <p className="pt-1 text-[10px] text-slate-500">Engines compute every figure; Gemini explains it. A person approves any action.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
