"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Edges, Html, Line, OrbitControls } from "@react-three/drei";
import type { Line2, LineSegments2 } from "three-stdlib";
import * as THREE from "three";
import { TILE_KG, U_TOTAL, tenantColor, type Layout, type Level, type ProOverlay, type ProRack } from "./data";

const RACK_W = 0.62;
const RACK_D = 1.1;
const RACK_H = 2.05;

const C = {
  green: new THREE.Color("#10b981"),
  amber: new THREE.Color("#f59e0b"),
  red: new THREE.Color("#ef4444"),
  violet: new THREE.Color("#8b5cf6"),
  cyan: new THREE.Color("#22d3ee"),
  cold: new THREE.Color("#38bdf8"),
  hot: new THREE.Color("#f97316"),
};

const ramp = (v: number) => (v >= 0.85 ? C.red : v >= 0.65 ? C.amber : C.green);

export function proColor(r: ProRack, o: ProOverlay, g: number): THREE.Color | null {
  if (!r.tenant) return null;
  if (r.reserved) return C.violet;
  switch (o) {
    case "power": return ramp((r.used * g) / r.budget);
    case "thermal":
    case "airflow": return ramp((r.inlet - 18) / 10);
    case "space": return ramp(r.uUsed / U_TOTAL);
    case "weight": return ramp(r.weight / TILE_KG);
    case "ports": return ramp(1 - (r.copperFree + r.fibreFree) / 72);
    case "tenant": return new THREE.Color(tenantColor(r.tenant));
    case "failure": return r.feed === "B" ? C.red : C.amber;
  }
}

export function flagged(r: ProRack, o: ProOverlay, g: number): boolean {
  if (!r.tenant || r.reserved) return false;
  switch (o) {
    case "power": return (r.used * g) / r.budget >= 0.85;
    case "thermal":
    case "airflow": return r.inlet >= 26.5;
    case "space": return r.uUsed / U_TOTAL >= 0.8;
    case "weight": return r.weight / TILE_KG >= 0.8;
    case "ports": return r.copperFree + r.fibreFree <= 14;
    case "tenant": return true;
    case "failure": return r.feed === "B";
  }
}

function rowSpans(L: Layout) {
  return L.rows.map((rd) => ({ ...rd, xa: rd.x0 - 0.4, xb: rd.x0 + (rd.count - 1) * rd.pitch + 0.4 }));
}

/* ───────────── rack ───────────── */

