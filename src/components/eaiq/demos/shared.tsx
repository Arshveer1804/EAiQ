"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ApprovalGate, AuditLog, Bar, Panel, Pill, useAudit, useQueryParam } from "./kit";

/* ───────────────────────── S1 · Knowledge ───────────────────────── */

interface Doc {
  id: string;
  title: string;
  kind: "Runbook" | "Standard" | "Manual" | "ADR";
  pack: "dc" | "ent";
  text: string;
}

const DOCS: Doc[] = [
  { id: "d1", title: "Battery string overheating", kind: "Runbook", pack: "dc", text: "battery string temperature thermal overheating cell hot isolate string ventilate verify cooling" },
  { id: "d2", title: "UPS running on battery", kind: "Runbook", pack: "dc", text: "ups battery runtime transfer critical load generator utility failure feed" },
  { id: "d3", title: "Chiller trip and recovery", kind: "Runbook", pack: "dc", text: "chiller trip cooling compressor restart chilled water temperature crah" },
  { id: "d4", title: "Feed A utility failure", kind: "Runbook", pack: "dc", text: "utility feed power failure grid sag switchover generator pdu" },
  { id: "d5", title: "UPS-1 vendor manual · battery maintenance", kind: "Manual", pack: "dc", text: "ups vendor manual battery maintenance replace cell service interval temperature" },
  { id: "d6", title: "Rack power density standard", kind: "Standard", pack: "dc", text: "rack density kw cooling air liquid limit power standard capacity" },
  { id: "e1", title: "API versioning standard", kind: "Standard", pack: "ent", text: "api versioning standard breaking change deprecation contract interface" },
  { id: "e2", title: "ADR-014 · Choose managed Postgres", kind: "ADR", pack: "ent", text: "database postgres managed data store decision adr cloud" },
  { id: "e3", title: "TOGAF technology principles", kind: "Standard", pack: "ent", text: "togaf technology principles hosting platform standard approved architecture" },
  { id: "e4", title: "Release rollback procedure", kind: "Runbook", pack: "ent", text: "release rollback deploy pipeline production incident revert approval" },
];

const SYNONYMS: Record<string, string[]> = {
  hot: ["temperature", "thermal", "overheating", "heat"],
  warm: ["temperature", "thermal"],
  overheating: ["temperature", "thermal", "hot"],
  batteries: ["battery"],
  power: ["utility", "feed", "ups"],
  outage: ["failure", "trip"],
  cooling: ["chiller", "crah"],
  rollback: ["revert"],
  database: ["postgres", "data"],
  versioning: ["api", "version"],
};

const STOP = new Set(["the", "a", "an", "is", "are", "to", "of", "what", "how", "do", "i", "my", "on", "in", "for"]);

function tokens(s: string) {
  return s.toLowerCase().match(/[a-z0-9-]+/g)?.filter((t) => !STOP.has(t)) ?? [];
}

