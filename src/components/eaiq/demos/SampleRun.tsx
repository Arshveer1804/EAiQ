"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";

/**
 * A pre-seeded E2 run that plays itself: scan → graph → change request → impact
 * → write code → verify → self-correct → pull request. Log lines and code are typed
 * out so the viewer sees the agent work, then takes over the interactive map below.
 */

type Kind = "log" | "ok" | "warn" | "fail" | "fix" | "code" | "file";
interface Beat {
  step: number;
  kind: Kind;
  text: string;
  focus?: string; // component to highlight on the map
}

const STEPS = ["Map", "See", "Design", "Change", "Verify", "Correct", "Review"];

const SCRIPT: Beat[] = [
  { step: 0, kind: "log", text: "› Reading 6 repos read-only: portal, gateway, orders, billing, inventory, erp-adapter" },
  { step: 0, kind: "ok", text: "✓ Verified map: 9,412 calls · 212 tables · 14 data flows" },
  { step: 0, kind: "warn", text: "! 3 links below 80% confidence → S2 review queue for the architect" },
  { step: 1, kind: "log", text: "› Change request CR-1187: add a RESERVED stock status to Inventory", focus: "inv" },
  { step: 1, kind: "ok", text: "✓ Impact set: Orders → API Gateway → Customer Portal (verified links)" },
  { step: 1, kind: "warn", text: "! Inventory also sends statuses to ERP Adapter — but that link is 52% → held for the architect" },
  { step: 2, kind: "log", text: "› Design: RESERVED is held stock, not sellable · callers must map it explicitly" },
  { step: 2, kind: "ok", text: "✓ Routine for the AI: 3 files · expert: none" },
  { step: 3, kind: "log", text: "› Tests first: 6 tests generated from production order samples" },
  { step: 3, kind: "log", text: "› Gemini agent edits only nodes in the impact set (context via MCP Toolbox)" },
  { step: 3, kind: "file", text: "inventory/StockStatus.java" },
  { step: 3, kind: "code", text: "  public enum StockStatus {" },
  { step: 3, kind: "code", text: "    AVAILABLE, LOW, OUT," },
  { step: 3, kind: "code", text: "+   RESERVED   // held for a signed order, not sellable" },
  { step: 3, kind: "code", text: "  }" },
  { step: 4, kind: "log", text: "› Verifying: 214 unit · 18 contract · architecture rules" },
  { step: 4, kind: "fail", text: "✗ Contract test orders-client: RESERVED has no order state", focus: "ord" },
  { step: 5, kind: "log", text: "› Graph traces it to OrdersClient — a caller missed in the first pass" },
  { step: 5, kind: "file", text: "orders/OrdersClient.java" },
  { step: 5, kind: "code", text: "  switch (status) {" },
  { step: 5, kind: "code", text: "    case AVAILABLE, LOW -> sellable(item);" },
  { step: 5, kind: "code", text: "    case OUT -> backorder(item);" },
  { step: 5, kind: "code", text: "+   case RESERVED -> holdForOrder(item);" },
  { step: 5, kind: "code", text: "  }" },
  { step: 5, kind: "fix", text: "↻ Corrected inside the impact set — nothing else touched" },
  { step: 5, kind: "ok", text: "✓ 220/220 tests (6 new) · 18/18 contracts · rules pass" },
  { step: 6, kind: "ok", text: "✓ Pull request #482 · 3 files · owner approval pending", focus: "inv" },
  { step: 6, kind: "log", text: "› Waiting for the service owner — nothing merges without approval" },
];

const RELEASE_STEPS = ["Architect", "Owner", "Gates", "Proof", "Deploy", "Watch", "Learn"];

