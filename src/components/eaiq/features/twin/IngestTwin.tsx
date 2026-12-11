"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileSpreadsheet, FileUp, Layers, Sparkles, Upload, X } from "lucide-react";
import { LAYOUTS, SITE_ORDER, type SiteId } from "./data";

type F = { name: string; size: string; kind: string };

const PACKS: Record<SiteId, { design: F[]; csv: (F & { rows: number; maps: string })[] }> = {
  mum1: {
    design: [
      { name: "MUM1_Hall3_Floorplan_RevC.dwg", size: "18.4 MB", kind: "Floor plan" },
      { name: "MUM1_Hall3_RaisedFloor_Tiles.dxf", size: "6.2 MB", kind: "Raised floor" },
      { name: "MUM1_Electrical_SLD_UPS1-2.pdf", size: "4.9 MB", kind: "Single-line diagram" },
      { name: "MUM1_CRAH_Mechanical_Layout.ifc", size: "22.7 MB", kind: "Mechanical (BIM)" },
    ],
    csv: [
      { name: "mum1_rack_inventory.csv", size: "412 KB", kind: "Racks", rows: 72, maps: "rack_id → Cabinet · row/pos → Position · tenant → Tenant" },
      { name: "mum1_pdu_power_15min.csv", size: "8.1 MB", kind: "Power", rows: 207360, maps: "pdu_kw → Power overlay · feed → A/B path" },
      { name: "mum1_inlet_sensors.csv", size: "5.6 MB", kind: "Thermal", rows: 138240, maps: "inlet_c → Heat map · sensor_xy → Sensor pins" },
      { name: "mum1_asset_register.csv", size: "236 KB", kind: "Assets", rows: 1184, maps: "u_pos/u_height → Rack elevation · kg → Weight" },
    ],
  },
  pun2: {
    design: [
      { name: "PUN2_Halls1-2_GA_Layout.dwg", size: "24.1 MB", kind: "Floor plan" },
      { name: "PUN2_Pod_Containment_Details.pdf", size: "7.3 MB", kind: "Containment" },
      { name: "PUN2_InRow_Cooling_Schedule.ifc", size: "15.8 MB", kind: "Mechanical (BIM)" },
      { name: "PUN2_Busway_Cable_Tray_Routing.rvt", size: "31.2 MB", kind: "Overhead services" },
    ],
    csv: [
      { name: "pun2_rack_inventory.csv", size: "368 KB", kind: "Racks", rows: 64, maps: "rack_id → Cabinet · pod → Pod · tenant → Tenant" },
      { name: "pun2_branch_circuits.csv", size: "6.4 MB", kind: "Power", rows: 184320, maps: "circuit_kw → Power overlay · busway → A/B path" },
      { name: "pun2_inrow_cooler_telemetry.csv", size: "4.2 MB", kind: "Cooling", rows: 92160, maps: "supply/return_c → Airflow · fan_pct → Cooling" },
      { name: "pun2_network_ports.csv", size: "198 KB", kind: "Network", rows: 3072, maps: "port_state → Ports overlay · fibre/copper" },
    ],
  },
  che3: {
    design: [
      { name: "CHE3_AIHall_Layout_GPU.dwg", size: "19.6 MB", kind: "Floor plan" },
      { name: "CHE3_CDU_Liquid_Loop_PID.pdf", size: "9.1 MB", kind: "P&ID (liquid loop)" },
      { name: "CHE3_RearDoor_HX_Spec.pdf", size: "3.4 MB", kind: "Heat exchangers" },
      { name: "CHE3_Structural_FloorLoad.ifc", size: "27.5 MB", kind: "Structural (BIM)" },
    ],
    csv: [
      { name: "che3_gpu_rack_inventory.csv", size: "184 KB", kind: "Racks", rows: 32, maps: "rack_id → Cabinet · gpu_count → Devices · tenant → Tenant" },
      { name: "che3_cdu_flow_temp.csv", size: "7.7 MB", kind: "Liquid cooling", rows: 115200, maps: "flow_lpm/supply_c/return_c → Coolant loop" },
      { name: "che3_rack_power_1min.csv", size: "11.2 MB", kind: "Power", rows: 460800, maps: "rack_kw → Power overlay · feed → A/B path" },
      { name: "che3_leak_vibration.csv", size: "1.9 MB", kind: "Sensors", rows: 46080, maps: "leak/vib → Sensor pins · alarms" },
    ],
  },
};

