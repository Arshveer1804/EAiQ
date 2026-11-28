"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, FileText, Link2, Search, ShieldCheck, X } from "lucide-react";

interface Node {
  id: string;
  label: string;
  kind: string;
  feeds: string[];
  backup: string;
  rupees: string;
  proof: { source: string; checked: string; when: string; fresh: "fresh" | "stale" };
  docs: string[];
}

const NODES: Node[] = [
  { id: "grid", label: "Grid feed A", kind: "Utility", feeds: ["tx1"], backup: "N+1 with Feed B", rupees: "₹ 4.2 Cr / day", proof: { source: "EPMS meter M-01", checked: "R. Iyer", when: "2 days ago", fresh: "fresh" }, docs: ["Single-line diagram SLD-01"] },
  { id: "tx1", label: "Transformer TX-1", kind: "Transformer", feeds: ["ups1", "ups2"], backup: "N+1", rupees: "₹ 4.2 Cr / day", proof: { source: "EPMS meter M-04", checked: "R. Iyer", when: "2 days ago", fresh: "fresh" }, docs: ["TX-1 test report 2026"] },
  { id: "ups1", label: "UPS-1", kind: "UPS", feeds: ["pdu3a"], backup: "2N with UPS-2", rupees: "₹ 1.9 Cr / day", proof: { source: "DCIM power path", checked: "A. Shah", when: "6 days ago", fresh: "fresh" }, docs: ["UPS-1 vendor manual", "Runbook: UPS on battery"] },
  { id: "ups2", label: "UPS-2", kind: "UPS", feeds: ["pdu3b"], backup: "2N with UPS-1", rupees: "₹ 2.3 Cr / day", proof: { source: "DCIM power path", checked: "A. Shah", when: "6 days ago", fresh: "fresh" }, docs: ["UPS-2 vendor manual", "Work order WO-5512"] },
  { id: "pdu3a", label: "PDU-3A", kind: "PDU", feeds: ["racks"], backup: "A feed", rupees: "₹ 1.9 Cr / day", proof: { source: "Rack PDU export", checked: "—", when: "41 days ago", fresh: "stale" }, docs: ["Rack elevation Hall 2"] },
  { id: "pdu3b", label: "PDU-3B", kind: "PDU", feeds: ["racks", "single"], backup: "B feed", rupees: "₹ 2.3 Cr / day", proof: { source: "Rack PDU export", checked: "A. Shah", when: "3 days ago", fresh: "fresh" }, docs: ["Rack elevation Hall 2"] },
  { id: "racks", label: "38 racks · Hall 2", kind: "Racks", feeds: ["alpha", "bfsi"], backup: "Dual-corded", rupees: "₹ 3.8 Cr / day", proof: { source: "DCIM asset register", checked: "A. Shah", when: "3 days ago", fresh: "fresh" }, docs: [] },
  { id: "single", label: "6 single-corded servers", kind: "Servers", feeds: ["alpha"], backup: "None", rupees: "₹ 38 lakh / day", proof: { source: "DCIM asset register", checked: "A. Shah", when: "3 days ago", fresh: "fresh" }, docs: [] },
  { id: "alpha", label: "Tenant Alpha", kind: "Customer", feeds: [], backup: "SLA requires N+1", rupees: "₹ 24 lakh / day", proof: { source: "Contract C-114", checked: "Legal", when: "1 month ago", fresh: "fresh" }, docs: ["Contract C-114 · SLA schedule"] },
  { id: "bfsi", label: "Tenant Kappa (BFSI)", kind: "Customer", feeds: [], backup: "SLA requires 2N", rupees: "₹ 14 lakh / day", proof: { source: "Contract C-121", checked: "Legal", when: "1 month ago", fresh: "fresh" }, docs: ["Contract C-121 · SLA schedule"] },
];

const byId = (id: string) => NODES.find((n) => n.id === id)!;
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

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Facility Knowledge Graph</p>
        <span className="text-xs text-slate-400">Mumbai-1 · 148 components · 220 links</span>
        <span className="ml-auto text-xs text-slate-400">Mapped 96% · stale 3 · missing 2 · conflicting 1</span>
      </div>
      <div className="grid gap-5 p-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-1.5">
          <p className="text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Power path · click anything</p>
          {NODES.map((x) => (
            <button key={x.id} type="button" onClick={() => { setSel(x.id); setMaint(false); }} className={`flex w-full items-center justify-between rounded-lg border px-3 py-1.5 text-left text-sm ${x.id === sel ? "border-eaiq-cyan bg-eaiq-cyan/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
              <span><b>{x.label}</b> <span className="text-xs text-slate-400">· {x.kind}</span></span>
              {x.proof.fresh === "stale" && <span className="rounded bg-amber-400/20 px-1.5 text-[0.6rem] font-bold text-amber-300">STALE</span>}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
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

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <form onSubmit={(e) => { e.preventDefault(); setAsked(true); }} className="flex items-center gap-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={q} onChange={(e) => { setQ(e.target.value); setAsked(false); }} className="flex-1 bg-transparent text-sm outline-none" />
              <button type="submit" className="rounded bg-eaiq-bright px-2 py-1 text-xs font-bold">Ask</button>
            </form>
            {asked && (
              <p className="mt-3 text-sm text-slate-200">6 single-corded servers lose power (Tenant Alpha). 38 racks stay up on PDU-3A but lose backup. <span className="text-xs text-slate-400">Links used: PDU-3B → single-corded servers, PDU-3B → 38 racks.</span></p>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400"><Link2 className="h-3 w-3" /> Name matches waiting for approval</p>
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