function Rack({ r, overlay, g, liquid, selected, hovered, onHover, onSelect, dim }: {
  r: ProRack; overlay: ProOverlay; g: number; liquid: boolean; selected: boolean; hovered: boolean; dim: boolean;
  onHover: (id: string | null) => void; onSelect: (id: string) => void;
}) {
  const color = proColor(r, overlay, g);
  const facing = r.facing;
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const pulse = overlay === "failure" && r.feed === "B" && !!r.tenant && !r.reserved;
  useFrame(({ clock }) => {
    if (!glow.current) return;
    const base = selected || hovered ? 2.4 : 1.3;
    glow.current.emissiveIntensity = pulse ? base + Math.sin(clock.elapsedTime * 6) : base;
  });
  const fill = !color ? 0 : Math.min(1, overlay === "space" ? r.uUsed / U_TOTAL : overlay === "weight" ? r.weight / TILE_KG : overlay === "thermal" || overlay === "airflow" ? (r.inlet - 16) / 14 : (r.used * g) / r.budget || 0.05);
  const events = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(r.id); document.body.style.cursor = "pointer"; },
    onPointerOut: () => { onHover(null); document.body.style.cursor = ""; },
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(r.id); },
  };
  const lift = selected ? 0.1 : hovered ? 0.05 : 0;
  const front = (facing * RACK_D) / 2 + facing * 0.006;
  const rot: [number, number, number] = [0, facing === 1 ? 0 : Math.PI, 0];

  return (
    <group position={[r.x, lift, r.z]} {...events}>
      <mesh position={[0, RACK_H / 2, 0]} castShadow>
        <boxGeometry args={[RACK_W, RACK_H, RACK_D]} />
        <meshStandardMaterial color={color ? (selected ? "#33476f" : "#1c2742") : "#0f172a"} metalness={0.5} roughness={0.4} transparent={!color || dim} opacity={!color ? 0.18 : dim ? 0.28 : 1} />
        <Edges color={selected ? "#ffffff" : dim ? "#1e3a4f" : color ? "#22d3ee" : "#334155"} threshold={15} />
      </mesh>
      {color && !dim && <Extras r={r} overlay={overlay} color={color} />}
      {color && dim && (
        <mesh position={[0, RACK_H + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[RACK_W - 0.06, RACK_D - 0.06]} />
          <meshBasicMaterial color={color} transparent opacity={0.18} />
        </mesh>
      )}
      {color && !dim && (
        <>
          <mesh position={[0, RACK_H / 2, front]} rotation={rot}>
            <planeGeometry args={[RACK_W - 0.08, RACK_H - 0.12]} />
            <meshStandardMaterial color="#0d1528" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[RACK_W / 2 - 0.07, 0.08 + ((RACK_H - 0.2) * fill) / 2, front + facing * 0.004]} rotation={rot}>
            <planeGeometry args={[0.05, Math.max(0.04, (RACK_H - 0.2) * fill)]} />
            <meshStandardMaterial ref={glow} color={color} emissive={color} emissiveIntensity={1.3} toneMapped={false} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[-RACK_W / 2 + 0.13, 0.28 + i * 0.21, front + facing * 0.004]} rotation={rot}>
              <planeGeometry args={[0.2, 0.022]} />
              <meshBasicMaterial color={i % 3 === 0 ? C.cyan : "#1e3a5f"} toneMapped={false} />
            </mesh>
          ))}
          <mesh position={[0, RACK_H + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[RACK_W - 0.06, RACK_D - 0.06]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected || hovered ? 1 : 0.35} transparent opacity={0.8} />
          </mesh>
          {liquid && (
            /* rear-door heat exchanger */
            <mesh position={[0, RACK_H / 2, -front - facing * 0.03]} rotation={rot}>
              <planeGeometry args={[RACK_W - 0.04, RACK_H - 0.08]} />
              <meshBasicMaterial color="#0ea5e9" transparent opacity={0.35} toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
          )}
        </>
      )}
      {(hovered || selected) && (
        <Html position={[0, RACK_H + 0.5, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-cyan-400/30 bg-[#06101f]/95 px-2.5 py-1.5 text-[11px] text-white shadow-[0_0_18px_rgba(34,211,238,0.25)]">
            <b>{r.id}</b> · {r.tenant ?? "Empty"}
            {r.tenant && !r.reserved && <span className="ml-1.5 text-cyan-200">{Math.round(r.used * g)}/{r.budget} kW · {r.inlet} °C</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

/* per-overlay visual on a rack (not dimmed) */
function Extras({ r, overlay, color }: { r: ProRack; overlay: ProOverlay; color: THREE.Color }) {
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => { if (ring.current) ring.current.opacity = 0.55 + Math.sin(clock.elapsedTime * 4) * 0.3; });
  if (overlay === "space") {
    const f = r.uUsed / U_TOTAL;
    return (
      <group position={[RACK_W / 2 + 0.035, 0, 0]}>
        <mesh position={[0, RACK_H / 2, 0]}><boxGeometry args={[0.03, RACK_H, 0.3]} /><meshBasicMaterial color="#0b1a2e" transparent opacity={0.6} /></mesh>
        <mesh position={[0, (RACK_H * f) / 2, 0]}><boxGeometry args={[0.045, RACK_H * f, 0.32]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      </group>
    );
  }
  if (overlay === "weight") {
    const w = r.weight / TILE_KG;
    if (w < 0.65) return null;
    return (
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.62, 0.74, 40]} />
        <meshBasicMaterial ref={ring} color={w >= 0.8 ? "#ef4444" : "#f59e0b"} transparent toneMapped={false} />
      </mesh>
    );
  }
  if (overlay === "ports") {
    const free = r.copperFree + r.fibreFree;
    if (free > 14) return null;
    return (
      <group position={[0, RACK_H + 0.12, 0]}>
        {[-0.16, 0, 0.16].map((x) => (
          <mesh key={x} position={[x, 0, 0]}><sphereGeometry args={[0.055, 12, 12]} /><meshBasicMaterial color={free <= 8 ? "#38bdf8" : "#7dd3fc"} toneMapped={false} /></mesh>
        ))}
      </group>
    );
  }
  if (overlay === "tenant") {
    const h = [RACK_W / 2 + 0.04, RACK_D / 2 + 0.04];
    return <Line points={[[-h[0], 0.03, -h[1]], [h[0], 0.03, -h[1]], [h[0], 0.03, h[1]], [-h[0], 0.03, h[1]], [-h[0], 0.03, -h[1]]]} color={color} lineWidth={2.5} />;
  }
  return null;
}

/* highlighted cabinet: pulsing floor ring, light beam and value tag */
function Beacon({ r, text }: { r: ProRack; text: string }) {
  const ring = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime % 1.6) / 1.6;
    if (ring.current) {
      ring.current.scale.setScalar(0.8 + t * 1.4);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    }
    if (beam.current) beam.current.opacity = 0.22 + Math.sin(clock.elapsedTime * 3) * 0.08;
  });
  return (
    <group position={[r.x, 0, r.z]}>
      <mesh ref={ring} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.8, 48]} />
        <meshBasicMaterial color="#fbbf24" transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.66, 0.72, 48]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>
      <mesh position={[0, RACK_H + 1.3, 0]}>
        <cylinderGeometry args={[0.05, 0.3, 2.6, 24, 1, true]} />
        <meshBasicMaterial ref={beam} color="#fde68a" transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <Html position={[0, RACK_H + 2.75, 0]} center distanceFactor={9} zIndexRange={[30, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-md border border-amber-300/70 bg-[#1a1204]/90 px-2.5 py-1 text-[12px] font-bold text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.5)]">
          ⚠ {r.id} · {text}
        </div>
      </Html>
    </group>
  );
}

/* ───────────── floor, walls, heat map ───────────── */

function heatColor(t: number) {
  const v = Math.max(0, Math.min(1, (t - 18) / 12));
  return `hsla(${(1 - v) * 130}, 95%, 52%,`;
}

function useHeatTexture(L: Layout) {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const [W, D] = L.floor;
    const S = 512;
    const cv = document.createElement("canvas");
    cv.width = S;
    cv.height = Math.round((S * D) / W);
    const ctx = cv.getContext("2d")!;
    const px = (x: number, z: number): [number, number] => [((x + W / 2) / W) * cv.width, ((z + D / 2) / D) * cv.height];
    const unit = cv.width / W;
    ctx.fillStyle = "hsla(140, 85%, 40%, 0.5)";
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (const a of L.aisles) {
      const [x0, y] = px(a.cx - a.len / 2, a.cz);
      const g = ctx.createLinearGradient(0, y - unit * 0.7, 0, y + unit * 0.7);
      g.addColorStop(0, "hsla(190, 95%, 55%, 0)");
      g.addColorStop(0.5, "hsla(190, 95%, 55%, 0.8)");
      g.addColorStop(1, "hsla(190, 95%, 55%, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x0, y - unit * 0.7, a.len * unit, unit * 1.4);
    }
    for (const r of L.racks) {
      if (!r.tenant || r.reserved) continue;
      const [x, y] = px(r.x, r.z - r.facing * 1.0);
      const t = r.inlet + 4 + (r.used / r.budget) * 3;
      const rad = unit * (0.5 + (r.used / r.budget) * 0.45);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `${heatColor(t)} 0.85)`);
      g.addColorStop(1, `${heatColor(t)} 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [L]);
}

function Floor({ L, heat }: { L: Layout; heat: boolean }) {
  const [W, D] = L.floor;
  const tiles = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(W, D, Math.round(W / 0.6), Math.round(D / 0.6))), [W, D]);
  const tex = useHeatTexture(L);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color={L.cooling === "crah" ? "#14244d" : "#1a2236"} metalness={0.2} roughness={0.6} />
      </mesh>
      {heat && tex && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <planeGeometry args={[W, D]} />
          <meshBasicMaterial map={tex} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <lineSegments geometry={tiles} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <lineBasicMaterial color="#22d3ee" transparent opacity={L.cooling === "crah" ? 0.18 : 0.08} />
      </lineSegments>
      {!heat && L.aisles.map((a) => (
        <mesh key={`${a.cx}:${a.cz}`} rotation={[-Math.PI / 2, 0, 0]} position={[a.cx, 0.008, a.cz]}>
          <planeGeometry args={[a.len + 0.3, 1.1]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.14} toneMapped={false} />
        </mesh>
      ))}
      {/* perimeter walls, cut away to waist height */}
      {[[0, -D / 2, W, 0.1], [0, D / 2, W, 0.1], [-W / 2, 0, 0.1, D], [W / 2, 0, 0.1, D]].map(([x, z, w, d]) => (
        <mesh key={`${x}:${z}`} position={[x, 0.6, z]}>
          <boxGeometry args={[w, 1.2, d]} />
          <meshStandardMaterial color="#94a3b8" transparent opacity={0.1} depthWrite={false} />
          <Edges color="#64748b" />
        </mesh>
      ))}
      {L.partitions.map((p) => (
        <mesh key={`${p.x}:${p.z}`} position={[p.x, 1.4, p.z]}>
          <boxGeometry args={[p.w, 2.8, p.d]} />
          <meshStandardMaterial color="#cbd5e1" transparent opacity={0.16} depthWrite={false} />
          <Edges color="#94a3b8" />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────── containment, cooling, UPS ───────────── */

function Containment({ L, glow }: { L: Layout; glow: boolean }) {
  return (
    <group>
      {L.aisles.map((a) => (
        <group key={`${a.cx}:${a.cz}`} position={[a.cx, 0, a.cz]}>
          <mesh position={[0, RACK_H + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[a.len, a.half * 2 - RACK_D + 0.1]} />
            <meshStandardMaterial color="#7dd3fc" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {glow && (
            <mesh position={[0, RACK_H / 2, 0]}>
              <boxGeometry args={[a.len - 0.1, RACK_H, a.half * 2 - RACK_D]} />
              <meshBasicMaterial color="#0ea5e9" transparent opacity={0.07} depthWrite={false} toneMapped={false} />
            </mesh>
          )}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[(s * a.len) / 2, RACK_H / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[a.half * 2 - RACK_D + 0.1, RACK_H]} />
              <meshStandardMaterial color="#7dd3fc" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
              <Edges color="#22d3ee" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Tag({ pos, text, tone = "text-sky-200", bg = "bg-black/55" }: { pos: [number, number, number]; text: string; tone?: string; bg?: string }) {
  return (
    <Html position={pos} center distanceFactor={12} zIndexRange={[10, 0]}>
      <span className={`pointer-events-none whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${bg} ${tone}`}>{text}</span>
    </Html>
  );
}

function Cooling({ L }: { L: Layout }) {
  if (L.cooling === "crah") {
    return (
      <group>
        {L.coolers.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[0.9, 2.2, 1.6]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.45} />
              <Edges color="#94a3b8" />
            </mesh>
            <mesh position={[0.46, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.32, 32]} />
              <meshStandardMaterial color="#1e293b" emissive="#38bdf8" emissiveIntensity={0.4} />
            </mesh>
            {i === 0 && <Tag pos={[0, 2.5, 0]} text="CRAH × 4" />}
          </group>
        ))}
      </group>
    );
  }
  if (L.cooling === "inrow") {
    return (
      <group>
        {L.coolers.map(([x, z], i) => (
          <mesh key={i} position={[x, RACK_H / 2, z]} castShadow>
            <boxGeometry args={[0.32, RACK_H, RACK_D]} />
            <meshStandardMaterial color="#0f766e" metalness={0.4} roughness={0.4} emissive="#14b8a6" emissiveIntensity={0.25} />
            <Edges color="#5eead4" />
          </mesh>
        ))}
        <Tag pos={[L.coolers[0][0], RACK_H + 0.4, L.coolers[0][1]]} text="In-row coolers" tone="text-teal-200" />
      </group>
    );
  }
  // liquid: CDUs at row ends plus supply/return manifolds over every row
  const spans = rowSpans(L);
  return (
    <group>
      {L.coolers.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <boxGeometry args={[0.9, 1.8, 1.0]} />
            <meshStandardMaterial color="#0f766e" metalness={0.5} roughness={0.35} emissive="#14b8a6" emissiveIntensity={0.3} />
            <Edges color="#5eead4" />
          </mesh>
          <mesh position={[0, 2.0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.5, 12]} />
            <meshStandardMaterial color="#38bdf8" />
          </mesh>
        </group>
      ))}
      <Tag pos={[L.coolers[0][0], 2.6, L.coolers[0][1]]} text="CDU · 1.2 MW" tone="text-teal-200" />
      {spans.map((rd) => (
        <group key={rd.label}>
          <FlowLine points={[[rd.xa - 0.9, 2.25, rd.z - 0.18], [rd.xb + 0.9, 2.25, rd.z - 0.18]]} color="#38bdf8" speed={1.1} width={3} />
          <FlowLine points={[[rd.xb + 0.9, 2.35, rd.z + 0.18], [rd.xa - 0.9, 2.35, rd.z + 0.18]]} color="#f43f5e" speed={1.1} width={3} />
        </group>
      ))}
    </group>
  );
}

function Ups({ L, failed }: { L: Layout; failed: boolean }) {
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const down = failed && (i === 2 || i === 3);
        return (
          <mesh key={i} position={[L.upsX + (i - 2) * 1.4, 0.95, L.upsZ]} castShadow>
            <boxGeometry args={[1.2, 1.9, 0.8]} />
            <meshStandardMaterial color={down ? "#7f1d1d" : i < 2 ? "#1e3a8a" : i < 4 ? "#7c2d12" : "#334155"} metalness={0.5} roughness={0.4} emissive={down ? "#ef4444" : "#000000"} emissiveIntensity={down ? 0.6 : 0} />
            <Edges color={down ? "#ef4444" : "#64748b"} />
          </mesh>
        );
      })}
      <Tag pos={[L.upsX - 2.1, 2.25, L.upsZ]} text="UPS-1 · A feed" tone="text-blue-200" />
      <Tag pos={[L.upsX + 0.7, 2.25, L.upsZ]} text={failed ? "UPS-2 · B feed · FAILED" : "UPS-2 · B feed"} tone={failed ? "text-white" : "text-orange-200"} bg={failed ? "bg-red-600/85" : "bg-black/55"} />
    </group>
  );
}

function FlowLine({ points, color, speed, width = 1.4, dashed = true }: { points: [number, number, number][]; color: string; speed: number; width?: number; dashed?: boolean }) {
  const ref = useRef<Line2 | LineSegments2>(null);
  useFrame((_, dt) => {
    if (ref.current && dashed) ref.current.material.dashOffset -= dt * speed;
  });
  return <Line ref={ref} points={points} color={color} lineWidth={width} dashed={dashed} dashSize={0.25} gapSize={0.18} transparent opacity={0.95} toneMapped={false} />;
}

function Overhead({ L, failed, cables, boost = false }: { L: Layout; failed: boolean; cables: boolean; boost?: boolean }) {
  const bw = boost ? 5 : 2.4;
  const [W, D] = L.floor;
  const spans = rowSpans(L);
  const zs = spans.map((s) => s.z);
  const zMin = Math.min(...zs);
  const aX = L.upsX - 2.1;
  const bX = L.upsX + 0.7;
  const bCol = failed ? "#ef4444" : "#fb923c";
  return (
    <group>
      {Array.from({ length: Math.floor(D / 2.8) + 1 }, (_, i) => -D / 2 + 0.4 + i * 2.8).map((z) => (
        <mesh key={`tz${z}`} position={[0, 3.7, z]}>
          <boxGeometry args={[W - 0.6, 0.06, 0.06]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {Array.from({ length: Math.floor(W / 2.7) + 1 }, (_, i) => -W / 2 + 0.4 + i * 2.7).map((x) => (
        <mesh key={`tx${x}`} position={[x, 3.75, 0]}>
          <boxGeometry args={[0.06, 0.06, D - 0.6]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {spans.map((rd) => {
        const len = rd.xb - rd.xa;
        const mid = (rd.xa + rd.xb) / 2;
        return (
          <group key={rd.label}>
            {cables && (
              <>
                {[-0.2, 0.2].map((o) => (
                  <mesh key={o} position={[mid, 2.75, rd.z + o]}>
                    <boxGeometry args={[len, 0.04, 0.03]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
                  </mesh>
                ))}
                {Array.from({ length: Math.round(len / 0.7) + 1 }, (_, i) => (
                  <mesh key={i} position={[rd.xa + (i * len) / Math.round(len / 0.7), 2.73, rd.z]}>
                    <boxGeometry args={[0.03, 0.02, 0.4]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
                  </mesh>
                ))}
                {[-0.12, -0.04, 0.04, 0.12].map((o, i) => (
                  <FlowLine key={o} points={[[rd.xa, 2.78, rd.z + o], [rd.xb, 2.78, rd.z + o]]} color={i % 2 ? "#60a5fa" : "#22d3ee"} speed={0.6 + i * 0.15} width={1.6} />
                ))}
              </>
            )}
            <FlowLine points={[[rd.xa, 2.48, rd.z - 0.32], [rd.xb, 2.48, rd.z - 0.32]]} color="#3b82f6" speed={boost ? 2.6 : 1.4} width={bw} />
            <FlowLine points={[[rd.xa, 2.48, rd.z + 0.32], [rd.xb, 2.48, rd.z + 0.32]]} color={bCol} speed={failed ? 0 : boost ? 2.6 : 1.4} width={bw} dashed={!failed} />
          </group>
        );
      })}
      <FlowLine points={[[aX, 1.9, L.upsZ], [aX, 2.48, L.upsZ], [aX, 2.48, zMin - 0.3]]} color="#3b82f6" speed={boost ? 2.6 : 1.4} width={bw} />
      <FlowLine points={[[bX, 1.9, L.upsZ], [bX, 2.48, L.upsZ], [bX, 2.48, zMin + 0.3]]} color={bCol} speed={failed ? 0 : boost ? 2.6 : 1.4} width={bw} dashed={!failed} />
    </group>
  );
}

/* ───────────── airflow particles ───────────── */

const N = 1500;

function Airflow({ L }: { L: Layout }) {
  const pts = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => {
    const rnd = (k: number) => Math.abs(Math.sin(i * 91.17 + k * 13.3) * 9301.7) % 1;
    const a = L.aisles[Math.floor(rnd(1) * L.aisles.length)];
    const x = a.cx + (rnd(2) - 0.5) * a.len;
    const side = rnd(3) > 0.5 ? 1 : -1;
    const rz = a.cz + side * a.half;
    let temp = 22;
    let best = Infinity;
    for (const r of L.racks) {
      const d = Math.abs(r.x - x) + Math.abs(r.z - rz);
      if (d < best) { best = d; temp = r.tenant && !r.reserved ? r.inlet : 20; }
    }
    return { a, x, side, temp, t: rnd(4), v: 0.05 + rnd(5) * 0.05, j: rnd(6) - 0.5 };
  }), [L]);
  const { pos, col } = useMemo(() => ({ pos: new Float32Array(N * 3), col: new Float32Array(N * 3) }), []);
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const g = pts.current?.geometry;
    if (!g) return;
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      s.t = (s.t + s.v * dt * 2) % 1;
      const t = s.t;
      const { cz, half, returnX } = s.a;
      const hotZ = cz + s.side * (half + RACK_D / 2 + 0.45);
      let x = s.x, y = 0, z = cz;
      if (t < 0.28) { y = (t / 0.28) * 1.5; z = cz + s.j * 0.5; }
      else if (t < 0.45) { const k = (t - 0.28) / 0.17; y = 1.5 - k * 0.3 + s.j * 0.4; z = cz + k * (hotZ - cz); }
      else if (t < 0.72) { const k = (t - 0.45) / 0.27; y = 1.2 + k * 2.0; z = hotZ + s.j * 0.3; }
      else { const k = (t - 0.72) / 0.28; y = 3.2 - k * 0.6; z = hotZ * (1 - k) + (cz + s.j) * k; x = s.x * (1 - k) + returnX * k; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const heatK = t < 0.3 ? 0 : Math.min(1, ((t - 0.3) / 0.2) * ((s.temp - 18) / 10 + 0.4));
      tmp.copy(C.cold).lerp(s.temp >= 27 && t > 0.4 ? C.red : C.hot, heatK);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={pts}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} vertexColors transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
}

function Plumes({ L }: { L: Layout }) {
  return (
    <group>
      {L.racks.filter((r) => r.tenant && !r.reserved && r.inlet >= 25.5).map((r) => {
        const hotk = Math.min(1, (r.inlet - 25) / 4);
        return (
          <mesh key={r.id} position={[r.x, RACK_H + 0.6, r.z - r.facing * 0.75]}>
            <cylinderGeometry args={[0.16, 0.36, 1.3, 20, 1, true]} />
            <meshBasicMaterial color={hotk > 0.6 ? "#ef4444" : "#f59e0b"} transparent opacity={0.16 + hotk * 0.12} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ───────────── sweep, labels, sensors ───────────── */

function Sweep({ nonce, L }: { nonce: number; L: Layout }) {
  const ref = useRef<THREE.Mesh>(null);
  const start = useRef(-1);
  const [W, D] = L.floor;
  useEffect(() => { start.current = -1; }, [nonce]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    if (start.current < 0) start.current = clock.elapsedTime;
    const k = (clock.elapsedTime - start.current) / 1.1;
    m.visible = k < 1;
    m.position.z = -D / 2 + k * D;
  });
  return (
    <mesh ref={ref} position={[0, 1.4, -D / 2]}>
      <boxGeometry args={[W, 2.8, 0.05]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.28} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function RowLabels({ L }: { L: Layout }) {
  return (
    <group>
      {rowSpans(L).map((rd) => (
        <Html key={rd.label} position={[rd.xb + 0.35, 0.25, rd.z]} center distanceFactor={12} zIndexRange={[10, 0]}>
          <span className="pointer-events-none whitespace-nowrap rounded border border-cyan-400/40 bg-[#041222]/80 px-1 py-px text-[8px] font-black tracking-wider text-cyan-200">{rd.label}</span>
        </Html>
      ))}
    </group>
  );
}

function Sensors({ L, active, onPick }: { L: Layout; active: string | null; onPick: (id: string) => void }) {
  return (
    <group>
      {L.sensors.map((s) => (
        <Html key={s.id} position={[s.x, s.y, s.z]} center distanceFactor={10} zIndexRange={[30, 0]}>
          <button
            type="button"
            onClick={() => onPick(s.id)}
            title={`${s.kind} · ${s.id}`}
            className={`flex h-4 w-4 items-center justify-center rounded-full border-2 text-[7px] font-black shadow-[0_0_10px_rgba(132,204,22,0.7)] ${active === s.id ? "border-white bg-lime-400 text-black" : "border-lime-300 bg-lime-500/30 text-lime-100"}`}
          >
            {s.kind[0]}
          </button>
        </Html>
      ))}
    </group>
  );
}

/* ───────────── campus cutaway ───────────── */

function Room({ pos, size, label, color = "#e2e8f0", onClick, glow }: { pos: [number, number]; size: [number, number]; label: string; color?: string; onClick?: () => void; glow?: boolean }) {
  const [hover, setHover] = useState(false);
  const h = 1.4;
  return (
    <group
      position={[pos[0], 0, pos[1]]}
      onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined}
      onPointerOver={onClick ? () => { setHover(true); document.body.style.cursor = "pointer"; } : undefined}
      onPointerOut={onClick ? () => { setHover(false); document.body.style.cursor = ""; } : undefined}
    >
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[size[0], 0.06, size[1]]} />
        <meshStandardMaterial color={glow || hover ? "#12305e" : "#1a2540"} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[size[0], h, size[1]]} />
        <meshStandardMaterial color={color} transparent opacity={hover ? 0.12 : 0.06} depthWrite={false} />
        <Edges color={hover || glow ? "#22d3ee" : "#94a3b8"} />
      </mesh>
      <Html position={[0, h + 0.35, 0]} center distanceFactor={16} zIndexRange={[10, 0]}>
        <span className={`pointer-events-none whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-bold ${glow ? "bg-cyan-500/90 text-black" : "bg-black/60 text-slate-100"}`}>{label}</span>
      </Html>
    </group>
  );
}

function Site({ L, onEnterHall, failed }: { L: Layout; onEnterHall: () => void; failed: boolean }) {
  const [W, D] = L.floor;
  const s = 12 / Math.max(W, D);
  const gens = L.cooling === "liquid" ? 6 : 4;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[30, 22]} />
        <meshStandardMaterial color="#0a1530" />
      </mesh>
      <Room pos={[-3, -1]} size={[W * s, D * s]} label={`${L.hall} · ${L.racks.length} cabinets · click to enter`} onClick={onEnterHall} glow />
      <group position={[-3, 0, -1]} scale={[s, s * 0.5, s]}>
        {L.racks.map((r) => (
          <mesh key={r.id} position={[r.x, 1, r.z]}>
            <boxGeometry args={[RACK_W, 2, RACK_D]} />
            <meshStandardMaterial color={L.cooling === "liquid" ? "#0c2a3a" : "#111a2e"} metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <Room pos={[8.5, -4]} size={[6, 4]} label={L.cooling === "liquid" ? "Generator yard · 6 × 3 MW" : "Generator yard · 4 × 2.5 MW"} />
      {Array.from({ length: gens }, (_, i) => (
        <mesh key={i} position={[8.5 + (i - (gens - 1) / 2) * (gens > 4 ? 0.95 : 1.4), 0.5, -4]} castShadow>
          <boxGeometry args={[0.8, 1, 2.6]} />
          <meshStandardMaterial color="#15803d" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <Room pos={[8.5, 0.5]} size={[6, 4]} label={failed ? "UPS rooms · UPS-2 down" : "UPS rooms · 2N"} color={failed ? "#ef4444" : "#e2e8f0"} />
      {[0, 1].map((u) => Array.from({ length: 6 }, (_, i) => (
        <mesh key={`${u}-${i}`} position={[6.6 + i * 0.75, 0.45, -0.4 + u * 1.8]}>
          <boxGeometry args={[0.55, 0.9, 1.1]} />
          <meshStandardMaterial color={failed && u === 1 ? "#b91c1c" : "#475569"} emissive={failed && u === 1 ? "#ef4444" : "#000000"} emissiveIntensity={0.5} />
        </mesh>
      )))}
      <Room pos={[8.5, 5]} size={[6, 4]} label="MV switchgear · 33 kV" />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[6.4 + i * 1.05, 0.55, 5]}>
          <boxGeometry args={[0.8, 1.1, 0.7]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <Room pos={[-3, 6.8]} size={[12, 3]} label="NOC · EAiQ live" />
      <group position={[8.5, 3.2, -1.7]}>
        <mesh>
          <boxGeometry args={[6.4, 0.12, 8.6]} />
          <meshStandardMaterial color="#334155" transparent opacity={0.85} />
          <Edges color="#64748b" />
        </mesh>
        {[-2.2, 0, 2.2].map((z) => (
          <group key={z} position={[0, 0.5, z]}>
            <mesh>
              <boxGeometry args={[5, 0.9, 1.6]} />
              <meshStandardMaterial color={L.cooling === "liquid" ? "#99f6e4" : "#e2e8f0"} metalness={0.3} roughness={0.4} />
            </mesh>
            {[-1.8, -0.6, 0.6, 1.8].map((x) => (
              <mesh key={x} position={[x, 0.46, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.45, 24]} />
                <meshStandardMaterial color="#1e293b" emissive="#38bdf8" emissiveIntensity={0.35} />
              </mesh>
            ))}
          </group>
        ))}
        <Html position={[0, 1.6, 0]} center distanceFactor={16} zIndexRange={[10, 0]}>
          <span className="pointer-events-none whitespace-nowrap rounded bg-black/60 px-2 py-0.5 text-[10px] font-bold text-sky-200">
            {L.cooling === "liquid" ? "Dry coolers · 3 × 2.4 MW" : "Chiller deck · 3 × 1.8 MW"}
          </span>
        </Html>
      </group>
    </group>
  );
}

/* ───────────── camera ───────────── */

export type ProView = "hall" | "top" | "aisle";

function cams(L: Layout) {
  const [W, D] = L.floor;
  const m = Math.max(W, D);
  const a = L.aisles[0];
  return {
    hall: { pos: new THREE.Vector3(m * 0.72, m * 0.62, m * 0.86), look: new THREE.Vector3(0, 0.8, 0.3) },
    top: { pos: new THREE.Vector3(0.01, m * 1.2, 0.01), look: new THREE.Vector3(0, 0, 0) },
    aisle: { pos: new THREE.Vector3(a.cx - a.len / 2 - 2.5, 1.9, a.cz), look: new THREE.Vector3(a.cx + 1.5, 1.2, a.cz) },
    site: { pos: new THREE.Vector3(18, 17, 20), look: new THREE.Vector3(1.5, 0, 0.5) },
  };
}

function Rig({ L, k, nonce, focus }: { L: Layout; k: "hall" | "top" | "aisle" | "site"; nonce: string; focus: ProRack | null }) {
  const settled = useRef(false);
  const last = useRef("");
  const C2 = useMemo(() => cams(L), [L]);
  useFrame(({ camera, controls }) => {
    if (last.current !== nonce) { settled.current = false; last.current = nonce; }
    if (settled.current) return;
    const c = focus ? { pos: new THREE.Vector3(focus.x + 3.2, 3.4, focus.z + 4.2), look: new THREE.Vector3(focus.x, 1, focus.z) } : C2[k];
    camera.position.lerp(c.pos, 0.07);
    const ctl = controls as unknown as { target?: THREE.Vector3; update?: () => void } | null;
    if (ctl?.target) { ctl.target.lerp(c.look, 0.1); ctl.update?.(); } else camera.lookAt(c.look);
    if (camera.position.distanceTo(c.pos) < 0.03) settled.current = true;
  });
  return null;
}

/* ───────────── root ───────────── */

export function TwinPro3D({
  layout: L, overlay, g, failed, level, view, viewNonce, selected, onSelect, onEnterHall, sensors, cables, sensor, onSensor, watch, focusId,
}: {
  layout: Layout; overlay: ProOverlay; g: number; failed: boolean; level: Level; view: ProView; viewNonce: number;
  selected: string; onSelect: (id: string) => void; onEnterHall: () => void;
  sensors: boolean; cables: boolean; sensor: string | null; onSensor: (id: string) => void;
  watch: { id: string; text: string } | null; focusId: string | null;
}) {
  const spot = watch && overlay !== "tenant" && L.racks.some((r) => flagged(r, overlay, g));
  const watchRack = watch ? L.racks.find((r) => r.id === watch.id) ?? null : null;
  const focusRack = focusId ? L.racks.find((r) => r.id === focusId) ?? null : null;
  const [hover, setHover] = useState<string | null>(null);
  const heat = overlay === "thermal" || overlay === "airflow";
  const camKey = level === "site" ? "site" : view;
  const start = cams(L).hall.pos.toArray();
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: start, fov: 36 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
      <color attach="background" args={["#050b1c"]} />
      <fog attach="fog" args={["#050b1c", 30, 60]} />
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#7dd3fc", "#0b1222", 0.6]} />
      <directionalLight position={[8, 14, 6]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[0, 4.5, 0]} intensity={20} color="#38bdf8" distance={16} />
      {level === "site" ? (
        <Site L={L} onEnterHall={onEnterHall} failed={failed} />
      ) : (
        <>
          <Floor L={L} heat={heat} />
          <Containment L={L} glow={heat} />
          <Cooling L={L} />
          <Ups L={L} failed={failed} />
          <Overhead L={L} failed={failed} cables={cables} boost={!!watch && overlay === "power"} />
          <RowLabels L={L} />
          {L.racks.map((r) => (
            <Rack key={r.id} r={r} overlay={overlay} g={g} liquid={L.cooling === "liquid"} selected={r.id === selected} hovered={r.id === hover} onHover={setHover} onSelect={onSelect} dim={!!spot && !flagged(r, overlay, g) && r.id !== watch?.id && r.id !== selected} />
          ))}
          {watchRack && <Beacon r={watchRack} text={watch!.text} />}
          {overlay === "airflow" && <Airflow L={L} />}
          {heat && <Plumes L={L} />}
          {sensors && <Sensors L={L} active={sensor} onPick={onSensor} />}
          <Sweep nonce={viewNonce} L={L} />
          <ContactShadows position={[0, 0.012, 0]} opacity={0.45} scale={Math.max(...L.floor) + 2} blur={2.4} far={4} />
        </>
      )}
      <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={40} maxPolarAngle={Math.PI / 2.1} autoRotate={!hover && level === "site"} autoRotateSpeed={0.3} />
      <Rig L={L} k={camKey} nonce={`${L.id}:${camKey}:${viewNonce}:${focusId ?? ""}`} focus={level === "hall" ? focusRack : null} />
    </Canvas>
  );
}
