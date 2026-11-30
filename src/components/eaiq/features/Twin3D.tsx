"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type Overlay = "power" | "thermal" | "failure";

export interface TwinRack {
  id: string;
  row: number;
  col: number;
  tenant: string | null;
  used: number;
  budget: number;
  inlet: number;
  reserved: boolean;
  feed: "A" | "B" | "AB";
}

const RACK_W = 0.62;
const RACK_D = 1.1;
const RACK_H = 2.05;
const PITCH = 0.7;
const COLS = 12;

/** Row pairs face each other across a cold aisle; hot aisles sit between pairs. */
function rowZ(row: number) {
  const pair = Math.floor(row / 2);
  const inPair = row % 2;
  return pair * 4.2 + inPair * 2.3 - 4.4;
}
const colX = (c: number) => (c - (COLS - 1) / 2) * PITCH;

const GREEN = new THREE.Color("#10b981");
const AMBER = new THREE.Color("#f59e0b");
const RED = new THREE.Color("#ef4444");
const VIOLET = new THREE.Color("#8b5cf6");
const CYAN = new THREE.Color("#22c7ff");

export function statusColor(r: TwinRack, o: Overlay, failed: boolean) {
  if (!r.tenant) return null;
  if (r.reserved) return VIOLET;
  if (o === "failure") return failed ? (r.feed === "B" ? RED : AMBER) : GREEN;
  const v = o === "power" ? r.used / r.budget : (r.inlet - 18) / 10;
  return v >= 0.85 ? RED : v >= 0.65 ? AMBER : GREEN;
}

