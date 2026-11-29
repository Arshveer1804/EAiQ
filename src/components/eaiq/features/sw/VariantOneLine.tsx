"use client";

import { SOURCE_LABEL, STATES, type SwProps } from "./state";

type Seg = { d: string; on: boolean; tone?: "cyan" | "amber" | "red" };

const CYAN = "#22c7ff";
const TONE = { cyan: CYAN, amber: "#fbbf24", red: "#f87171" };

function Wire({ s }: { s: Seg }) {
  const c = TONE[s.tone ?? "cyan"];
  return (
    <g>
      <path d={s.d} fill="none" stroke="#1e2a44" strokeWidth="5" strokeLinecap="round" />
      {s.on && <path d={s.d} fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round" strokeDasharray="8 10" className="eaiq-flow" style={{ filter: `drop-shadow(0 0 4px ${c})` }} />}
    </g>
  );
}

function Breaker({ x, y, closed, label }: { x: number; y: number; closed: boolean; label: string }) {
  return (
    <g>
      <rect x={x - 9} y={y - 9} width="18" height="18" rx="3" fill={closed ? "#0e3a5c" : "#1e293b"} stroke={closed ? CYAN : "#64748b"} strokeWidth="1.5" />
      <line x1={x - 5} y1={y + 5} x2={x + 5} y2={closed ? y - 5 : y - 1} stroke={closed ? CYAN : "#94a3b8"} strokeWidth="2" />
      <text x={x + 14} y={y + 4} fill="#94a3b8" fontSize="10">{label}</text>
    </g>
  );
}

function Node({ x, y, w, label, sub, state }: { x: number; y: number; w: number; label: string; sub?: string; state: "on" | "off" | "warn" | "down" }) {
  const stroke = state === "on" ? CYAN : state === "warn" ? "#fbbf24" : state === "down" ? "#f87171" : "#475569";
  return (
    <g>
      <rect x={x - w / 2} y={y - 20} width={w} height="40" rx="8" fill="#0b1530" stroke={stroke} strokeWidth={state === "off" ? 1 : 1.8} style={state !== "off" ? { filter: `drop-shadow(0 0 6px ${stroke}55)` } : undefined} />
      <text x={x} y={sub ? y - 2 : y + 4} textAnchor="middle" fill={state === "off" ? "#64748b" : "#fff"} fontSize="12" fontWeight="700">{label}</text>
      {sub && <text x={x} y={y + 12} textAnchor="middle" fill={stroke} fontSize="10" fontWeight="600">{sub}</text>}
    </g>
  );
}

export function VariantOneLine(p: SwProps) {
  const st = STATES[p.pid][p.pos];
  const k = p.pos;

  if (p.pid === "feed") {
    const tieClosed = k >= 2;
    const aOpen = k >= 3;
    return (
      <Frame p={p}>
        <svg viewBox="0 0 1000 300" className="w-full">
          <Wire s={{ d: "M 180 60 L 180 140", on: !aOpen }} />
          <Wire s={{ d: "M 820 60 L 820 140", on: true }} />
          <Wire s={{ d: "M 180 160 L 820 160", on: tieClosed, tone: "amber" }} />
          <Wire s={{ d: "M 180 180 L 180 250", on: true }} />
          <Wire s={{ d: "M 820 180 L 820 250", on: true }} />
          <Node x={180} y={40} w={130} label="Utility Feed A" sub={aOpen ? "Incomer open" : "Energised"} state={aOpen ? "off" : "on"} />
          <Node x={820} y={40} w={130} label="Utility Feed B" sub={`TX-2 at ${st.sourceLoad}%`} state={st.sourceLoad > 75 ? "warn" : "on"} />
          <Breaker x={180} y={110} closed={!aOpen} label="Incomer A" />
          <Breaker x={500} y={160} closed={tieClosed} label="Tie breaker" />
          <Node x={180} y={265} w={150} label="Hall 2 · busbar A" state="on" />
          <Node x={820} y={265} w={150} label="Hall 2 · busbar B" state="on" />
        </svg>
      </Frame>
    );
  }

  // UPS-2 to maintenance bypass
  const onUps1 = k >= 2;
  const bypass = k >= 3;
  const ups2Isolated = k >= 4;
  const singleDown = k >= 3 && p.psuOpen;
  return (
    <Frame p={p}>
      <svg viewBox="0 0 1000 340" className="w-full">
        {/* utility to UPS inputs */}
        <Wire s={{ d: "M 500 52 L 500 80 L 250 80 L 250 110", on: true }} />
        <Wire s={{ d: "M 500 80 L 750 80 L 750 110", on: !ups2Isolated }} />
        {/* maintenance bypass around UPS-2 */}
        <Wire s={{ d: "M 750 80 L 900 80 L 900 230 L 750 230", on: bypass, tone: "amber" }} />
        {/* UPS outputs to PDUs */}
        <Wire s={{ d: "M 250 150 L 250 230", on: true }} />
        <Wire s={{ d: "M 750 150 L 750 230", on: !onUps1 }} />
        {/* PDUs to load */}
        <Wire s={{ d: "M 250 250 L 250 280 L 470 280 L 470 300", on: true }} />
        <Wire s={{ d: "M 750 250 L 750 280 L 530 280 L 530 300", on: !onUps1 || bypass, tone: bypass ? "amber" : "cyan" }} />
        <Wire s={{ d: "M 750 280 L 800 280 L 800 300", on: !onUps1 || bypass, tone: singleDown ? "red" : bypass ? "amber" : "cyan" }} />

        <Node x={500} y={32} w={150} label="Transformer TX-1" sub="Mains" state="on" />
        <Node x={250} y={130} w={150} label="UPS-1" sub={`${st.sourceLoad}% load`} state={st.sourceLoad > 85 ? "warn" : "on"} />
        <Node x={750} y={130} w={150} label="UPS-2" sub={ups2Isolated ? "Isolated · safe to work" : onUps1 ? "Load transferred" : "Online"} state={ups2Isolated ? "off" : "on"} />
        <Breaker x={900} y={150} closed={bypass} label="Bypass" />
        <Node x={250} y={240} w={120} label="PDU-3A" state="on" />
        <Node x={750} y={240} w={120} label="PDU-3B" sub={bypass ? "On raw mains" : undefined} state={bypass ? "warn" : onUps1 ? "off" : "on"} />
        <Node x={500} y={318} w={220} label="38 racks · Hall 2" sub={st.racksWithBackup ? "A + B · backed up" : "Single path"} state={st.racksWithBackup ? "on" : "warn"} />
        <Node x={830} y={318} w={150} label="6 single-PSU servers" sub={singleDown ? "Would lose power" : p.psuOpen ? "On PDU-3B" : "Moved to dual feed"} state={singleDown ? "down" : "on"} />
      </svg>
    </Frame>
  );
}

function Frame({ p, children }: { p: SwProps; children: React.ReactNode }) {
  const st = STATES[p.pid][p.pos];
  return (
    <div className="px-6 py-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="cx-label mr-2">Live single-line · {p.live ? "following the switch" : "simulate each step"}</p>
        {[0, ...p.steps.map((_, i) => i + 1)].map((i) => (
          <button key={i} type="button" disabled={p.live} onClick={() => p.setPos(i)} className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold disabled:cursor-default ${p.pos === i ? "border-eaiq-cyan bg-eaiq-cyan/20 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>
            {i === 0 ? "Before" : `After step ${i}`}
          </button>
        ))}
        <span className="ml-auto flex gap-4 text-[11px] text-slate-400">
          <span>{SOURCE_LABEL[p.pid]} <b className={st.sourceLoad > 85 ? "text-amber-300" : "text-white"}>{st.sourceLoad}%</b></span>
          <span>Racks backed up <b className={st.racksWithBackup ? "text-white" : "text-amber-300"}>{st.racksWithBackup}/38</b></span>
          <span>Exposed <b className={st.rupeesLakhPerDay ? "text-red-300" : "text-white"}>₹ {st.rupeesLakhPerDay} lakh/day</b></span>
        </span>
      </div>
      {children}
      <p className="mt-2 flex flex-wrap gap-4 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-eaiq-cyan" /> Energised, UPS-backed</span>
        <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-amber-400" /> On bypass / single path</span>
        <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-red-400" /> Would lose power</span>
      </p>
    </div>
  );
}
