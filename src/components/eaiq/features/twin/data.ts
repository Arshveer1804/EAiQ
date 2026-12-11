/** Operational twins for three facilities. Values are deterministic so each twin is stable between renders. */

export type ProOverlay = "power" | "thermal" | "airflow" | "space" | "weight" | "ports" | "tenant" | "failure";
export type SiteId = "mum1" | "pun2" | "che3";
export type Level = "site" | "hall";

export interface Device {
  u: number; // bottom U (1-based)
  h: number; // height in U
  kind: "server" | "storage" | "network" | "pdu" | "gpu";
  label: string;
}

export interface ProRack {
  id: string;
  row: number;
  col: number;
  x: number;
  z: number;
  facing: 1 | -1; // +1: front faces +z
  tenant: string | null;
  sla: "Platinum" | "Gold" | "Silver" | null;
  used: number; // kW
  budget: number; // kW
  inlet: number; // °C
  reserved: boolean;
  feed: "B" | "AB";
  uUsed: number;
  weight: number; // kg
  copperFree: number;
  fibreFree: number;
  devices: Device[];
  exposureLakh: number; // ₹ lakh if the rack drops
}

export interface RowDef { label: string; z: number; facing: 1 | -1; x0: number; count: number; budget: number; pitch: number }
export interface Aisle { cx: number; cz: number; len: number; half: number; returnX: number }
export interface Box { x: number; z: number; w: number; d: number }
export interface Sensor { id: string; kind: string; unit: string; value: number; base: number; x: number; y: number; z: number }

export interface Layout {
  id: SiteId;
  site: string;
  hall: string;
  blurb: string;
  floor: [number, number];
  rows: RowDef[];
  aisles: Aisle[];
  cooling: "crah" | "inrow" | "liquid";
  coolers: [number, number][];
  partitions: Box[];
  upsZ: number;
  upsX: number;
  designKw: number;
  coolKw: number;
  racks: ProRack[];
  sensors: Sensor[];
}

export const U_TOTAL = 42;
export const TILE_KG = 1360; // floor rating per cabinet footprint

export const TENANTS: { name: string; sla: ProRack["sla"]; color: string; lakhPerKw: number }[] = [
  { name: "Tenant Alpha", sla: "Platinum", color: "#38bdf8", lakhPerKw: 2.1 },
  { name: "Tenant Delta", sla: "Gold", color: "#a78bfa", lakhPerKw: 1.8 },
  { name: "Tenant Kappa (BFSI)", sla: "Platinum", color: "#34d399", lakhPerKw: 1.1 },
  { name: "Tenant Beta", sla: "Silver", color: "#fbbf24", lakhPerKw: 0.7 },
];

function seed(r: number, c: number, k = 0) {
  return Math.abs(Math.sin(r * 12.9898 + c * 78.233 + k * 37.719) * 43758.5453) % 1;
}

function buildDevices(s: number, uUsed: number, gpu: boolean): Device[] {
  const out: Device[] = [{ u: 1, h: 2, kind: "pdu", label: "Rack PDU" }, { u: U_TOTAL - 1, h: 2, kind: "network", label: "Top-of-rack switch" }];
  let u = 3;
  let i = 0;
  while (u + 2 <= uUsed && u < U_TOTAL - 3) {
    const pick = seed(u, i, s * 10);
    const kind: Device["kind"] = gpu && pick > 0.45 ? "gpu" : pick > 0.82 ? "storage" : "server";
    const h = kind === "gpu" ? 4 : kind === "storage" ? 3 : pick > 0.5 ? 2 : 1;
    if (u + h > U_TOTAL - 2) break;
    out.push({ u, h, kind, label: kind === "gpu" ? "GPU node" : kind === "storage" ? "Storage array" : `${h}U server` });
    u += h;
    i++;
  }
  return out;
}

