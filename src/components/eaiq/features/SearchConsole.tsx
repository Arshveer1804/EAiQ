"use client";

import { useState } from "react";
import { FileText, Image as ImageIcon, Lock, Search, Sparkles } from "lucide-react";

interface Hit {
  doc: string;
  passage: string;
  version: string;
  date: string;
  kind: "Runbook" | "Contract" | "Manual" | "Drawing" | "Incident" | "Scan";
  restricted?: boolean;
  superseded?: boolean;
}

interface Query {
  q: string;
  answer: string;
  hits: Hit[];
}

const QUERIES: Query[] = [
  {
    q: "What do we do when a CRAH fan fails in Hall 3?",
    answer: "Follow “Cooling unit fan fault”, steps 1–6: raise neighbouring CRAH fans to 100%, isolate the unit, check the EC fan drive fault code.",
    hits: [
      { doc: "Runbook RB-112 · Cooling unit fan fault", passage: "…on a cooling unit fan fault, raise adjacent CRAH units to 100% and isolate the faulted unit at its local isolator…", version: "v4", date: "12 Aug 2026", kind: "Runbook" },
      { doc: "Runbook RB-112 · Cooling unit fan fault", passage: "…set adjacent units to 80%…", version: "v3", date: "02 Feb 2025", kind: "Runbook", superseded: true },
      { doc: "INC-1987 · CRAH-7 fan failure, Hall 3", passage: "Restored in 34 min after EC drive reset; fan bearing replaced next day.", version: "—", date: "09 Jun 2026", kind: "Incident" },
    ],
  },
  {
    q: "Penalty if Customer Y is down 2 hours",
    answer: "Customer Y MSA, clause 7.2: 5% of the monthly fee per hour beyond 30 minutes — about 7.5% for a 2-hour outage.",
    hits: [
      { doc: "Customer Y · Master services agreement", passage: "7.2 Service credits: 5% of the monthly recurring fee for each hour or part hour of unavailability beyond thirty (30) minutes…", version: "Current", date: "Signed Mar 2025", kind: "Contract", restricted: true },
    ],
  },
  {
    q: "UPS बैटरी गर्म हो रही है",
    answer: "Battery string overheating: isolate the string, check cell temperatures and internal resistance (UPS-2 manual §7.3).",
    hits: [
      { doc: "Runbook RB-041 · Battery string overheating", passage: "…isolate the affected string at the battery breaker and record each cell temperature…", version: "v6", date: "30 Sep 2026", kind: "Runbook" },
      { doc: "UPS-2 vendor manual", passage: "7.3 Battery string imbalance (alarm E42)…", version: "Rev C", date: "2024", kind: "Manual" },
    ],
  },
  {
    q: "Photo: panel MDB-2 (site photo)",
    answer: "Matches single-line drawing SLD-02, sheet 4 — main distribution board MDB-2, Hall 2.",
    hits: [
      { doc: "SLD-02 · Single-line diagram, sheet 4", passage: "MDB-2 · 2,500 A · feeds UPS-1 and UPS-2 input", version: "As-built", date: "Nov 2025", kind: "Drawing" },
      { doc: "Commissioning record MDB-2 (scanned)", passage: "Insulation resistance test passed… (text read from scan, page 3)", version: "—", date: "Oct 2025", kind: "Scan" },
    ],
  },
];

const ROLES = ["Head of DC Operations", "Site Manager", "Account Manager"] as const;

export function SearchConsole() {
  const [qi, setQi] = useState(0);
  const [text, setText] = useState(QUERIES[0].q);
  const [role, setRole] = useState<(typeof ROLES)[number]>("Head of DC Operations");
  const [showOld, setShowOld] = useState(false);
  const q = QUERIES[qi];
  const hits = q.hits.filter((h) => (showOld || !h.superseded) && !(h.restricted && role === "Site Manager"));
  const hidden = q.hits.some((h) => h.restricted) && role === "Site Manager";

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-eaiq-navy text-white shadow-2xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
        <p className="text-sm font-black tracking-wide">EAiQ · Semantic Search</p>
        <span className="text-xs text-slate-400">Runbooks · manuals · contracts · drawings · incidents · scans · photos</span>
        <select value={role} onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])} className="ml-auto rounded bg-white/10 px-2 py-1 text-xs">
          {ROLES.map((r) => <option key={r} className="text-black">{r}</option>)}
        </select>
      </div>
      <div className="p-5">
        <form onSubmit={(e) => { e.preventDefault(); const i = QUERIES.findIndex((x) => x.q === text); if (i >= 0) setQi(i); }} className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={text} onChange={(e) => setText(e.target.value)} className="flex-1 bg-transparent text-sm outline-none" />
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUERIES.map((x, i) => (
            <button key={x.q} type="button" onClick={() => { setQi(i); setText(x.q); }} className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${i === qi ? "border-eaiq-cyan bg-eaiq-cyan/20" : "border-white/15 text-slate-300"}`}>
              {x.q.startsWith("Photo") && <ImageIcon className="h-3 w-3" />}{x.q}
            </button>
          ))}
        </div>

        {hidden ? (
          <p className="mt-5 flex items-center gap-2 rounded-lg bg-white/5 p-4 text-sm text-amber-200"><Lock className="h-4 w-4" /> No results you are allowed to see. Contracts are outside the Site Manager role.</p>
        ) : (
          <>
            <div className="mt-5 rounded-xl border border-eaiq-cyan/30 bg-eaiq-cyan/5 p-4">
              <p className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-cyan"><Sparkles className="h-3 w-3" /> Direct answer</p>
              <p className="mt-1 text-sm text-slate-100">{q.answer}</p>
            </div>
            <div className="mt-3 space-y-2">
              {hits.map((h) => (
                <div key={h.doc + h.version} className={`rounded-lg border p-3 ${h.superseded ? "border-white/5 bg-white/[0.02] opacity-60" : "border-white/10 bg-white/5"}`}>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                    <FileText className="h-3.5 w-3.5 text-eaiq-cyan" />{h.doc}
                    <span className="rounded bg-white/10 px-1.5 text-[0.6rem] font-bold uppercase text-slate-300">{h.kind}</span>
                    {h.superseded && <span className="rounded bg-red-500/30 px-1.5 text-[0.6rem] font-bold uppercase">Superseded</span>}
                  </p>
                  <p className="mt-1 text-xs italic text-slate-300">“{h.passage}”</p>
                  <p className="mt-1 text-[0.65rem] text-slate-500">{h.version} · {h.date}</p>
                </div>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <input type="checkbox" checked={showOld} onChange={(e) => setShowOld(e.target.checked)} className="accent-eaiq-cyan" /> Show superseded versions
            </label>
          </>
        )}
      </div>
    </div>
  );
}
