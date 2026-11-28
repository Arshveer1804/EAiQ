"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, FileText, Link2, Search, ShieldCheck, X } from "lucide-react";

interface Node {
  id: string;
  short: string;
  label: string;
  kind: string;
  feeds: string[];
  backup: string;
  rupees: string;
  proof: { source: string; checked: string; when: string; fresh: "fresh" | "stale" };
  docs: string[];
}

const NODES: Node[] = [
  { id: "grid", short: "Grid feed A", label: "Grid feed A", kind: "Utility", feeds: ["tx1"], backup: "N+1 with Feed B", rupees: "₹ 4.2 Cr / day", proof: { source: "EPMS meter M-01", checked: "R. Iyer", when: "2 days ago", fresh: "fresh" }, docs: ["Single-line diagram SLD-01"] },
  { id: "tx1", short: "TX-1", label: "Transformer TX-1", kind: "Transformer", feeds: ["ups1", "ups2"], backup: "N+1", rupees: "₹ 4.2 Cr / day", proof: { source: "EPMS meter M-04", checked: "R. Iyer", when: "2 days ago", fresh: "fresh" }, docs: ["TX-1 test report 2026"] },
  { id: "ups1", short: "UPS-1", label: "UPS-1", kind: "UPS", feeds: ["pdu3a"], backup: "2N with UPS-2", rupees: "₹ 1.9 Cr / day", proof: { source: "DCIM power path", checked: "A. Shah", when: "6 days ago", fresh: "fresh" }, docs: ["UPS-1 vendor manual", "Runbook: UPS on battery"] },
  { id: "ups2", short: "UPS-2", label: "UPS-2", kind: "UPS", feeds: ["pdu3b"], backup: "2N with UPS-1", rupees: "₹ 2.3 Cr / day", proof: { source: "DCIM power path", checked: "A. Shah", when: "6 days ago", fresh: "fresh" }, docs: ["UPS-2 vendor manual", "Work order WO-5512"] },
  { id: "pdu3a", short: "PDU-3A", label: "PDU-3A", kind: "PDU", feeds: ["racks"], backup: "A feed", rupees: "₹ 1.9 Cr / day", proof: { source: "Rack PDU export", checked: "—", when: "41 days ago", fresh: "stale" }, docs: ["Rack elevation Hall 2"] },
  { id: "pdu3b", short: "PDU-3B", label: "PDU-3B", kind: "PDU", feeds: ["racks", "single"], backup: "B feed", rupees: "₹ 2.3 Cr / day", proof: { source: "Rack PDU export", checked: "A. Shah", when: "3 days ago", fresh: "fresh" }, docs: ["Rack elevation Hall 2"] },
  { id: "racks", short: "38 racks", label: "38 racks · Hall 2", kind: "Racks", feeds: ["alpha", "bfsi"], backup: "Dual-corded", rupees: "₹ 3.8 Cr / day", proof: { source: "DCIM asset register", checked: "A. Shah", when: "3 days ago", fresh: "fresh" }, docs: [] },
  { id: "single", short: "6 servers", label: "6 single-corded servers", kind: "Servers", feeds: ["alpha"], backup: "None", rupees: "₹ 38 lakh / day", proof: { source: "DCIM asset register", checked: "A. Shah", when: "3 days ago", fresh: "fresh" }, docs: [] },
  { id: "alpha", short: "Tenant Alpha", label: "Tenant Alpha", kind: "Customer", feeds: [], backup: "SLA requires N+1", rupees: "₹ 24 lakh / day", proof: { source: "Contract C-114", checked: "Legal", when: "1 month ago", fresh: "fresh" }, docs: ["Contract C-114 · SLA schedule"] },
  { id: "bfsi", short: "Kappa (BFSI)", label: "Tenant Kappa (BFSI)", kind: "Customer", feeds: [], backup: "SLA requires 2N", rupees: "₹ 14 lakh / day", proof: { source: "Contract C-121", checked: "Legal", when: "1 month ago", fresh: "fresh" }, docs: ["Contract C-121 · SLA schedule"] },
];

const byId = (id: string) => NODES.find((n) => n.id === id)!;

