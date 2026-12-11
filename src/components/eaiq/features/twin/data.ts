/** Mumbai-1 · Hall 3 operational twin. Values are deterministic so the twin is stable between renders. */

export type ProOverlay = "power" | "thermal" | "airflow" | "space" | "weight" | "ports" | "tenant" | "failure";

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

export const ROWS = ["A", "B", "C", "D", "E", "F"];
export const COLS = 12;
export const U_TOTAL = 42;
export const TILE_KG = 1360; // floor rating per cabinet footprint

export const TENANTS: { name: string; sla: ProRack["sla"]; color: string; lakhPerKw: number }[] = [
  { name: "Bharat Financial Network", sla: "Platinum", color: "#38bdf8", lakhPerKw: 2.1 },
  { name: "Setu Payments", sla: "Platinum", color: "#a78bfa", lakhPerKw: 1.8 },
  { name: "Aarav Cloud Services", sla: "Gold", color: "#34d399", lakhPerKw: 1.1 },
  { name: "Nimbus Software", sla: "Silver", color: "#fbbf24", lakhPerKw: 0.7 },
];

function seed(r: number, c: number, k = 0) {
  return Math.abs(Math.sin(r * 12.9898 + c * 78.233 + k * 37.719) * 43758.5453) % 1;
}

function buildDevices(s: number, uUsed: number, gpu: boolean): Device[] {
  const out: Device[] = [{ u: 1, h: 2, kind: "pdu", label: "Rack PDU" }];
  let u = 3;
  out.push({ u: U_TOTAL - 1, h: 2, kind: "network", label: "Top-of-rack switch" });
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

export const PRO_RACKS: ProRack[] = ROWS.flatMap((row, r) =>
  Array.from({ length: COLS }, (_, c) => {
    const s = seed(r + 1, c + 1);
    const empty = s < 0.14;
    const reserved = !empty && s > 0.9;
    const budget = r < 2 ? 20 : r < 4 ? 40 : 60;
    const t = empty ? null : TENANTS[Math.floor(s * 97) % TENANTS.length];
    const used = empty || reserved ? 0 : Math.round(budget * (0.35 + s * 0.62));
    const uUsed = empty ? 0 : reserved ? 0 : Math.min(U_TOTAL - 2, Math.round(12 + s * 30));
    const devices = empty || reserved ? [] : buildDevices(s, uUsed, budget >= 40);
    return {
      id: `${row}${String(c + 1).padStart(2, "0")}`,
      row: r,
      col: c,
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
      devices,
      exposureLakh: t ? Math.round(used * t.lakhPerKw * 10) / 10 : 0,
    };
  }),
);

export const tenantColor = (name: string | null) => TENANTS.find((t) => t.name === name)?.color ?? "#64748b";

/** Load growth for the timeline: day offset from today (−1 = yesterday … +90). */
export function growth(day: number) {
  return 1 + Math.max(0, day) * 0.0021 + Math.sin(day * 2.1) * 0.012;
}

export type Level = "site" | "hall";

export const SENSORS = [
  { id: "T-03", kind: "Temperature", unit: "°C", value: 23.4, x: -2.2, y: 1.6, z: -3.25, base: 23 },
  { id: "H-03", kind: "Humidity", unit: "%RH", value: 46, x: 2.4, y: 1.4, z: -3.25, base: 45 },
  { id: "AF-07", kind: "Airflow", unit: "m/s", value: 2.8, x: 0, y: 0.3, z: 1.0, base: 2.7 },
  { id: "DP-02", kind: "Differential pressure", unit: "Pa", value: 14, x: -3.4, y: 0.2, z: 5.2, base: 13 },
  { id: "WL-01", kind: "Water / leak", unit: "", value: 0, x: -5.0, y: 0.05, z: -2.6, base: 0 },
  { id: "VB-04", kind: "Vibration", unit: "mm/s", value: 1.2, x: 3.4, y: 1.2, z: 2.0, base: 1.1 },
  { id: "DC-12", kind: "Door contact", unit: "", value: 0, x: 4.2, y: 1.0, z: 5.2, base: 0 },
] as const;