export function S1Demo() {
  const qText = useQueryParam("q");
  const [q, setQ] = useState(qText && qText.length <= 80 ? qText : "Battery getting hot");
  const [mode, setMode] = useState<"dc" | "ent">("dc");
  const THRESH = 0.34;

  const results = useMemo(() => {
    const qt = tokens(q);
    if (!qt.length) return [];
    return DOCS.filter((d) => d.pack === mode)
      .map((d) => {
        const dt = new Set(tokens(d.text + " " + d.title));
        const why: string[] = [];
        let hit = 0;
        for (const t of qt) {
          if (dt.has(t)) { hit += 1; why.push(t); continue; }
          const syn = (SYNONYMS[t] ?? []).find((s) => dt.has(s));
          if (syn) { hit += 0.8; why.push(`${t} ≈ ${syn}`); }
        }
        return { d, score: hit / qt.length, why };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [q, mode]);

  const good = results.filter((r) => r.score >= THRESH);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-5">
        <Panel title="Ask a question">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 px-3">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full bg-transparent py-2.5 text-eaiq-deep outline-none"
              aria-label="Search the knowledge base"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(mode === "dc" ? ["Battery getting hot", "UPS on battery what to do", "Chiller tripped", "Quantum widget"] : ["API versioning", "Rollback a release", "Which database standard", "Quantum widget"]).map((s) => (
              <button key={s} type="button" onClick={() => setQ(s)} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50">{s}</button>
            ))}
          </div>
          <div className="mt-5 flex gap-2">
            {(["dc", "ent"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${mode === m ? "bg-eaiq-deep text-white" : "bg-slate-100 text-slate-600"}`}>
                {m === "dc" ? "Data center" : "Enterprise"}
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Web lookup">
          <p className="text-sm text-slate-600">
            {mode === "dc"
              ? "Advisories for a component’s make and model can be fetched from the public web. Only make and model are sent, nothing else, and results are labelled external with a source link and date."
              : "The web lookup is off on the Enterprise side. Answers come only from your own standards, ADRs and drawings."}
          </p>
        </Panel>
      </div>

      <Panel title="Ranked results · each with a reason">
        {good.length === 0 ? (
          <div className="rounded-xl bg-amber-50 p-4 text-amber-900">
            <p className="font-black">No good match.</p>
            <p className="mt-1 text-sm">S1 says so instead of guessing. Try different words, or ask an expert.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {good.map((r) => (
              <li key={r.d.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-2">
                  <Pill tone="blue">{r.d.kind}</Pill>
                  <p className="font-bold text-eaiq-deep">{r.d.title}</p>
                  <span className="ml-auto text-sm font-black">{Math.round(r.score * 100)}%</span>
                </div>
                <div className="mt-2"><Bar value={r.score * 100} /></div>
                <p className="mt-2 text-xs text-slate-500"><b>Why:</b> matches {r.why.join(", ")}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/* ───────────────────────── S2 · Graph curator ───────────────────────── */

const PROPOSALS = [
  { id: "p1", what: "Tag BAT-STR-07", to: "Battery string B-07 (UPS-1)", conf: 0.93, kind: "Unmapped tag" },
  { id: "p2", what: "Document “UPS-1 service report”", to: "UPS-1", conf: 0.88, kind: "New document" },
  { id: "p3", what: "Tag CRAH-03-FAN", to: "CRAH-3 fan assembly", conf: 0.81, kind: "Unmapped tag" },
  { id: "p4", what: "Tag PDU-B1-BRK2", to: "PDU-B1 breaker 2", conf: 0.64, kind: "Unmapped tag" },
  { id: "p5", what: "Document “Hall 2 cooling drawing”", to: "Hall 2", conf: 0.57, kind: "New document" },
  { id: "p6", what: "Tag SENS-XX-19", to: "Rack R14 inlet sensor?", conf: 0.38, kind: "Unmapped tag" },
];

export function S2Demo() {
  const { log, add } = useAudit();
  const [decided, setDecided] = useState<Record<string, "ok" | "no">>({});
  const queue = PROPOSALS.filter((p) => !decided[p.id]);
  const approved = Object.values(decided).filter((v) => v === "ok").length;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Panel title={`Review queue · ${queue.length} proposal(s)`}>
        <p className="mb-3 text-sm text-slate-600">S2 only proposes. Link checks rate each proposal first; a domain expert approves every link.</p>
        {queue.length === 0 ? (
          <p className="text-sm italic text-slate-400">Queue is clear.</p>
        ) : (
          <ul className="space-y-3">
            {queue.map((p) => (
              <li key={p.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="blue">{p.kind}</Pill>
                  <p className="font-bold text-eaiq-deep">{p.what}</p>
                  <span className="text-slate-500">→ {p.to}</span>
                  <Pill tone={p.conf >= 0.8 ? "green" : p.conf >= 0.55 ? "amber" : "red"}>link check {Math.round(p.conf * 100)}%</Pill>
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-white hover:bg-orange-600"
                    onClick={() => { setDecided((d) => ({ ...d, [p.id]: "ok" })); add("Domain expert", `Approved link: ${p.what} → ${p.to}`); }}>
                    Approve link
                  </button>
                  <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    onClick={() => { setDecided((d) => ({ ...d, [p.id]: "no" })); add("Domain expert", `Rejected link: ${p.what} → ${p.to}`); }}>
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="space-y-5">
        <Panel title="The graph">
          <dl className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Components</dt><dd className="text-3xl font-black text-eaiq-deep">148</dd></div>
            <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Links</dt><dd className="text-3xl font-black text-eaiq-deep">{220 + approved}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-slate-500">The graph only grows when a person approves. Rejected proposals never touch it.</p>
        </Panel>
        <ApprovalGate
          title="Why a person?"
          body="A machine that links things silently pollutes the graph. Every approval here is logged with who and when."
          approveLabel="Acknowledge"
          doneText="Noted."
          role="domain expert"
          onApprove={() => add("Domain expert", "Acknowledged curation policy")}
        />
        <AuditLog log={log} />
      </div>
    </div>
  );
}
