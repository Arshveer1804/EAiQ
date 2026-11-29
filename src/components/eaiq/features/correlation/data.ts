/** One alarm storm in Mumbai-1, 02:14–02:21: the reference scenario every correlation view replays. */

export type Lane = "BMS" | "EPMS" | "Rack sensors" | "Servers" | "Network";

export interface StormNode {
  id: string;
  label: string;
  kind: "root" | "cooling" | "rack" | "server" | "network" | "tenant" | "power";
  incident: "INC-2214" | "INC-2215";
  x: number; // 0–100 layout
  y: number;
  t: number; // seconds after 02:14:00 when it first alarms
  alarms: number;
  feeds: string[];
}

export const STORM_NODES: StormNode[] = [
  { id: "ch2", label: "CH-2 chiller", kind: "root", incident: "INC-2214", x: 8, y: 34, t: 3, alarms: 4, feeds: ["loop2"] },
  { id: "loop2", label: "Chilled water loop 2", kind: "cooling", incident: "INC-2214", x: 26, y: 34, t: 40, alarms: 6, feeds: ["crah5", "crah6"] },
  { id: "crah5", label: "CRAH-5", kind: "cooling", incident: "INC-2214", x: 44, y: 18, t: 72, alarms: 9, feeds: ["rowE", "rowF"] },
  { id: "crah6", label: "CRAH-6", kind: "cooling", incident: "INC-2214", x: 44, y: 50, t: 90, alarms: 9, feeds: ["rowF", "rowG"] },
  { id: "rowE", label: "Rows E · 8 racks", kind: "rack", incident: "INC-2214", x: 62, y: 8, t: 125, alarms: 38, feeds: ["hosts"] },
  { id: "rowF", label: "Row F · 7 racks", kind: "rack", incident: "INC-2214", x: 62, y: 32, t: 132, alarms: 35, feeds: ["hosts", "sw"] },
  { id: "rowG", label: "Row G · 7 racks", kind: "rack", incident: "INC-2214", x: 62, y: 56, t: 140, alarms: 33, feeds: ["hosts"] },
  { id: "hosts", label: "140 hosts throttling", kind: "server", incident: "INC-2214", x: 80, y: 26, t: 202, alarms: 168, feeds: ["alpha", "kappa"] },
  { id: "sw", label: "Switch SW-E4", kind: "network", incident: "INC-2214", x: 80, y: 50, t: 250, alarms: 10, feeds: [] },
  { id: "alpha", label: "Tenant Alpha", kind: "tenant", incident: "INC-2214", x: 95, y: 14, t: 210, alarms: 0, feeds: [] },
  { id: "kappa", label: "Tenant Kappa (BFSI)", kind: "tenant", incident: "INC-2214", x: 95, y: 38, t: 215, alarms: 0, feeds: [] },
  { id: "pdu4b", label: "PDU-4B breaker", kind: "power", incident: "INC-2215", x: 30, y: 92, t: 420, alarms: 3, feeds: ["rowR"] },
  { id: "rowR", label: "Row R · 8 racks", kind: "rack", incident: "INC-2215", x: 62, y: 92, t: 422, alarms: 38, feeds: ["delta"] },
  { id: "delta", label: "Tenant Delta", kind: "tenant", incident: "INC-2215", x: 95, y: 92, t: 425, alarms: 0, feeds: [] },
];

export const STORM_SECONDS = 460;

export const LANE_OF: Record<StormNode["kind"], Lane> = {
  root: "BMS",
  cooling: "BMS",
  rack: "Rack sensors",
  server: "Servers",
  network: "Network",
  tenant: "Servers",
  power: "EPMS",
};

/** Deterministic scatter of individual alarms for the swimlane and 3D views. */
export interface Alarm {
  t: number;
  lane: Lane;
  node: string;
  incident: StormNode["incident"];
}

export const ALARMS: Alarm[] = STORM_NODES.flatMap((n) =>
  Array.from({ length: n.alarms }, (_, i) => {
    const jitter = Math.abs(Math.sin((n.t + 1) * 13.7 + i * 7.3)) % 1;
    return { t: Math.min(STORM_SECONDS - 5, n.t + jitter * (n.kind === "server" ? 150 : 60)), lane: LANE_OF[n.kind], node: n.id, incident: n.incident };
  }),
).sort((a, b) => a.t - b.t);

export const clock = (s: number) => {
  const m = 14 + Math.floor(s / 60);
  return `02:${String(m).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
