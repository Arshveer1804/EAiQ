import { DOMAINS, EDGE_TYPES, NODE_TYPES, type Domain } from "@/data/eaiqOntology";

export const CANVAS = { w: 1000, h: 800 };

export interface Pos {
  x: number;
  y: number;
  r: number;
}

/** Node radius grows gently with how many rows the type holds. */
export const radius = (rows: number) => 11 + 3.2 * Math.log10(Math.max(rows, 1));

/** Where each domain wants to sit, so the picture reads as clusters. */
const ANCHOR: Record<Domain, [number, number]> = {
  space: [260, 250],
  power: [170, 540],
  ops: [390, 690],
  estate: [660, 330],
  eng: [860, 190],
  cloud: [830, 600],
  gov: [560, 110],
};

let cache: Record<string, Pos> | null = null;

/**
 * Deterministic force layout (same result on the server and in the browser):
 * nodes repel, relationships pull their ends together, and each domain is
 * drawn gently toward its own corner of the canvas.
 */
export function ontologyLayout(): Record<string, Pos> {
  if (cache) return cache;
  const ids = NODE_TYPES.map((n) => n.id);
  const pos: Record<string, Pos> = {};
  NODE_TYPES.forEach((n, i) => {
    const [ax, ay] = ANCHOR[n.domain];
    // a fixed spiral offset instead of random jitter keeps this deterministic
    const a = i * 2.399963;
    pos[n.id] = { x: ax + Math.cos(a) * 40, y: ay + Math.sin(a) * 40, r: radius(n.rows) };
  });

  const links = EDGE_TYPES.filter((e) => e.from !== e.to);
  const ITER = 700;
  for (let it = 0; it < ITER; it++) {
    const alpha = 1 - it / ITER;
    const f: Record<string, [number, number]> = {};
    ids.forEach((id) => (f[id] = [0, 0]));

    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = pos[ids[i]], b = pos[ids[j]];
        let dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const min = a.r + b.r + 34;
        const k = d < min ? 4200 : 3000;
        const push = (k / (d * d)) * 1.0;
        dx /= d; dy /= d;
        f[ids[i]][0] += dx * push; f[ids[i]][1] += dy * push;
        f[ids[j]][0] -= dx * push; f[ids[j]][1] -= dy * push;
      }
    }
    for (const e of links) {
      const a = pos[e.from], b = pos[e.to];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const pull = (d - 140) * 0.010;
      f[e.from][0] += (dx / d) * pull; f[e.from][1] += (dy / d) * pull;
      f[e.to][0] -= (dx / d) * pull; f[e.to][1] -= (dy / d) * pull;
    }
    for (const n of NODE_TYPES) {
      const [ax, ay] = ANCHOR[n.domain];
      f[n.id][0] += (ax - pos[n.id].x) * 0.018;
      f[n.id][1] += (ay - pos[n.id].y) * 0.018;
    }
    for (const id of ids) {
      const p = pos[id];
      p.x += Math.max(-8, Math.min(8, f[id][0])) * (0.4 + alpha);
      p.y += Math.max(-8, Math.min(8, f[id][1])) * (0.4 + alpha);
      p.x = Math.max(p.r + 40, Math.min(CANVAS.w - p.r - 90, p.x));
      p.y = Math.max(p.r + 46, Math.min(CANVAS.h - p.r - 50, p.y));
    }
  }
  cache = pos;
  return pos;
}

export const domainColor = (d: Domain) => DOMAINS[d].color;