const VIDEOS: Record<SiteId, string> = { mum1: "/videos/twin/build-1.mp4", pun2: "/videos/twin/build-2.mp4", che3: "/videos/twin/build-3.mp4" };
const STEPS = ["Parsing design geometry", "Extracting rows, racks & aisles", "Mapping CSV columns to twin fields", "Routing power paths A/B", "Building thermal & airflow model", "Placing sensors & validating"];
const BUILD_MS = 8000;
const HOLDS = ["Building twin geometry…", "Creating digital twin…", "Rendering live overlays…"];

const fmt = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

export default function IngestTwin({ onCreate }: { onCreate: (s: SiteId) => void }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"design" | "csv">("design");
  const [pack, setPack] = useState<SiteId>("mum1");
  const [extra, setExtra] = useState<{ design: F[]; csv: F[] }>({ design: [], csv: [] });
  const [building, setBuilding] = useState(false);
  const [pct, setPct] = useState(0);
  const designRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);

  const [playing, setPlaying] = useState(false);
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setPct(100);
    setTimeout(() => { setBuilding(false); setOpen(false); onCreate(pack); }, 500);
  };
  const [hold, setHold] = useState<string | null>(null);
  const nextStop = useRef(2);
  const onTime = (v: HTMLVideoElement) => {
    if (v.currentTime >= nextStop.current && v.currentTime < BUILD_MS / 1000 - 0.5) {
      const i = Math.round(nextStop.current / 2) - 1;
      nextStop.current += 2;
      v.pause();
      setHold(HOLDS[i % HOLDS.length]);
      setTimeout(() => { setHold(null); v.play().catch(finish); }, 1400);
    }
    const lim = Math.min(BUILD_MS / 1000, v.duration || BUILD_MS / 1000);
    const p = Math.min(100, (v.currentTime / lim) * 100);
    setPct(p);
    if (p >= 100) finish();
  };

  const add = (k: "design" | "csv", list: FileList | null) => {
    if (!list) return;
    const fs = Array.from(list).map((f) => ({ name: f.name, size: fmt(f.size), kind: k === "csv" ? "Uploaded data" : "Uploaded design" }));
    setExtra((e) => ({ ...e, [k]: [...e[k], ...fs] }));
  };

  const start = () => { finished.current = false; nextStop.current = 2; setHold(null); setPlaying(false); setPct(0); setBuilding(true); };
  const P = PACKS[pack];
  const step = Math.min(STEPS.length - 1, Math.floor((pct / 100) * STEPS.length));

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setTab("design"); }} className="flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/20">
        <FileUp className="h-3.5 w-3.5" /> Ingest files
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#071226] shadow-2xl">
            {!building ? (
              <>
                <video key={`pre-${pack}`} src={VIDEOS[pack]} preload="auto" muted className="hidden" />
                <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                  <div>
                    <p className="text-lg font-bold">Ingest design files</p>
                    <p className="text-xs text-slate-400">Drawings define the geometry; CSV data maps live values onto every rack, path and sensor.</p>
                  </div>
                  <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
                </div>

                <div className="px-6 pt-4">
                  <p className="mb-2 text-[0.7rem] font-semibold uppercase tracking-wider text-slate-400">Facility package</p>
                  <div className="grid grid-cols-3 gap-2">
                    {SITE_ORDER.map((id) => (
                      <button key={id} type="button" onClick={() => setPack(id)} className={`rounded-xl border px-3 py-2 text-left ${pack === id ? "border-cyan-300/70 bg-cyan-400/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
                        <p className="text-sm font-bold">{LAYOUTS[id].site} · {LAYOUTS[id].hall}</p>
                        <p className="text-[0.65rem] text-slate-400">{LAYOUTS[id].blurb}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-1 px-6 pt-4">
                  {([["design", "Design files", Layers, P.design.length + extra.design.length], ["csv", "Data mapping (CSV)", FileSpreadsheet, P.csv.length + extra.csv.length]] as const).map(([k, l, I, n]) => (
                    <button key={k} type="button" onClick={() => setTab(k)} className={`flex items-center gap-1.5 rounded-t-lg border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? "border-cyan-300 text-white" : "border-transparent text-slate-400 hover:text-white"}`}>
                      <I className="h-4 w-4" /> {l} <span className="rounded-full bg-white/10 px-1.5 text-[0.65rem]">{n}</span>
                    </button>
                  ))}
                </div>

                <div className="max-h-[52vh] overflow-y-auto border-t border-white/10 px-6 py-4">
                  <label
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); add(tab, e.dataTransfer.files); }}
                    className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-cyan-300/40 bg-cyan-400/[0.04] py-5 text-center hover:bg-cyan-400/[0.08]"
                  >
                    <Upload className="h-5 w-5 text-cyan-200" />
                    <span className="text-sm font-semibold">Drop {tab === "design" ? "design files" : "CSV files"} here or browse</span>
                    <span className="text-[0.65rem] text-slate-400">{tab === "design" ? "DWG · DXF · IFC · RVT · PDF — multiple files" : "CSV — racks, power, thermal, assets, ports — multiple files"}</span>
                    <input ref={tab === "design" ? designRef : csvRef} type="file" multiple accept={tab === "design" ? ".dwg,.dxf,.ifc,.rvt,.pdf" : ".csv"} className="hidden" onChange={(e) => { add(tab, e.target.files); e.target.value = ""; }} />
                  </label>

                  <ul className="mt-3 space-y-1.5">
                    {(tab === "design" ? [...P.design, ...extra.design] : [...P.csv, ...extra.csv]).map((f) => (
                      <li key={f.name} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                        {tab === "design" ? <Layers className="h-4 w-4 shrink-0 text-sky-300" /> : <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-300" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{f.name}</p>
                          <p className="truncate text-[0.65rem] text-slate-400">
                            {f.kind} · {f.size}
                            {"rows" in f && ` · ${(f as { rows: number }).rows.toLocaleString("en-IN")} rows`}
                            {"maps" in f && <span className="text-cyan-200"> · {(f as { maps: string }).maps}</span>}
                          </p>
                        </div>
                        <span className="flex shrink-0 items-center gap-1 text-[0.7rem] font-semibold text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Ingested</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 px-6 py-4">
                  <p className="text-xs text-slate-400">{P.design.length + extra.design.length} design files · {P.csv.length + extra.csv.length} data files ready for {LAYOUTS[pack].site}</p>
                  <button type="button" onClick={start} className="flex items-center gap-2 rounded-full bg-cyan-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300">
                    <Sparkles className="h-4 w-4" /> Create Digital twin
                  </button>
                </div>
              </>
            ) : (
              <div className="relative">
                <video key={pack} src={VIDEOS[pack]} autoPlay muted playsInline preload="auto" onPlaying={() => setPlaying(true)} onTimeUpdate={(e) => onTime(e.currentTarget)} onEnded={finish} onError={finish} className="aspect-video w-full bg-black object-cover" />
                {hold && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#071226]/55 backdrop-blur-[2px]">
                    <span className="h-12 w-12 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
                    <p className="text-lg font-bold tracking-wide text-cyan-100">{hold}</p>
                  </div>
                )}
                {!playing && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#071226]">
                    <span className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
                    <p className="text-sm text-cyan-100">Preparing build stream…</p>
                  </div>
                )}
                <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> Live build · {LAYOUTS[pack].site} · {LAYOUTS[pack].hall}
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pb-5 pt-12">
                  <p className="text-lg font-bold">Rendering and building your digital twin…</p>
                  <p className="mt-0.5 text-sm text-cyan-200">{STEPS[step]}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-500 transition-[width] duration-100" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-right text-xs text-slate-300">{Math.round(pct)}%</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
