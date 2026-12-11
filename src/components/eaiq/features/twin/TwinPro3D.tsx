"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Edges, Html, Line, OrbitControls } from "@react-three/drei";
import type { Line2, LineSegments2 } from "three-stdlib";
import * as THREE from "three";
import { COLS, SENSORS, TILE_KG, U_TOTAL, tenantColor, type Level, type ProOverlay, type ProRack } from "./data";

const RACK_W = 0.62;
const RACK_D = 1.1;
const RACK_H = 2.05;
const PITCH = 0.7;
const ROW_LEN = COLS * PITCH;

const rowZ = (row: number) => Math.floor(row / 2) * 4.2 + (row % 2) * 2.3 - 4.4;
const colX = (c: number) => (c - (COLS - 1) / 2) * PITCH;
/** Cold aisle centre for pair p (rows 2p and 2p+1 face each other across it). */
const coldZ = (p: number) => rowZ(p * 2) + 1.15;

const C = {
  green: new THREE.Color("#10b981"),
  amber: new THREE.Color("#f59e0b"),
  red: new THREE.Color("#ef4444"),
  violet: new THREE.Color("#8b5cf6"),
  cyan: new THREE.Color("#22d3ee"),
  blue: new THREE.Color("#3b82f6"),
  orange: new THREE.Color("#fb923c"),
  cold: new THREE.Color("#38bdf8"),
  hot: new THREE.Color("#f97316"),
};

function ramp(v: number) {
  return v >= 0.85 ? C.red : v >= 0.65 ? C.amber : C.green;
}

export function proColor(r: ProRack, o: ProOverlay, g: number): THREE.Color | null {
  if (!r.tenant) return null;
  if (r.reserved) return C.violet;
  switch (o) {
    case "power":
      return ramp((r.used * g) / r.budget);
    case "thermal":
    case "airflow":
      return ramp((r.inlet - 18) / 10);
    case "space":
      return ramp(r.uUsed / U_TOTAL);
    case "weight":
      return ramp(r.weight / TILE_KG);
    case "ports":
      return ramp(1 - (r.copperFree + r.fibreFree) / 72);
    case "tenant":
      return new THREE.Color(tenantColor(r.tenant));
    case "failure":
      return r.feed === "B" ? C.red : C.amber;
  }
}

/* ───────────── rack ───────────── */