const POS: Record<string, { x: number; y: number }> = {
  grid: { x: 56, y: 180 }, tx1: { x: 170, y: 180 },
  ups1: { x: 284, y: 100 }, ups2: { x: 284, y: 260 },
  pdu3a: { x: 398, y: 100 }, pdu3b: { x: 398, y: 260 },
  racks: { x: 512, y: 140 }, single: { x: 512, y: 290 },
  alpha: { x: 600, y: 230 }, bfsi: { x: 600, y: 72 },
};

function reach(id: string, dir: "down" | "up", acc = new Set<string>()): Set<string> {
  acc.add(id);
  const next = dir === "down" ? byId(id).feeds : NODES.filter((n) => n.feeds.includes(id)).map((n) => n.id);
  next.forEach((k) => { if (!acc.has(k)) reach(k, dir, acc); });
  return acc;
}
const fedBy = (id: string) => NODES.filter((n) => n.feeds.includes(id));

const MATCHES = [
  { a: "AHU-03 (BMS)", b: "Air Handler 3 (DCIM)", c: "AH3 (ITSM)", conf: 94 },
  { a: "PDU-3B (DCIM)", b: "PDU 3-B (EPMS)", c: "PDU3B (work orders)", conf: 97 },
];

export function KnowledgeGraphConsole() {
  const [sel, setSel] = useState("ups2");
  const [maint, setMaint] = useState(false);
  const [matched, setMatched] = useState<Record<number, boolean>>({});
  const [q, setQ] = useState("What loses power if PDU-3B trips?");
  const [asked, setAsked] = useState(false);
  const n = byId(sel);
  const lit = new Set([...reach(sel, "down"), ...reach(sel, "up")]);

  return (
    <div className="cx-frame">
      <div className="cx-bar">
        <p className="cx-title">EAiQ · Facility Knowledge Graph</p>
        <span className="text-xs text-slate-400">Mumbai-1 · 148 components · 220 links</span>
        <span className="ml-auto text-xs text-slate-400">Mapped 96% · stale 3 · missing 2 · conflicting 1</span>
      </div>
      <div className="grid gap-6 p-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="cx-panel">
          <p className="cx-label mb-3">Power path · click any node</p>
          <svg viewBox="4 40 652 276" className="w-full">
            {NODES.flatMap((a) => a.feeds.map((b) => {
              const on = lit.has(a.id) && lit.has(b);
              const A = POS[a.id], B = POS[b];
              return (
                <path key={a.id + b} d={`M ${A.x + 44} ${A.y} C ${(A.x + B.x) / 2} ${A.y}, ${(A.x + B.x) / 2} ${B.y}, ${B.x - 44} ${B.y}`} fill="none"
                  stroke={on ? "#22c7ff" : "#334155"} strokeWidth={on ? 2 : 1.2} strokeOpacity={on ? 0.95 : 0.7} />
              );
            }))}
            {NODES.map((x) => {
              const P = POS[x.id];
              const isSel = x.id === sel, on = lit.has(x.id);
              return (
                <g key={x.id} onClick={() => { setSel(x.id); setMaint(false); }} className="cursor-pointer">
                  <rect x={P.x - 44} y={P.y - 18} width="88" height="36" rx="9"
                    fill={isSel ? "#0e3a5c" : on ? "#0f2547" : "#111c38"} stroke={isSel ? "#22c7ff" : on ? "#2b6cb0" : "#26324d"} strokeWidth={isSel ? 1.6 : 1} />
                  <text x={P.x} y={P.y - 2} textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">{x.short}</text>
                  <text x={P.x} y={P.y + 10} textAnchor="middle" fill="#94a3b8" fontSize="8">{x.kind}</text>
                  {x.proof.fresh === "stale" && <circle cx={P.x + 38} cy={P.y - 12} r="3.5" fill="#fbbf24" />}
                </g>
              );
            })}
          </svg>
          <p className="mt-2 flex flex-wrap gap-4 text-[0.65rem] text-slate-400">
            <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 bg-eaiq-cyan" /> Upstream and downstream of the selection</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-400" /> Link needs a field check</span>
          </p>
        </div>

        <div className="space-y-4">
          <div className="cx-panel">
            <p className="text-lg font-black">{n.label}</p>
            <p className="text-xs text-slate-400">{n.kind} · backup rule {n.backup} · {n.rupees} at stake</p>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <p><span className="flex items-center gap-1 text-[0.65rem] text-slate-400"><ArrowUp className="h-3 w-3" /> Fed by</span>{fedBy(n.id).map((x) => x.label).join(", ") || "—"}</p>
              <p><span className="flex items-center gap-1 text-[0.65rem] text-slate-400"><ArrowDown className="h-3 w-3" /> Feeds</span>{n.feeds.map((f) => byId(f).label).join(", ") || "—"}</p>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-300"><ShieldCheck className="h-3.5 w-3.5 text-eaiq-cyan" /> Proof: {n.proof.source} · checked by {n.proof.checked} · {n.proof.when}{n.proof.fresh === "stale" ? " · flagged for a field check" : ""}</p>
            {n.docs.length > 0 && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300"><FileText className="h-3.5 w-3.5 text-eaiq-cyan" /> {n.docs.join(" · ")}</p>}
            {n.kind === "UPS" && (
              <button type="button" onClick={() => setMaint(true)} className="mt-3 rounded-md bg-eaiq-bright px-3 py-1.5 text-xs font-bold">Plan Sunday maintenance on {n.label}</button>
            )}
          </div>

          {maint && n.id === "ups2" && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm">
              <p className="font-black text-red-200">Change blocked: NO-GO</p>
              <ul className="mt-2 space-y-1 text-slate-200">
                <li>38 racks lose backup · 6 single-corded servers go down</li>
                <li>2 customers exposed · about ₹ 38 lakh a day</li>
                <li>Tenant Kappa (BFSI) requires 2N — this change breaks its required backup level</li>
              </ul>
              <p className="mt-2 text-xs text-slate-400">Links used: UPS-2 → PDU-3B → single-corded servers → Tenant Alpha; PDU-3B → 38 racks → Tenant Kappa. Each checked within 6 days.</p>
            </div>
          )}
          {maint && n.id === "ups1" && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-sm">
              <p className="font-black text-emerald-200">Allowed: GO WITH CONDITIONS</p>
              <p className="mt-1 text-slate-200">All racks stay up on UPS-2. PDU-3A data is 41 days old — field check before Sunday.</p>
            </div>
          )}

          <div className="cx-panel">
            <form onSubmit={(e) => { e.preventDefault(); setAsked(true); }} className="flex items-center gap-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={q} onChange={(e) => { setQ(e.target.value); setAsked(false); }} className="flex-1 bg-transparent text-sm outline-none" />
              <button type="submit" className="rounded bg-eaiq-bright px-2 py-1 text-xs font-bold">Ask</button>
            </form>
            {asked && (
              <p className="mt-3 text-sm text-slate-200">6 single-corded servers lose power (Tenant Alpha). 38 racks stay up on PDU-3A but lose backup. <span className="text-xs text-slate-400">Links used: PDU-3B → single-corded servers, PDU-3B → 38 racks.</span></p>
            )}
          </div>

          <div className="cx-panel">
            <p className="mb-2 flex items-center gap-1.5 cx-label"><Link2 className="h-3 w-3" /> Name matches waiting for approval</p>
            {MATCHES.map((m, i) => (
              <div key={m.a} className="flex flex-wrap items-center gap-2 border-t border-white/5 py-2 text-xs">
                <span className="flex-1">{m.a} = {m.b} = {m.c} <span className="text-slate-400">· {m.conf}%</span></span>
                {matched[i] === undefined ? (
                  <>
                    <button type="button" onClick={() => setMatched((s) => ({ ...s, [i]: true }))} className="flex items-center gap-1 rounded bg-emerald-500 px-2 py-0.5 font-bold"><Check className="h-3 w-3" /> Approve</button>
                    <button type="button" onClick={() => setMatched((s) => ({ ...s, [i]: false }))} className="flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 font-bold"><X className="h-3 w-3" /> Reject</button>
                  </>
                ) : (
                  <span className={matched[i] ? "text-emerald-300" : "text-slate-400"}>{matched[i] ? "Merged into one entity" : "Kept separate"}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
