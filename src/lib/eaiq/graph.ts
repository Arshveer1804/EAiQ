/** Illustrative miniature of a facility power chain, shared by the platform and switchover demos. */

export interface GNode {
  id: string;
  label: string;
  col: number;
  row: number;
  kind: "Grid feed" | "UPS" | "PDU" | "Rack" | "Tenant";
}

export const NODES: GNode[] = [
  { id: "fa", label: "Feed A", col: 0, row: 0, kind: "Grid feed" },
  { id: "fb", label: "Feed B", col: 0, row: 1, kind: "Grid feed" },
  { id: "u1", label: "UPS-1", col: 1, row: 0, kind: "UPS" },
  { id: "u2", label: "UPS-2", col: 1, row: 1, kind: "UPS" },
  { id: "pa", label: "PDU-A1", col: 2, row: 0, kind: "PDU" },
  { id: "pb", label: "PDU-B1", col: 2, row: 1, kind: "PDU" },
  { id: "r12", label: "Rack R12", col: 3, row: 0, kind: "Rack" },
  { id: "r14", label: "Rack R14", col: 3, row: 1, kind: "Rack" },
  { id: "ta", label: "Tenant Alpha", col: 4, row: 0, kind: "Tenant" },
  { id: "tb", label: "Tenant Beta", col: 4, row: 1, kind: "Tenant" },
];

export const EDGES: [string, string][] = [
  ["fa", "u1"], ["fb", "u2"], ["u1", "pa"], ["u2", "pb"],
  ["pa", "r12"], ["pa", "r14"], ["pb", "r14"],
  ["r12", "ta"], ["r14", "ta"], ["r14", "tb"],
];

export type Status = "root" | "lost" | "degraded";

/**
 * What happens if `id` is taken out of service.
 * - lost: every feed is gone, so the component loses power
 * - degraded: lost one of several feeds, still powered but no longer redundant
 */
export function blastRadius(id: string) {
  const status: Record<string, Status> = { [id]: "root" };
  // NODES are ordered by column, so one pass in order resolves every dependency.
  for (const n of [...NODES].sort((a, b) => a.col - b.col)) {
    if (n.id === id) continue;
    const feeds = EDGES.filter(([, b]) => b === n.id).map(([a]) => a);
    if (!feeds.length) continue;
    const gone = feeds.filter((f) => status[f] === "root" || status[f] === "lost").length;
    if (gone === feeds.length) status[n.id] = "lost";
    else if (gone > 0) status[n.id] = "degraded";
  }
  const affected = NODES.filter((n) => n.id !== id && status[n.id]);
  return { status, affected };
}