const RELEASE: Beat[] = [
  { step: 0, kind: "log", text: "› Review queue: Inventory → ERP Adapter (52%)", focus: "erp" },
  { step: 0, kind: "ok", text: "✓ Architect confirms the link · ERP Adapter joins the impact set" },
  { step: 0, kind: "log", text: "› Agent extends the change to the new node" },
  { step: 0, kind: "file", text: "erp-adapter/StatusMapper.java" },
  { step: 0, kind: "code", text: "  String toErp(StockStatus s) {" },
  { step: 0, kind: "code", text: "    return switch (s) {" },
  { step: 0, kind: "code", text: "      case AVAILABLE, LOW -> \"AV\";" },
  { step: 0, kind: "code", text: "      case OUT -> \"OS\";" },
  { step: 0, kind: "code", text: "+     case RESERVED -> \"RS\";  // ERP hold code" },
  { step: 0, kind: "code", text: "    };" },
  { step: 0, kind: "code", text: "  }" },
  { step: 0, kind: "ok", text: "✓ Checks re-run · PR #482 updated · 4 files" },
  { step: 1, kind: "log", text: "› Service owner reviews the diff, the nodes touched and the correction" },
  { step: 1, kind: "ok", text: "✓ Approved by R. Pillai · merged to main" },
  { step: 2, kind: "log", text: "› E3 release gates: build · tests · security · change risk" },
  { step: 2, kind: "ok", text: "✓ All 4 gates pass · engine verdict: release" },
  { step: 3, kind: "log", text: "› Replaying 50,000 recent orders through old and new code" },
  { step: 3, kind: "ok", text: "✓ 49,688 identical · 312 differ only where RESERVED applies — as designed" },
  { step: 4, kind: "log", text: "› Canary: 10% of traffic → 50% → 100%" },
  { step: 4, kind: "ok", text: "✓ Released to production · rollback plan ready" },
  { step: 5, kind: "file", text: "release/watch-24h.report" },
  { step: 5, kind: "code", text: "  Orders p99 latency      412 ms → 405 ms" },
  { step: 5, kind: "code", text: "  Checkout errors         0.21% → 0.20%" },
  { step: 5, kind: "code", text: "  Oversold items (24 h)   5 → 0" },
  { step: 5, kind: "code", text: "+ No regressions in 24 hours" },
  { step: 5, kind: "ok", text: "✓ 24-hour watch clear · no rollback needed" },
  { step: 6, kind: "log", text: "› Graph refreshed from merged code · E1, E3 and E4 now read the new status", focus: "inv" },
  { step: 6, kind: "ok", text: "✓ E1 re-scores Inventory · E4 estate risk down" },
  { step: 6, kind: "ok", text: "✓ Decision record DEC-3121 stored · request → approvals → release" },
];

const COLOR: Record<Kind, string> = {
  log: "text-slate-300",
  ok: "text-emerald-300",
  warn: "text-amber-300",
  fail: "text-red-300",
  fix: "text-sky-300",
  code: "",
  file: "",
};