function makeRacks(rows: RowDef[], k: number): ProRack[] {
  return rows.flatMap((rd, r) =>
    Array.from({ length: rd.count }, (_, c) => {
      const s = seed(r + 1, c + 1, k);
      const empty = s < 0.14;
      const reserved = !empty && s > 0.9;
      const budget = rd.budget;
      const t = empty ? null : TENANTS[Math.floor(s * 97) % TENANTS.length];
      const used = empty || reserved ? 0 : Math.round(budget * (0.35 + s * 0.62));
      const uUsed = empty || reserved ? 0 : Math.min(U_TOTAL - 2, Math.round(12 + s * 30));
      return {
        id: `${rd.label}${String(c + 1).padStart(2, "0")}`,
        row: r,
        col: c,
        x: rd.x0 + c * rd.pitch,
        z: rd.z,
        facing: rd.facing,
        tenant: t?.name ?? null,
        sla: t?.sla ?? null,
        used,
        budget,
        inlet: empty ? 0 : Math.round((19 + s * 9 + (c > 8 ? 2 : 0)) * 10) / 10,
        reserved,
        feed: (c % 5 === 2 ? "B" : "AB") as ProRack["feed"],
        uUsed,
        weight: empty ? 0 : Math.round(180 + uUsed * 22 + (budget >= 40 ? 260 : 0) * s),
        copperFree: empty ? 48 : Math.max(0, Math.round(48 - uUsed * 1.05)),
        fibreFree: empty ? 24 : Math.max(0, Math.round(24 - uUsed * 0.55 - s * 4)),
        devices: empty || reserved ? [] : buildDevices(s, uUsed, budget >= 40),
        exposureLakh: t ? Math.round(used * t.lakhPerKw * 10) / 10 : 0,
      };
    }),
  );
}

function sensorsFor(aisles: Aisle[], coolers: [number, number][], floor: [number, number]): Sensor[] {
  const a = aisles[0];
  const b = aisles[Math.min(1, aisles.length - 1)];
  const c = coolers[0] ?? [-floor[0] / 2 + 0.8, 0];
  return [
    { id: "T-03", kind: "Temperature", unit: "°C", value: 23.4, base: 23, x: a.cx - a.len / 4, y: 1.6, z: a.cz },
    { id: "H-03", kind: "Humidity", unit: "%RH", value: 46, base: 45, x: a.cx + a.len / 4, y: 1.4, z: a.cz },
    { id: "AF-07", kind: "Airflow", unit: "m/s", value: 2.8, base: 2.7, x: b.cx, y: 0.3, z: b.cz },
    { id: "DP-02", kind: "Differential pressure", unit: "Pa", value: 14, base: 13, x: b.cx - b.len / 3, y: 0.2, z: b.cz },
    { id: "WL-01", kind: "Water / leak", unit: "", value: 0, base: 0, x: c[0] + 0.6, y: 0.05, z: c[1] + 0.6 },
    { id: "VB-04", kind: "Vibration", unit: "mm/s", value: 1.2, base: 1.1, x: c[0], y: 1.2, z: c[1] },
    { id: "DC-12", kind: "Door contact", unit: "", value: 0, base: 0, x: floor[0] / 2 - 0.4, y: 1.0, z: floor[1] / 2 - 0.6 },
  ];
}

function layout(l: Omit<Layout, "racks" | "sensors">, k: number): Layout {
  return { ...l, racks: makeRacks(l.rows, k), sensors: sensorsFor(l.aisles, l.coolers, l.floor) };
}

/* ── Mumbai-1 · Hall 3: classic raised floor, hot/cold aisles, perimeter CRAH ── */
const mRowZ = (r: number) => Math.floor(r / 2) * 4.2 + (r % 2) * 2.3 - 4.4;
const MUM1 = layout({
  id: "mum1",
  site: "Mumbai-1",
  hall: "Hall 3",
  blurb: "Raised floor · cold-aisle containment · perimeter CRAH",
  floor: [14, 14],
  rows: ["A", "B", "C", "D", "E", "F"].map((label, r) => ({ label, z: mRowZ(r), facing: (r % 2 === 0 ? 1 : -1) as 1 | -1, x0: -3.85, count: 12, budget: r < 2 ? 20 : r < 4 ? 40 : 60, pitch: 0.7 })),
  aisles: [0, 1, 2].map((p) => ({ cx: 0, cz: mRowZ(p * 2) + 1.15, len: 8.4, half: 1.15, returnX: -5.7 })),
  cooling: "crah",
  coolers: [[-5.7, -4.6], [-5.7, -1.6], [-5.7, 1.4], [-5.7, 4.4]],
  partitions: [],
  upsZ: 6.1,
  upsX: -0.2,
  designKw: 2100,
  coolKw: 2400,
}, 0);