function Rack({
  r, overlay, g, selected, hovered, onHover, onSelect,
}: {
  r: ProRack; overlay: ProOverlay; g: number; selected: boolean; hovered: boolean;
  onHover: (id: string | null) => void; onSelect: (id: string) => void;
}) {
  const color = proColor(r, overlay, g);
  const facing = r.row % 2 === 0 ? 1 : -1;
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const pulse = overlay === "failure" && r.feed === "B" && !!r.tenant && !r.reserved;
  useFrame(({ clock }) => {
    if (!glow.current) return;
    const base = selected || hovered ? 2.4 : 1.3;
    glow.current.emissiveIntensity = pulse ? base + Math.sin(clock.elapsedTime * 6) * 1 : base;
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
    <group position={[colX(r.col), lift, rowZ(r.row)]} {...events}>
      <mesh position={[0, RACK_H / 2, 0]} castShadow>
        <boxGeometry args={[RACK_W, RACK_H, RACK_D]} />
        <meshStandardMaterial color={color ? (selected ? "#33476f" : "#1c2742") : "#0f172a"} metalness={0.6} roughness={0.35} transparent={!color} opacity={color ? 1 : 0.18} />
        <Edges color={selected ? "#ffffff" : color ? "#22d3ee" : "#334155"} threshold={15} />
      </mesh>
      {color && (
        <>
          <mesh position={[0, RACK_H / 2, front]} rotation={rot}>
            <planeGeometry args={[RACK_W - 0.08, RACK_H - 0.12]} />
            <meshStandardMaterial color="#0d1528" metalness={0.5} roughness={0.5} />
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

/* ───────────── floor + heat map ───────────── */

function heatColor(t: number) {
  // 18 °C → green, 24 °C → yellow, 30 °C → red
  const v = Math.max(0, Math.min(1, (t - 18) / 12));
  const h = (1 - v) * 0.36; // hue 0.36 (green) → 0 (red)
  return `hsla(${h * 360}, 95%, 52%,`;
}

function useHeatTexture(racks: ProRack[]) {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const S = 512;
    const cv = document.createElement("canvas");
    cv.width = S;
    cv.height = S;
    const ctx = cv.getContext("2d")!;
    const toPx = (x: number, z: number): [number, number] => [((x + 7) / 14) * S, ((z + 7) / 14) * S];
    ctx.fillStyle = "hsla(140, 85%, 40%, 0.55)";
    ctx.fillRect(0, 0, S, S);
    // cold aisles run cool
    for (let p = 0; p < 3; p++) {
      const [, y] = toPx(0, coldZ(p));
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 40);
      g.addColorStop(0, "hsla(190, 95%, 55%, 0)");
      g.addColorStop(0.5, "hsla(190, 95%, 55%, 0.75)");
      g.addColorStop(1, "hsla(190, 95%, 55%, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 40, S, 80);
    }
    // each rack bleeds heat out of its back into the hot aisle
    for (const r of racks) {
      if (!r.tenant || r.reserved) continue;
      const back = r.row % 2 === 0 ? -1 : 1;
      const [x, y] = toPx(colX(r.col), rowZ(r.row) + back * 1.0);
      const t = r.inlet + 4 + (r.used / r.budget) * 3;
      const rad = 26 + (r.used / r.budget) * 22;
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
  }, [racks]);
}

function Floor({ racks, heat }: { racks: ProRack[]; heat: boolean }) {
  const tiles = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(14, 14, 23, 23)), []);
  const tex = useHeatTexture(racks);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#0b1734" metalness={0.65} roughness={0.25} />
      </mesh>
      {heat && tex && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <planeGeometry args={[14, 14]} />
          <meshBasicMaterial map={tex} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <lineSegments geometry={tiles} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <lineBasicMaterial color="#22d3ee" transparent opacity={heat ? 0.25 : 0.14} />
      </lineSegments>
      {!heat && [0, 1, 2].map((p) => (
        <mesh key={p} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, coldZ(p)]}>
          <planeGeometry args={[ROW_LEN + 0.3, 1.1]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.14} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────── containment, plant, overhead ───────────── */

function Containment({ glow }: { glow: boolean }) {
  return (
    <group>
      {[0, 1, 2].map((p) => (
        <group key={p} position={[0, 0, coldZ(p)]}>
          <mesh position={[0, RACK_H + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[ROW_LEN, 1.2]} />
            <meshStandardMaterial color="#7dd3fc" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {glow && (
            <mesh position={[0, RACK_H / 2, 0]}>
              <boxGeometry args={[ROW_LEN - 0.1, RACK_H, 1.1]} />
              <meshBasicMaterial color="#0ea5e9" transparent opacity={0.07} depthWrite={false} toneMapped={false} />
            </mesh>
          )}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[(s * ROW_LEN) / 2, RACK_H / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[1.2, RACK_H]} />
              <meshStandardMaterial color="#7dd3fc" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
              <Edges color="#22d3ee" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Plant({ failed }: { failed: boolean }) {
  return (
    <group>
      {[-4.6, -1.6, 1.4, 4.4].map((z) => (
        <group key={z} position={[-5.7, 0, z]}>
          <mesh position={[0, 1.1, 0]} castShadow>
            <boxGeometry args={[0.9, 2.2, 1.6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.45} />
            <Edges color="#94a3b8" />
          </mesh>
          <mesh position={[0.46, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.32, 32]} />
            <meshStandardMaterial color="#1e293b" emissive="#38bdf8" emissiveIntensity={0.4} />
          </mesh>
          <Html position={[0, 2.5, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
            <span className="pointer-events-none rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-sky-200">CRAH</span>
          </Html>
        </group>
      ))}
      {[-3, -1.6, -0.2, 1.2, 2.6].map((x, i) => {
        const down = failed && i >= 2 && i <= 3;
        return (
          <mesh key={x} position={[x, 0.95, 6.1]} castShadow>
            <boxGeometry args={[1.2, 1.9, 0.8]} />
            <meshStandardMaterial color={down ? "#7f1d1d" : i < 2 ? "#1e3a8a" : i < 4 ? "#7c2d12" : "#334155"} metalness={0.6} roughness={0.35} emissive={down ? "#ef4444" : "#000000"} emissiveIntensity={down ? 0.6 : 0} />
            <Edges color={down ? "#ef4444" : "#64748b"} />
          </mesh>
        );
      })}
      <Html position={[-2.3, 2.3, 6.1]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <span className="pointer-events-none rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-blue-200">UPS-1 · A feed</span>
      </Html>
      <Html position={[0.5, 2.3, 6.1]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <span className={`pointer-events-none rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${failed ? "bg-red-600/80 text-white" : "bg-black/50 text-orange-200"}`}>UPS-2 · B feed{failed ? " · FAILED" : ""}</span>
      </Html>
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

function Overhead({ failed, cables }: { failed: boolean; cables: boolean }) {
  const half = ROW_LEN / 2 + 0.2;
  return (
    <group>
      {/* trusswork */}
      {[-5.6, -2.8, 0, 2.8, 5.6].map((z) => (
        <mesh key={z} position={[0, 3.7, z]}>
          <boxGeometry args={[12.5, 0.06, 0.06]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {[-5.4, -2.7, 0, 2.7, 5.4].map((x) => (
        <mesh key={x} position={[x, 3.75, 0]}>
          <boxGeometry args={[0.06, 0.06, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4, 5].map((row) => {
        const z = rowZ(row);
        return (
          <group key={row}>
            {/* ladder tray */}
            {cables && (
              <>
                {[-0.2, 0.2].map((o) => (
                  <mesh key={o} position={[0, 2.75, z + o]}>
                    <boxGeometry args={[half * 2, 0.04, 0.03]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
                  </mesh>
                ))}
                {Array.from({ length: 13 }, (_, i) => (
                  <mesh key={i} position={[-half + (i * half * 2) / 12, 2.73, z]}>
                    <boxGeometry args={[0.03, 0.02, 0.4]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
                  </mesh>
                ))}
                {[-0.12, -0.04, 0.04, 0.12].map((o, i) => (
                  <FlowLine key={o} points={[[-half, 2.78, z + o], [half, 2.78, z + o]]} color={i % 2 ? "#60a5fa" : "#22d3ee"} speed={0.6 + i * 0.15} width={1.6} />
                ))}
              </>
            )}
            {/* power busway A and B */}
            <FlowLine points={[[-half, 2.45, z - 0.3], [half, 2.45, z - 0.3]]} color="#3b82f6" speed={1.4} width={2.4} />
            <FlowLine points={[[-half, 2.45, z + 0.3], [half, 2.45, z + 0.3]]} color={failed ? "#ef4444" : "#fb923c"} speed={failed ? 0 : 1.4} width={2.4} dashed={!failed} />
          </group>
        );
      })}
      {/* risers from the UPS line-up to each busway */}
      <FlowLine points={[[-2.3, 1.9, 6.1], [-2.3, 2.45, 6.1], [-2.3, 2.45, -4.7]]} color="#3b82f6" speed={1.4} width={2.4} />
      <FlowLine points={[[0.5, 1.9, 6.1], [0.5, 2.45, 6.1], [0.5, 2.45, -4.1]]} color={failed ? "#ef4444" : "#fb923c"} speed={failed ? 0 : 1.4} width={2.4} dashed={!failed} />
    </group>
  );
}

/* ───────────── airflow particles ───────────── */

const N = 1500;

function Airflow({ racks }: { racks: ProRack[] }) {
  const pts = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: N }, (_, i) => {
    const r = (k: number) => Math.abs(Math.sin(i * 91.17 + k * 13.3) * 9301.7) % 1;
    return { p: Math.floor(r(1) * 3), x: (r(2) - 0.5) * ROW_LEN, side: r(3) > 0.5 ? 1 : -1, t: r(4), v: 0.05 + r(5) * 0.05, j: r(6) - 0.5 };
  }), []);
  const hot = useMemo(() => {
    const m = new Map<string, number>();
    racks.forEach((r) => m.set(`${r.row}:${r.col}`, r.tenant && !r.reserved ? r.inlet : 20));
    return m;
  }, [racks]);
  const { pos, col } = useMemo(() => ({ pos: new Float32Array(N * 3), col: new Float32Array(N * 3) }), []);
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const g = pts.current?.geometry;
    if (!g) return;
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      s.t = (s.t + s.v * dt * 2) % 1;
      const t = s.t;
      const cz = coldZ(s.p);
      const hotZ = cz + s.side * (1.15 + RACK_D + 0.35);
      const row = s.side === 1 ? s.p * 2 + 1 : s.p * 2;
      const c = Math.max(0, Math.min(COLS - 1, Math.round(s.x / PITCH + (COLS - 1) / 2)));
      const temp = hot.get(`${row}:${c}`) ?? 22;
      let x = s.x, y = 0, z = cz;
      if (t < 0.28) { y = (t / 0.28) * 1.5; z = cz + s.j * 0.6; }
      else if (t < 0.45) { const k = (t - 0.28) / 0.17; y = 1.5 - k * 0.3 + s.j * 0.4; z = cz + s.side * k * (hotZ - cz) * s.side; }
      else if (t < 0.72) { const k = (t - 0.45) / 0.27; y = 1.2 + k * 2.0; z = hotZ + s.j * 0.3; }
      else { const k = (t - 0.72) / 0.28; y = 3.2 - k * 0.4; z = hotZ * (1 - k) + (cz + s.j) * k; x = s.x * (1 - k) - 5.7 * k; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const heatK = t < 0.3 ? 0 : Math.min(1, ((t - 0.3) / 0.2) * ((temp - 18) / 10 + 0.4));
      tmp.copy(C.cold).lerp(temp >= 27 && t > 0.4 ? C.red : C.hot, heatK);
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

function Plumes({ racks }: { racks: ProRack[] }) {
  return (
    <group>
      {racks.filter((r) => r.tenant && !r.reserved && r.inlet >= 25.5).map((r) => {
        const back = r.row % 2 === 0 ? -1 : 1;
        const hotk = Math.min(1, (r.inlet - 25) / 4);
        return (
          <mesh key={r.id} position={[colX(r.col), RACK_H + 0.6, rowZ(r.row) + back * 0.75]}>
            <cylinderGeometry args={[0.16, 0.36, 1.3, 20, 1, true]} />
            <meshBasicMaterial color={hotk > 0.6 ? "#ef4444" : "#f59e0b"} transparent opacity={0.16 + hotk * 0.12} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ───────────── scan sweep, labels, sensors ───────────── */

function Sweep({ nonce }: { nonce: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const start = useRef(-1);
  useEffect(() => { start.current = -1; }, [nonce]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    if (start.current < 0) start.current = clock.elapsedTime;
    const k = (clock.elapsedTime - start.current) / 1.4;
    m.visible = k < 1;
    m.position.z = -7 + k * 14;
  });
  return (
    <mesh ref={ref} position={[0, 1.4, -7]}>
      <boxGeometry args={[14, 2.8, 0.05]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.12} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function RowLabels() {
  return (
    <group>
      {["A", "B", "C", "D", "E", "F"].map((l, i) => (
        <Html key={l} position={[ROW_LEN / 2 + 0.6, 2.2, rowZ(i)]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <span className="pointer-events-none rounded border border-cyan-400/40 bg-cyan-400/10 px-1.5 py-0.5 text-[10px] font-black tracking-widest text-cyan-200">ROW {l}</span>
        </Html>
      ))}
    </group>
  );
}

function Sensors({ active, onPick }: { active: string | null; onPick: (id: string) => void }) {
  return (
    <group>
      {SENSORS.map((s) => (
        <Html key={s.id} position={[s.x, s.y, s.z]} center distanceFactor={10} zIndexRange={[30, 0]}>
          <button
            type="button"
            onClick={() => onPick(s.id)}
            title={`${s.kind} · ${s.id}`}
            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 text-[8px] font-black shadow-[0_0_12px_rgba(132,204,22,0.7)] ${active === s.id ? "border-white bg-lime-400 text-black" : "border-lime-300 bg-lime-500/30 text-lime-100"}`}
          >
            {s.kind[0]}
          </button>
        </Html>
      ))}
    </group>
  );
}

/* ───────────── site cutaway ───────────── */

function Room({ pos, size, label, color = "#e2e8f0", onClick, glow }: { pos: [number, number]; size: [number, number]; label: string; color?: string; onClick?: () => void; glow?: boolean }) {
  const [hover, setHover] = useState(false);
  const h = 1.4;
  return (
    <group position={[pos[0], 0, pos[1]]} onClick={onClick ? (e) => { e.stopPropagation(); onClick(); } : undefined} onPointerOver={onClick ? () => { setHover(true); document.body.style.cursor = "pointer"; } : undefined} onPointerOut={onClick ? () => { setHover(false); document.body.style.cursor = ""; } : undefined}>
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

function Site({ onEnterHall, failed }: { onEnterHall: () => void; failed: boolean }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[30, 22]} />
        <meshStandardMaterial color="#0a1530" />
      </mesh>
      {/* Hall 3 with its racks */}
      <Room pos={[-3, -1]} size={[12, 9]} label="Hall 3 · 72 cabinets · click to enter" onClick={onEnterHall} glow />
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 12 }, (_, c) => (
        <mesh key={`${r}-${c}`} position={[-3 + (c - 5.5) * 0.75, 0.55, -1 + (r - 2.5) * 1.25 + (r % 2 ? 0.15 : -0.15)]} castShadow>
          <boxGeometry args={[0.55, 1.0, 0.8]} />
          <meshStandardMaterial color="#111a2e" metalness={0.6} roughness={0.35} />
        </mesh>
      )))}
      <Room pos={[8.5, -4]} size={[6, 4]} label="Generator yard · 4 × 2.5 MW" />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[6.4 + i * 1.4, 0.5, -4]} castShadow>
          <boxGeometry args={[1, 1, 2.6]} />
          <meshStandardMaterial color="#15803d" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <Room pos={[8.5, 0.5]} size={[6, 4]} label={failed ? "UPS rooms · UPS-2 down" : "UPS rooms · 2N"} color={failed ? "#ef4444" : "#e2e8f0"} />
      {[0, 1].map((u) => Array.from({ length: 6 }, (_, i) => (
        <mesh key={`${u}-${i}`} position={[6.3 + i * 0.75, 0.45, -0.4 + u * 1.8]}>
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
      <Room pos={[-3, 6.5]} size={[12, 3.5]} label="NOC · EAiQ live" />
      {/* chiller deck on the roof of the plant wing */}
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
              <meshStandardMaterial color="#e2e8f0" metalness={0.3} roughness={0.4} />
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
          <span className="pointer-events-none rounded bg-black/60 px-2 py-0.5 text-[10px] font-bold text-sky-200">Chiller deck · 3 × 1.8 MW</span>
        </Html>
      </group>
    </group>
  );
}

/* ───────────── camera ───────────── */

const CAM = {
  hall: { pos: new THREE.Vector3(10.5, 9, 12.5), look: new THREE.Vector3(0, 0.8, 0.5) },
  top: { pos: new THREE.Vector3(0.01, 17, 0.01), look: new THREE.Vector3(0, 0, 0) },
  aisle: { pos: new THREE.Vector3(-7.5, 2.0, coldZ(0)), look: new THREE.Vector3(2, 1.2, coldZ(0)) },
  site: { pos: new THREE.Vector3(18, 17, 20), look: new THREE.Vector3(1.5, 0, 0.5) },
};
export type ProView = "hall" | "top" | "aisle";

function Rig({ k, nonce }: { k: keyof typeof CAM; nonce: string }) {
  const settled = useRef(false);
  const last = useRef("");
  useFrame(({ camera, controls }) => {
    if (last.current !== nonce) { settled.current = false; last.current = nonce; }
    if (settled.current) return;
    const c = CAM[k];
    camera.position.lerp(c.pos, 0.07);
    const ctl = controls as unknown as { target?: THREE.Vector3; update?: () => void } | null;
    if (ctl?.target) { ctl.target.lerp(c.look, 0.1); ctl.update?.(); } else camera.lookAt(c.look);
    if (camera.position.distanceTo(c.pos) < 0.03) settled.current = true;
  });
  return null;
}

/* ───────────── root ───────────── */

export function TwinPro3D({
  racks, overlay, g, failed, level, view, viewNonce, selected, onSelect, onEnterHall, sensors, cables, sensor, onSensor,
}: {
  racks: ProRack[]; overlay: ProOverlay; g: number; failed: boolean; level: Level; view: ProView; viewNonce: number;
  selected: string; onSelect: (id: string) => void; onEnterHall: () => void;
  sensors: boolean; cables: boolean; sensor: string | null; onSensor: (id: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const heat = overlay === "thermal" || overlay === "airflow";
  const camKey = level === "site" ? "site" : view;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: CAM.hall.pos.toArray(), fov: 36 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
      <color attach="background" args={["#050b1c"]} />
      <fog attach="fog" args={["#050b1c", 26, 52]} />
      <ambientLight intensity={0.7} />
      <hemisphereLight args={["#7dd3fc", "#0b1222", 0.55]} />
      <directionalLight position={[8, 14, 6]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[0, 4.5, 0]} intensity={20} color="#38bdf8" distance={14} />
      {level === "site" ? (
        <Site onEnterHall={onEnterHall} failed={failed} />
      ) : (
        <>
          <Floor racks={racks} heat={heat} />
          <Containment glow={heat} />
          <Plant failed={failed} />
          <Overhead failed={failed} cables={cables} />
          <RowLabels />
          {racks.map((r) => (
            <Rack key={r.id} r={r} overlay={overlay} g={g} selected={r.id === selected} hovered={r.id === hover} onHover={setHover} onSelect={onSelect} />
          ))}
          {overlay === "airflow" && <Airflow racks={racks} />}
          {heat && <Plumes racks={racks} />}
          {sensors && <Sensors active={sensor} onPick={onSensor} />}
          <Sweep nonce={viewNonce} />
          <ContactShadows position={[0, 0.012, 0]} opacity={0.45} scale={16} blur={2.4} far={4} />
        </>
      )}
      <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={40} maxPolarAngle={Math.PI / 2.1} autoRotate={!hover && level === "site"} autoRotateSpeed={0.3} />
      <Rig k={camKey} nonce={`${camKey}:${viewNonce}`} />
    </Canvas>
  );
}