export function SampleRun({ onFocus }: { onFocus?: (id: string) => void }) {
  const [phase, setPhase] = useState<"build" | "release">("build");
  const [beat, setBeat] = useState(0);
  const [chars, setChars] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const termRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // ?run=release opens the release chapter directly (shareable demo link)
    if (new URLSearchParams(window.location.search).get("run") === "release") setPhase("release");
  }, []);
  const script = phase === "build" ? SCRIPT : RELEASE;
  const steps = phase === "build" ? STEPS : RELEASE_STEPS;
  const done = beat >= script.length;

  useEffect(() => {
    if (!playing || done) return;
    const cur = script[beat];
    if (chars < cur.text.length) {
      const id = setTimeout(() => setChars((c) => Math.min(cur.text.length, c + (cur.kind === "code" ? 2 : 3))), 22 / speed);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => {
      setBeat((b) => b + 1);
      setChars(0);
    }, (cur.kind === "fail" ? 1200 : cur.kind === "code" ? 160 : 520) / speed);
    return () => clearTimeout(id);
  }, [beat, chars, playing, speed, done, script]);

  useEffect(() => {
    const cur = script[beat];
    if (cur?.focus && chars === 0) onFocus?.(cur.focus);
  }, [beat, chars, onFocus, script]);

  useEffect(() => {
    termRef.current?.scrollTo({ top: termRef.current.scrollHeight, behavior: "smooth" });
  }, [beat, chars]);

  const shown = script.slice(0, beat + 1).map((b, i) => ({ ...b, visible: i < beat ? b.text : b.text.slice(0, chars) }));
  const logLines = shown.filter((b) => b.kind !== "code" && b.kind !== "file");
  const files = shown.filter((b) => b.kind === "file");
  const activeFile = files[files.length - 1];
  const fileStart = activeFile ? shown.lastIndexOf(activeFile) : -1;
  const codeLines = fileStart >= 0 ? shown.slice(fileStart + 1).filter((b) => b.kind === "code") : [];
  const step = done ? steps.length - 1 : script[beat].step;

  const start = (p: "build" | "release") => {
    setPhase(p);
    setBeat(0);
    setChars(0);
    setPlaying(true);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
          {phase === "build" ? "Sample run · map → see → design → change → verify" : "Sample run · from pull request to production"}
        </p>
        <div className="ml-auto flex items-center gap-2">
          {done && phase === "build" && (
            <button type="button" onClick={() => start("release")} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
              Continue to release <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button type="button" onClick={() => (done ? start(phase) : setPlaying((p) => !p))} className="flex items-center gap-1.5 rounded-lg bg-eaiq-bright px-3 py-1.5 text-xs font-bold text-white hover:bg-eaiq-blue">
            {done ? <RotateCcw className="h-3.5 w-3.5" /> : playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {done ? "Replay" : playing ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={() => setSpeed((v) => (v === 1 ? 2 : 1))} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">{speed}×</button>
        </div>
      </div>

      {/* what you are watching */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-100 bg-slate-50 px-5 py-3">
        <p className="text-sm text-slate-700">
          {phase === "build"
            ? "Watch EAiQ take one change request from code map to a tested pull request."
            : "Watch the same change go from approval to production, then feed back into the graph."}
        </p>
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
          {(phase === "build"
            ? ["Maps the code", "Changes only what is affected", "Fixes its own mistake", "A person approves"]
            : ["Architect and owner decide", "Gates and replay prove it", "Watched after release"]
          ).map((t) => (
            <span key={t} className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-slate-600">{t}</span>
          ))}
        </div>
      </div>

      {/* step rail */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-5 py-3">
        {steps.map((s, i) => (
          <div key={s} className="flex min-w-[72px] flex-1 flex-col gap-1">
            <div className={`h-1.5 rounded-full transition-colors ${i < step || done ? "bg-emerald-500" : i === step ? (phase === "build" ? "bg-eaiq-bright" : "bg-emerald-600") : "bg-slate-200"}`} />
            <span className={`text-[11px] font-semibold ${i === step && !done ? "text-eaiq-bright" : i < step || done ? "text-slate-700" : "text-slate-400"}`}>{i + 1}. {s}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-0 lg:grid-cols-2">
        {/* agent log */}
        <div ref={termRef} className="h-64 overflow-y-auto bg-[#0b1222] p-4 font-mono text-[12px] leading-6">
          {logLines.map((l, i) => (
            <p key={i} className={COLOR[l.kind]}>
              {l.visible}
              {i === logLines.length - 1 && !done && script[beat].kind !== "code" && script[beat].kind !== "file" && <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-slate-300 align-middle" />}
            </p>
          ))}
        </div>
        {/* code or report being written */}
        <div className="flex h-64 flex-col border-t border-slate-200 bg-[#050b1c] lg:border-l lg:border-t-0">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 font-mono text-[11px] text-slate-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> {activeFile ? activeFile.visible : phase === "build" ? "waiting for the impact set…" : "waiting for the architect…"}
          </div>
          <div className="flex-1 overflow-y-auto py-2 font-mono text-[12px] leading-6">
            {codeLines.map((c, i) => {
              const add = c.text.startsWith("+");
              return (
                <div key={i} className={`whitespace-pre px-4 ${add ? "bg-emerald-500/15 text-emerald-200" : "text-slate-300"}`}>
                  <span className="mr-3 inline-block w-4 select-none text-right text-slate-600">{i + 1}</span>
                  {c.visible}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">
        {!done
          ? "Pre-seeded run on the reference estate · the map below follows along."
          : phase === "build"
            ? "Stops where a person decides. Continue to release, or try it yourself on the map below."
            : "Released, watched and learned from. Every step is in the decision record."}
      </p>
    </div>
  );
}