/* ── Pune-2 · Halls 1–2: two halls, contained pods, in-row cooling ── */
const pRows: RowDef[] = [];
const pAisles: Aisle[] = [];
const pCool: [number, number][] = [];
[-4.2, 4.2].forEach((hx, h) => {
  [-2.6, 2.6].forEach((pz, p) => {
    pRows.push({ label: `${h + 1}${"AC"[p]}`, z: pz - 1.1, facing: 1, x0: hx - 2.45, count: 8, budget: h === 0 ? 20 : 40, pitch: 0.7 });
    pRows.push({ label: `${h + 1}${"BD"[p]}`, z: pz + 1.1, facing: -1, x0: hx - 2.45, count: 8, budget: h === 0 ? 30 : 40, pitch: 0.7 });
    pAisles.push({ cx: hx, cz: pz, len: 5.6, half: 1.1, returnX: hx + 3.4 });
    [-1.1, 1.1].forEach((dz) => { pCool.push([hx - 3.15, pz + dz]); pCool.push([hx + 3.15, pz + dz]); });
  });
});
const PUN2 = layout({
  id: "pun2",
  site: "Pune-2",
  hall: "Halls 1–2",
  blurb: "Slab floor · contained pods · in-row cooling",
  floor: [18, 12],
  rows: pRows,
  aisles: pAisles,
  cooling: "inrow",
  coolers: pCool,
  partitions: [{ x: 0, z: -0.3, w: 0.12, d: 11.4 }],
  upsZ: 5.4,
  upsX: 0,
  designKw: 2400,
  coolKw: 2600,
}, 2);

/* ── Chennai-3 · AI Hall: liquid-cooled GPU rows with CDUs and rear-door heat exchangers ── */
const cRows: RowDef[] = [];
const cAisles: Aisle[] = [];
const cCool: [number, number][] = [];
[-2.4, 2.4].forEach((pz, p) => {
  cRows.push({ label: `G${p * 2 + 1}`, z: pz - 1.0, facing: 1, x0: -2.8, count: 8, budget: 80, pitch: 0.8 });
  cRows.push({ label: `G${p * 2 + 2}`, z: pz + 1.0, facing: -1, x0: -2.8, count: 8, budget: 120, pitch: 0.8 });
  cAisles.push({ cx: 0, cz: pz, len: 6.4, half: 1.0, returnX: 4.6 });
  cCool.push([-4.6, pz - 1.0], [-4.6, pz + 1.0], [4.6, pz - 1.0], [4.6, pz + 1.0]);
});
const CHE3 = layout({
  id: "che3",
  site: "Chennai-3",
  hall: "AI Hall",
  blurb: "Direct-to-chip liquid cooling · CDUs · rear-door heat exchangers",
  floor: [13, 11],
  rows: cRows,
  aisles: cAisles,
  cooling: "liquid",
  coolers: cCool,
  partitions: [],
  upsZ: 4.9,
  upsX: 0,
  designKw: 3600,
  coolKw: 3900,
}, 5);

export const LAYOUTS: Record<SiteId, Layout> = { mum1: MUM1, pun2: PUN2, che3: CHE3 };
export const SITE_ORDER: SiteId[] = ["mum1", "pun2", "che3"];
export const DEFAULT_RACK: Record<SiteId, string> = {
  mum1: "C07",
  pun2: PUN2.racks.find((r) => r.tenant && !r.reserved)!.id,
  che3: CHE3.racks.find((r) => r.tenant && !r.reserved)!.id,
};

export const tenantColor = (name: string | null) => TENANTS.find((t) => t.name === name)?.color ?? "#64748b";

/** Load growth for the timeline: day offset from today (−1 = yesterday … +90). */
export function growth(day: number) {
  return 1 + Math.max(0, day) * 0.0021 + Math.sin(day * 2.1) * 0.012;
}
