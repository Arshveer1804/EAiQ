"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, ArrowLeft, Building2, Cable, Layers, Radio, Thermometer, Wind, Zap, Box, Network, Users, Weight, AlertTriangle } from "lucide-react";
import { DEFAULT_RACK, LAYOUTS, SITE_ORDER, TENANTS, TILE_KG, U_TOTAL, growth, type Device, type Level, type ProOverlay, type ProRack, type SiteId } from "./data";
import type { ProView } from "./TwinPro3D";
import IngestTwin from "./IngestTwin";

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

function Row({ k, v, tone }: { k: string; v: string; tone?: string }) {
  return (
    <div className="flex justify-between gap-3"><dt className="text-slate-400">{k}</dt><dd className={`text-right font-semibold ${tone ?? ""}`}>{v}</dd></div>
  );
}

function Meter({ label, used, total, unit }: { label: string; used: number; total: number; unit: string }) {
  return (
    <div className="mb-4">
      <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">{label}</span><span className="font-semibold">{used} / {total} {unit}</span></div>
      <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-eaiq-cyan" style={{ width: `${Math.min(100, (used / total) * 100)}%` }} /></div>
    </div>
  );
}

function Tiles({ items }: { items: (string | number)[][] }) {
  return (
    <div className="grid grid-cols-2 gap-3 text-center">
      {items.map(([v, l]) => (
        <div key={l as string} className="rounded-lg bg-white/[0.04] py-2.5"><p className="text-xl font-black">{v}</p><p className="text-[0.65rem] text-slate-400">{l}</p></div>
      ))}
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
  const [site, setSite] = useState<SiteId>("mum1");
  const [built, setBuilt] = useState<SiteId[]>(["mum1"]);
  const L = LAYOUTS[site];
  const PRO_RACKS = L.racks;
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

  const rk = PRO_RACKS.find((x) => x.id === sel) ?? PRO_RACKS.find((x) => x.id === DEFAULT_RACK[site])!;
  const s = L.sensors.find((x) => x.id === sensor);

  const k = useMemo(() => {
    const live = PRO_RACKS.filter((x) => x.tenant && !x.reserved);
    const it = Math.round(live.reduce((a, x) => a + x.used * g, 0));
    const design = L.designKw;
    const coolCap = L.coolKw;
    const uUsed = live.reduce((a, x) => a + x.uUsed, 0);
    const uTotal = PRO_RACKS.length * U_TOTAL;
    const hot = live.filter((x) => x.inlet >= 27).length;
    const over = live.reduce((a, x) => a + Math.max(0, x.inlet - 27), 0);
    const rciHi = Math.round((1 - over / (live.length * 5)) * 1000) / 10;
    const pue = +((L.cooling === "liquid" ? 1.14 : L.cooling === "inrow" ? 1.26 : 1.32) + (it / design) * 0.08).toFixed(2);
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
  }, [g, failed, L, PRO_RACKS]);

  const [pop, setPop] = useState<ProOverlay | null>(null);
  const [full, setFull] = useState(false);
  const scrollY = useRef(0);
  useEffect(() => {
    if (!full) {
      const y = scrollY.current;
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: y })));
      return;
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [full]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const insight = useMemo(() => {
    if (!pop) return null;
    const live = PRO_RACKS.filter((x) => x.tenant && !x.reserved);
    const top = (f: (x: ProRack) => number) => [...live].sort((a, b) => f(b) - f(a))[0];
    const n = (f: (x: ProRack) => boolean) => live.filter(f).length;
    switch (pop) {
      case "power": { const r = top((x) => (x.used * g) / x.budget); return { t: "Power vs budget", d: "Each cabinet is coloured by live draw against its contracted kW budget.", stats: [[`${k.it.toLocaleString("en-IN")} kW`, "IT load"], [k.near, "near budget"], [`${k.stranded} kW`, "stranded"]], r, why: `${(r.used * g).toFixed(1)} / ${r.budget} kW` }; }
      case "thermal": { const r = top((x) => x.inlet); return { t: "Inlet heat map", d: "Floor and rack faces are painted from interpolated inlet temperatures.", stats: [[k.hot, "hot spots ≥ 27 °C"], [`${k.rciHi}%`, "RCI-HI"], [`${Math.max(...live.map((x) => x.inlet)).toFixed(1)} °C`, "hottest inlet"]], r, why: `${r.inlet} °C inlet` }; }
      case "airflow": { const r = top((x) => x.inlet); return { t: "Airflow view", d: "Particles trace cold supply rising into racks and hot exhaust returning to cooling.", stats: [[L.cooling === "liquid" ? "CDU loop" : L.cooling === "inrow" ? "In-row" : "CRAH", "cooling"], [`${k.coolCap.toLocaleString("en-IN")} kW`, "cooling capacity"], [k.hot, "recirculation zones"]], r, why: `recirculation · ${r.inlet} °C` }; }
      case "space": { const r = top((x) => x.uUsed); return { t: "Space (U)", d: "Free rack units per cabinet, out of 42U.", stats: [[`${k.uTotal - k.uUsed}U`, "free"], [`${Math.round((k.uUsed / k.uTotal) * 100)}%`, "used"], [k.empty, "empty cabinets"]], r, why: `${r.uUsed}/${U_TOTAL}U used` }; }
      case "weight": { const r = top((x) => x.weight); return { t: "Weight vs floor rating", d: `Cabinet mass against the ${TILE_KG.toLocaleString("en-IN")} kg tile rating.`, stats: [[n((x) => x.weight / TILE_KG >= 0.85), "near floor limit"], [`${Math.round(live.reduce((a, x) => a + x.weight, 0) / 1000)} t`, "total load"], [`${TILE_KG} kg`, "tile rating"]], r, why: `${r.weight} kg` }; }
      case "ports": { const r = top((x) => -(x.copperFree + x.fibreFree)); return { t: "Network ports", d: "Free copper and fibre ports per cabinet.", stats: [[live.reduce((a, x) => a + x.copperFree, 0), "copper free"], [live.reduce((a, x) => a + x.fibreFree, 0), "fibre free"], [n((x) => x.copperFree + x.fibreFree <= 4), "port-tight racks"]], r, why: `${r.copperFree} Cu · ${r.fibreFree} fibre free` }; }
      case "tenant": { const r = top((x) => x.exposureLakh); return { t: "Tenant / SLA", d: "Cabinets coloured by tenant, with SLA tier and ₹ exposure if the rack drops.", stats: [[TENANTS.length, "tenants"], [n((x) => x.sla === "Platinum"), "Platinum racks"], [`₹${Math.round(live.reduce((a, x) => a + x.exposureLakh, 0)).toLocaleString("en-IN")} L`, "exposure"]], r, why: `${r.tenant} · ₹${r.exposureLakh} lakh` }; }
      case "failure": { const r = top((x) => (x.feed === "B" ? x.exposureLakh : -1)); return { t: "UPS-2 failure simulated", d: "The B path goes dark. Single-feed racks lose power; dual-feed racks lose backup.", stats: [[k.single, "racks lose power"], [live.length - k.single, "lose backup"], [`₹${Math.round(k.exposure).toLocaleString("en-IN")} L`, "₹ at risk"]], r, why: `${r.tenant} · single feed` }; }
    }
  }, [pop, PRO_RACKS, g, k, L]);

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
        <div className="flex rounded-full border border-white/15 bg-white/[0.04] p-0.5 text-xs font-semibold">
          {SITE_ORDER.filter((id) => built.includes(id)).map((id) => (
            <button key={id} type="button" onClick={() => { setSite(id); setFocusId(null); setSel(DEFAULT_RACK[id]); setSensor(null); setLevel("hall"); setView("hall"); setNonce((n) => n + 1); }} className={`rounded-full px-3 py-1 ${site === id ? "bg-cyan-400/20 text-white" : "text-slate-300 hover:text-white"}`}>
              {LAYOUTS[id].site}
            </button>
          ))}
        </div>
        <span className="hidden text-xs text-slate-400 md:inline">{L.blurb}</span>
        <div className="ml-auto flex rounded-full border border-white/15 bg-white/[0.04] p-0.5 text-xs font-semibold">
          {([["site", "Site", Building2], ["hall", L.hall, Box]] as const).map(([k2, l, I]) => (
            <button key={k2} type="button" onClick={() => { setLevel(k2); setNonce((n) => n + 1); }} className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${level === k2 ? "bg-cyan-400/20 text-white" : "text-slate-300 hover:text-white"}`}>
              <I className="h-3.5 w-3.5" /> {l}
            </button>
          ))}
        </div>
        <IngestTwin onCreate={(id) => { setBuilt((b) => (b.includes(id) ? b : [...b, id])); setSite(id); setFocusId(null); setSel(DEFAULT_RACK[id]); setSensor(null); setLevel("hall"); setView("hall"); setNonce((n) => n + 1); }} />
        <span className="flex items-center gap-1.5 text-xs text-slate-400"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Twin synced 09:41 IST</span>
      </div>

      <div className="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3">
          {/* overlay bar */}
          {level === "hall" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {OVERLAYS.map((o) => (
                <button key={o.k} type="button" onClick={() => { setOverlay(o.k); setPop(o.k); setFocusId(null); setNonce((n) => n + 1); }} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${overlay === o.k ? "border-cyan-400 bg-cyan-400/20 text-white shadow-[0_0_14px_rgba(34,211,238,0.35)]" : "border-white/15 text-slate-300 hover:bg-white/10"}`}>
                  <o.icon className="h-3.5 w-3.5" /> {o.label}
                </button>
              ))}
              <span className="mx-1 h-5 w-px bg-white/15" />
              <button type="button" onClick={() => setCables((v) => !v)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${cables ? "border-blue-400/60 bg-blue-400/15" : "border-white/15 text-slate-400"}`}><Cable className="h-3.5 w-3.5" /> Cable trays</button>
              <button type="button" onClick={() => setSensorsOn((v) => !v)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${sensorsOn ? "border-lime-400/60 bg-lime-400/15" : "border-white/15 text-slate-400"}`}><Radio className="h-3.5 w-3.5" /> Sensors</button>
            </div>
          )}

          <div className={`${full ? "fixed inset-0 z-[90] h-screen rounded-none" : "relative h-[620px] w-full rounded-2xl"} min-w-0 overflow-hidden border border-cyan-400/20 bg-[#050b1c] shadow-[0_0_60px_rgba(34,211,238,0.08)]`}>
            <TwinPro3D
              layout={L} overlay={overlay} g={g} failed={failed} level={level} view={view} viewNonce={nonce}
              selected={sel} onSelect={setSel} onEnterHall={() => { setLevel("hall"); setNonce((n) => n + 1); }}
              sensors={sensorsOn} cables={cables} sensor={sensor} onSensor={setSensor}
              watch={insight && level === "hall" ? { id: insight.r.id, text: insight.why } : null} focusId={focusId}
            />
            {insight && level === "hall" && (
              <div key={pop} className="absolute left-1/2 top-4 z-10 w-[min(440px,80%)] -translate-x-1/2 animate-[popin_.35s_ease-out] rounded-xl border border-cyan-300/50 bg-[#061428]/90 p-4 shadow-[0_0_40px_rgba(34,211,238,0.35)] backdrop-blur">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-bold"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" /> {insight.t}</p>
                    <p className="mt-0.5 text-[0.7rem] text-slate-300">{insight.d}</p>
                  </div>
                  <button type="button" onClick={() => { setPop(null); setFocusId(null); }} className="text-slate-400 hover:text-white">✕</button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {insight.stats.map(([v, c]) => (
                    <div key={String(c)} className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5">
                      <p className="text-lg font-black leading-tight">{v}</p>
                      <p className="text-[0.65rem] text-slate-400">{c}</p>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => { setSel(insight.r.id); setFocusId(insight.r.id); }} className="mt-3 flex w-full items-center justify-between rounded-lg border border-amber-300/40 bg-amber-400/10 px-3 py-1.5 text-left text-xs hover:bg-amber-400/20">
                  <span><b className="text-amber-200">Watch: {insight.r.id}</b> <span className="text-slate-300">· {insight.why}</span></span>
                  <span className="font-semibold text-amber-200">Focus →</span>
                </button>
              </div>
            )}
            <button type="button" onClick={() => { if (!full) scrollY.current = window.scrollY; setFull((v) => !v); }} className="absolute bottom-12 right-4 z-20 flex items-center gap-1.5 rounded-full border border-cyan-300/60 bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-50 backdrop-blur hover:bg-cyan-400/30">
              {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />} {full ? "Exit full view (Esc)" : "Expand view"}
            </button>
            {/* HUD corners */}
            <div className="pointer-events-none absolute inset-3 rounded-xl border border-cyan-400/10" />
            {level === "hall" && (
              <div className="absolute left-4 top-4 flex flex-col gap-1.5">
                {VIEWS.map((v) => (
                  <button key={v.k} type="button" onClick={() => { setView(v.k); setFocusId(null); setNonce((n) => n + 1); }} className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${view === v.k ? "border-cyan-400/60 bg-cyan-400/15 text-white" : "border-white/10 bg-black/30 text-slate-300 hover:text-white"}`}>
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
              {level === "site" ? `Click ${L.hall} to enter · drag to orbit` : "Drag to orbit · scroll to zoom · click a cabinet or a sensor"}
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

          {/* key stats */}
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            <div className="cx-panel">
              <p className="cx-label mb-3">Efficiency</p>
              <Tiles items={[[k.pue.toFixed(2), "PUE"], [L.cooling === "liquid" ? "0.31" : L.cooling === "inrow" ? "0.88" : "1.42", "WUE · L/kWh"], [L.cooling === "liquid" ? "0.81" : L.cooling === "inrow" ? "0.89" : "0.94", "CUE"], [`${k.carbon}`, "tCO₂e today"]]} />
              <div className="mt-3"><Spark data={series(k.pue, 0.025)} /><p className="text-[0.65rem] text-slate-400">PUE · last 24 h</p></div>
            </div>

            <div className="cx-panel md:row-span-2">
              <p className="cx-label mb-3">Capacity</p>
              <div className="min-w-0 space-y-3">
                <Meter label="IT power" used={k.it} total={k.design} unit="kW" />
                <Meter label="Cooling" used={Math.round(k.it * 1.05)} total={k.coolCap} unit="kW" />
                <Meter label="Space" used={k.uUsed} total={k.uTotal} unit="U" />
              </div>
              <Tiles items={[[k.stranded, "kW stranded"], [k.daysFull, "days to power full"]]} />
            </div>

            <div className="cx-panel">
              <p className="cx-label mb-3">Thermal</p>
              <Tiles items={[[`${k.rciHi}%`, "RCI-HI"], ["96%", "RTI"], [k.hot, "hot spots"], ["27 °C", "inlet limit"]]} />
            </div>

            <div className="cx-panel">
              <p className="cx-label">Resilience</p>
              <dl className="mt-3 space-y-2.5 text-sm">
                <Row k="UPS" v={failed ? "N · UPS-2 down" : "2N"} tone={failed ? "text-red-300" : undefined} />
                <Row k="Chillers" v="N+1" />
                <Row k="Generators" v="N+1" />
                <Row k="Generator fuel" v="38 h" />
                <Row k="UPS-2 battery" v="7.6 min" tone="text-amber-200" />
              </dl>
            </div>

            <div className="cx-panel">
              <p className="cx-label">Business impact</p>
              <dl className="mt-3 space-y-2.5 text-sm">
                <Row k="₹ at risk" v={failed ? `₹${Math.round(k.exposure).toLocaleString("en-IN")} lakh` : `₹${Math.round(PRO_RACKS.reduce((a, x) => a + x.exposureLakh, 0)).toLocaleString("en-IN")} lakh`} />
                <Row k="Tenants" v="4" />
                <Row k="Energy cost today" v={`₹${k.energy.toLocaleString("en-IN")}k`} />
              </dl>
            </div>
          </div>
        </div>

        {/* right rail */}
        <div className="space-y-4">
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
                  <dl className="mt-3 space-y-2.5 text-sm">
                    <Row k="Tenant" v={rk.tenant} />
                    <Row k="SLA" v={rk.sla ?? ""} />
                    <Row k="Power" v={rk.reserved ? "Reserved · install 12 Dec" : `${Math.round(rk.used * g)} / ${rk.budget} kW`} />
                    <Row k="Inlet" v={`${rk.inlet} °C`} />
                    <Row k="Feeds" v={rk.feed === "AB" ? "A + B (2N)" : "B only"} />
                    <Row k="Space" v={`${rk.uUsed} / ${U_TOTAL} U`} />
                    <Row k="Weight" v={`${rk.weight} / ${TILE_KG} kg`} />
                    <Row k="Ports free" v={`${rk.copperFree} Cu · ${rk.fibreFree} fibre`} />
                    <Row k="If it drops" v={`₹${rk.exposureLakh} lakh`} />
                  </dl>
                  {failed && (
                    <p className={`mt-3 rounded-md px-2.5 py-1.5 text-xs ${rk.feed === "B" ? "bg-red-500/15 text-red-200" : "bg-amber-400/10 text-amber-200"}`}>
                      {rk.feed === "B" ? "Loses power if UPS-2 fails — move to dual feed first." : "Stays up on the A feed but loses backup."}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-300">Empty position · {rk.budget} kW budget · cooling design supports it.</p>
              )}
            </div>
          )}

          {level === "hall" && rk.devices.length > 0 && (
            <div className="cx-panel">
              <p className="cx-label mb-3">Rack elevation · {rk.id}</p>
              <Elevation r={rk} />
              <div className="mt-2 flex flex-wrap gap-3 text-[0.65rem] text-slate-400">
                {Object.entries(DEV_COLOR).map(([kk, c]) => <span key={kk} className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm" style={{ background: c }} /> {kk === "pdu" ? "PDU" : kk === "gpu" ? "GPU" : kk[0].toUpperCase() + kk.slice(1)}</span>)}
              </div>
            </div>
          )}

          <div className="cx-panel">
            <p className="cx-label mb-3">{L.hall} at a glance</p>
            <Meter label="Power used" used={k.it} total={k.budget} unit="kW" />
            <Tiles items={[[k.near, "near budget"], [k.hot, "hot spots"], [k.empty, "empty"], [k.single, "single-feed"]]} />
          </div>

        </div>
      </div>
    </div>
  );
}