function Rack({
  r,
  overlay,
  failed,
  selected,
  hovered,
  onHover,
  onSelect,
}: {
  r: TwinRack;
  overlay: Overlay;
  failed: boolean;
  selected: boolean;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const color = statusColor(r, overlay, failed);
  const facing = r.row % 2 === 0 ? 1 : -1; // fronts face the cold aisle
  const x = colX(r.col);
  const z = rowZ(r.row);
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const pulse = overlay === "failure" && failed && r.feed === "B";

  useFrame(({ clock }) => {
    if (!glow.current || !color) return;
    const base = selected || hovered ? 2.2 : 1.2;
    glow.current.emissiveIntensity = pulse ? base + Math.sin(clock.elapsedTime * 6) * 0.9 : base;
  });

  const lift = selected ? 0.12 : hovered ? 0.06 : 0;
  const fill = color ? Math.min(1, overlay === "thermal" ? (r.inlet - 16) / 14 : r.used / r.budget || 0.05) : 0;

  const events = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(r.id);
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = "";
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelect(r.id);
    },
  };

  if (!color) {
    return (
      <group position={[x, 0, z]} {...events}>
        <mesh position={[0, RACK_H / 2, 0]}>
          <boxGeometry args={[RACK_W, RACK_H, RACK_D]} />
          <meshStandardMaterial color="#1e293b" transparent opacity={selected || hovered ? 0.35 : 0.12} />
        </mesh>
        <lineSegments position={[0, RACK_H / 2, 0]}>
          <edgesGeometry args={[new THREE.BoxGeometry(RACK_W, RACK_H, RACK_D)]} />
          <lineBasicMaterial color={selected ? "#ffffff" : "#475569"} transparent opacity={0.6} />
        </lineSegments>
      </group>
    );
  }

  return (
    <group position={[x, lift, z]} {...events}>
      {/* cabinet body */}
      <RoundedBox args={[RACK_W, RACK_H, RACK_D]} radius={0.03} smoothness={3} position={[0, RACK_H / 2, 0]} castShadow>
        <meshStandardMaterial color={selected ? "#3b4f7a" : "#2a3654"} metalness={0.55} roughness={0.38} />
      </RoundedBox>
      {/* front door: perforated dark panel */}
      <mesh position={[0, RACK_H / 2, (facing * RACK_D) / 2 + facing * 0.004]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
        <planeGeometry args={[RACK_W - 0.08, RACK_H - 0.12]} />
        <meshStandardMaterial color="#131c33" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* load bar: fills to utilisation, glows with status colour */}
      <mesh position={[RACK_W / 2 - 0.07, 0.08 + ((RACK_H - 0.2) * fill) / 2, (facing * RACK_D) / 2 + facing * 0.01]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
        <planeGeometry args={[0.05, Math.max(0.04, (RACK_H - 0.2) * fill)]} />
        <meshStandardMaterial ref={glow} color={color} emissive={color} emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      {/* server LEDs */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-RACK_W / 2 + 0.12, 0.25 + i * 0.2, (facing * RACK_D) / 2 + facing * 0.01]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
          <planeGeometry args={[0.18, 0.025]} />
          <meshBasicMaterial color={i % 3 === 0 ? CYAN : "#1f3a5a"} toneMapped={false} />
        </mesh>
      ))}
      {/* status cap */}
      <mesh position={[0, RACK_H + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RACK_W - 0.06, RACK_D - 0.06]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected || hovered ? 0.9 : 0.25} transparent opacity={0.75} />
      </mesh>
      {/* thermal plume above hot cabinets */}
      {overlay === "thermal" && r.inlet >= 27 && (
        <mesh position={[0, RACK_H + 0.55, 0]}>
          <cylinderGeometry args={[0.18, 0.32, 1, 20, 1, true]} />
          <meshBasicMaterial color={RED} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {(hovered || selected) && (
        <Html position={[0, RACK_H + 0.45, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-white/10 bg-[#0b1530]/95 px-2.5 py-1.5 text-[11px] text-white shadow-xl">
            <b>{r.id}</b> · {r.tenant}
            <span className="ml-1.5 text-slate-300">{r.reserved ? "reserved" : overlay === "thermal" ? `${r.inlet} °C` : `${r.used}/${r.budget} kW`}</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Hall() {
  const tiles = useMemo(() => {
    const g = new THREE.PlaneGeometry(14, 14, 23, 23);
    return new THREE.EdgesGeometry(g);
  }, []);
  return (
    <group>
      {/* raised floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#16224a" metalness={0.3} roughness={0.7} />
      </mesh>
      <lineSegments geometry={tiles} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <lineBasicMaterial color="#22c7ff" transparent opacity={0.16} />
      </lineSegments>
      {/* cold aisles: perforated tiles glowing blue */}
      {[0, 1, 2].map((p) => (
        <mesh key={p} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, rowZ(p * 2) + 1.15]}>
          <planeGeometry args={[COLS * PITCH + 0.3, 1.1]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.12} />
        </mesh>
      ))}
      {/* CRAH units along the wall */}
      {[-4.6, -1.6, 1.4, 4.4].map((z) => (
        <group key={z} position={[-5.6, 0, z]}>
          <RoundedBox args={[0.9, 2.2, 1.6]} radius={0.04} position={[0, 1.1, 0]} castShadow>
            <meshStandardMaterial color="#cbd5e1" metalness={0.3} roughness={0.5} />
          </RoundedBox>
          <mesh position={[0.46, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.32, 32]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
      {/* UPS / PDU line-up */}
      {[-3, -1.6, -0.2, 1.2, 2.6].map((x, i) => (
        <RoundedBox key={x} args={[1.2, 1.9, 0.8]} radius={0.04} position={[x, 0.95, 6]} castShadow>
          <meshStandardMaterial color={i < 2 ? "#1e3a8a" : "#334155"} metalness={0.6} roughness={0.4} />
        </RoundedBox>
      ))}
    </group>
  );
}

const VIEWS = {
  iso: new THREE.Vector3(10.5, 9.5, 12.5),
  top: new THREE.Vector3(0.01, 16, 0.01),
  aisle: new THREE.Vector3(-7.5, 2.2, rowZ(0) + 1.15),
};
export type View = keyof typeof VIEWS;

function CameraRig({ view, nonce }: { view: View; nonce: number }) {
  const target = useRef(VIEWS[view].clone());
  const settled = useRef(false);
  const last = useRef(nonce);
  useFrame(({ camera }) => {
    if (last.current !== nonce) {
      target.current.copy(VIEWS[view]);
      settled.current = false;
      last.current = nonce;
    }
    if (settled.current) return;
    camera.position.lerp(target.current, 0.08);
    camera.lookAt(0, 0.6, 0.5);
    if (camera.position.distanceTo(target.current) < 0.02) settled.current = true;
  });
  return null;
}

export function Twin3D({
  racks,
  overlay,
  failed,
  selected,
  onSelect,
  view,
  viewNonce,
}: {
  racks: TwinRack[];
  overlay: Overlay;
  failed: boolean;
  selected: string;
  onSelect: (id: string) => void;
  view: View;
  viewNonce: number;
}) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: VIEWS.iso.toArray(), fov: 36 }} gl={{ antialias: true, preserveDrawingBuffer: true }}>
      <color attach="background" args={["#070e22"]} />
      <fog attach="fog" args={["#070e22", 22, 40]} />
      <ambientLight intensity={0.75} />
      <hemisphereLight args={["#7dd3fc", "#0b1222", 0.5]} />
      <directionalLight position={[6, 12, 6]} intensity={1.7} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[0, 4, 0]} intensity={18} color="#38bdf8" distance={12} />
      <Hall />
      {racks.map((r) => (
        <Rack key={r.id} r={r} overlay={overlay} failed={failed} selected={r.id === selected} hovered={r.id === hover} onHover={setHover} onSelect={onSelect} />
      ))}
      <ContactShadows position={[0, 0.01, 0]} opacity={0.5} scale={16} blur={2.4} far={4} />
      <OrbitControls makeDefault enablePan={false} minDistance={6} maxDistance={22} maxPolarAngle={Math.PI / 2.15} target={[0, 0.6, 0.5]} autoRotate={!hover} autoRotateSpeed={0.35} />
      <CameraRig view={view} nonce={viewNonce} />
    </Canvas>
  );
}
