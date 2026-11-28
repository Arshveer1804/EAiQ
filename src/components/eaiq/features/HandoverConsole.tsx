"use client";

import { useState } from "react";
import { Check, FileUp, Send, Sparkles } from "lucide-react";

const SYSTEMS = [
  { name: "Power · UPS and PDU", levels: [100, 100, 100, 92, 60] },
  { name: "Cooling · chillers and CRAH", levels: [100, 100, 96, 81, 40] },
  { name: "Fire detection and suppression", levels: [100, 100, 100, 100, 75] },
  { name: "BMS and controls", levels: [100, 95, 88, 70, 30] },
];

const GAPS = [
  { who: "Contractor B", what: "31 assets missing L4 test records", critical: true },
  { who: "Contractor A", what: "12 drawings don't match installed equipment", critical: false },
  { who: "Contractor C", what: "9 critical snags open (2 fire, 7 electrical)", critical: true },
  { who: "Contractor B", what: "BMS controllers still on default passwords", critical: true },
];

export function HandoverConsole() {
  const [uploaded, setUploaded] = useState(false);
  const [approved, setApproved] = useState(false);
  const [chased, setChased] = useState<Record<string, boolean>>({});
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);

  const score = 87 + (approved ? 4 : 0) + Object.values(closed).filter(Boolean).length * 2;
  const openCritical = GAPS.filter((g) => g.critical && !closed[g.what]).length;
  const ready = score >= 95 && openCritical === 0;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Quality and Handover</p>
        <span className="text-xs text-slate-400">Mumbai-1 · Hall 4 · 214 assets</span>
        <span className={`ml-auto rounded-md px-3 py-1 text-sm font-black ${ready ? "bg-emerald-500" : "bg-amber-400 text-eaiq-navy"}`}>TCCC readiness {Math.min(score, 100)}%</span>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Commissioning · L1 factory → L5 integrated systems test</p>
            {SYSTEMS.map((s) => (
              <div key={s.name} className="flex items-center gap-3 py-1 text-xs">
                <span className="w-48 text-slate-300">{s.name}</span>
                <div className="grid flex-1 grid-cols-5 gap-1">
                  {s.levels.map((v, i) => (
                    <div key={i} title={`L${i + 1}: ${v}%`} className={`h-5 rounded text-center text-[0.6rem] font-bold leading-5 ${v === 100 ? "bg-emerald-500/70" : v >= 80 ? "bg-amber-400/70 text-eaiq-navy" : "bg-red-500/60"}`}>L{i + 1}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Gaps and snags by contractor</p>
            {GAPS.map((g) => (
              <div key={g.what} className="flex flex-wrap items-center gap-2 border-t border-white/5 py-2 text-xs">
                <i className={`h-2 w-2 rounded-full ${closed[g.what] ? "bg-emerald-400" : g.critical ? "bg-red-400" : "bg-amber-400"}`} />
                <b className="w-24">{g.who}</b>
                <span className={`flex-1 ${closed[g.what] ? "text-slate-500 line-through" : ""}`}>{g.what}</span>
                {!closed[g.what] && (chased[g.what] ? (
                  <button type="button" onClick={() => setClosed((c) => ({ ...c, [g.what]: true }))} className="rounded bg-emerald-500 px-2 py-0.5 font-bold">Evidence received · close</button>
                ) : (
                  <button type="button" onClick={() => setChased((c) => ({ ...c, [g.what]: true }))} className="flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-bold"><Send className="h-3 w-3" /> Chase</button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
            <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">New document</p>
            {!uploaded ? (
              <button type="button" onClick={() => setUploaded(true)} className="flex items-center gap-1.5 rounded bg-eaiq-bright px-3 py-1.5 text-xs font-bold"><FileUp className="h-3.5 w-3.5" /> Upload “UPS-4 L4 test sheet (scan).pdf”</button>
            ) : (
              <div className="text-xs">
                <p className="flex items-center gap-1.5 text-eaiq-cyan"><Sparkles className="h-3.5 w-3.5" /> Read by Gemini · 3 records drafted</p>
                <ul className="mt-2 space-y-1 text-slate-300">
                  <li>UPS-4 · serial SN-88412 · L4 load test passed 18 Nov · page 2</li>
                  <li>Battery string 4A · discharge 12 min at 100% · page 3</li>
                  <li>Signed: R. Kumar (Contractor B) · page 4</li>
                </ul>
                {approved ? <p className="mt-2 text-emerald-300">Approved by the engineer · linked to source pages</p> : <button type="button" onClick={() => setApproved(true)} className="mt-2 rounded bg-orange-400 px-2.5 py-1 font-bold text-eaiq-navy">Approve records</button>}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs">
            <p className="font-bold">TCCC sign-off</p>
            <p className="mt-1 text-slate-300">{ready ? "Data accuracy passes. Sign-off recommended." : `Not recommended: ${openCritical} critical gap${openCritical === 1 ? "" : "s"} open, readiness below 95%.`}</p>
            {ready && !loaded && <button type="button" onClick={() => setLoaded(true)} className="mt-2 rounded bg-emerald-500 px-2.5 py-1 font-bold">Accept hall and load into the live model</button>}
            {loaded && <p className="mt-2 flex items-center gap-1 text-emerald-300"><Check className="h-3 w-3" /> 214 assets loaded into the graph and twin · capacity verified for sale</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
