"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Pause, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { EDGE_TYPES } from "@/data/eaiqOntology";
import { TRAVERSALS, resolve, scale, traversalEdges, traversalNodes, type Traversal } from "@/data/eaiqTraversals";
import { GraphDemo } from "./GraphDemo";
import { OntologyGraph } from "./kg/OntologyGraph";
import { OntologyExplorer } from "./kg/OntologyExplorer";

const n = (x: number) => x.toLocaleString("en-IN");

const SHORT: Record<string, string> = {
  "feed-failure": "Feed failure",
  "root-cause": "Root cause",
  "bad-release": "Bad release",
  "data-residency": "Data residency",
  "end-of-life": "End of life",
  "cloud-cost": "Cloud cost",
};

const PIPELINE = ["Plan", "Traverse", "Compute", "Check", "Ground", "Answer"] as const;

const rowsUpTo = (t: Traversal, hop: number) => {
  const names = traversalEdges(t, hop);
  return EDGE_TYPES.filter((e) => names.has(e.name)).reduce((a, e) => a + e.rows, 0);
};

/** Smoothly counts a number up (or down) to its target. */
function useCountUp(target: number, ms = 650) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setV(Math.round(a + (target - a) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
    };
  }, [target, ms]);
  return v;
}

/* ───────────── the cinematic traversal ───────────── */

function Cinematic() {
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(true);
  const [stage, setStage] = useState(0);
  const [chars, setChars] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const t = TRAVERSALS[idx];
  const steps = useMemo(() => resolve(t), [t]);
  const H = steps.length;
  const LAST = H + 5; // stage index of the final answer
  const sc = useMemo(() => scale(t), [t]);

  // respect reduced motion: show the finished picture, no animation
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
  }, []);
  useEffect(() => {
    if (reduced) {
      setStage(LAST);
      setChars(t.question.length);
      setPlaying(false);
    }
  }, [reduced, LAST, t.question.length]);

  // only run while the section is on screen
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const restart = (i = idx) => {
    setIdx(i);
    setStage(0);
    setChars(0);
    setPlaying(true);
  };

  const running = playing && visible && !reduced;

  // stage 0: the question types itself out
  useEffect(() => {
    if (!running || stage !== 0) return;
    if (chars >= t.question.length) {
      const id = setTimeout(() => setStage(1), 350);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setChars((c) => c + 1), 22);
    return () => clearTimeout(id);
  }, [running, stage, chars, t.question.length]);

  // later stages advance on a timer; the answer holds, then the next question starts
  useEffect(() => {
    if (!running || stage < 1) return;
    if (stage >= LAST) {
      const id = setTimeout(() => (auto ? restart((idx + 1) % TRAVERSALS.length) : restart(idx)), 7000);
      return () => clearTimeout(id);
    }
    const ms = stage === 1 ? 900 : stage <= H + 1 ? 1000 : 800;
    const id = setTimeout(() => setStage((s) => s + 1), ms);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, stage, LAST, H, auto, idx]);

  const hop = stage < 2 ? -1 : Math.min(H - 1, stage - 2);
  const hopsDone = stage > H + 1;
  const rows = useCountUp(hopsDone ? sc.rows : hop < 0 ? 0 : rowsUpTo(t, hop));
  const lit = traversalNodes(t, hopsDone ? H : hop);
  const litEdges = traversalEdges(t, hopsDone ? H : hop);

  const pipeState = (i: number): "todo" | "active" | "done" => {
    const a = [1, 2, H + 2, H + 3, H + 4, H + 5][i];
    const b = [1, H + 1, H + 2, H + 3, H + 4, H + 5][i];
    if (stage > b || (i === 5 && stage >= LAST)) return "done";
    if (stage >= a && stage <= b) return "active";
    return "todo";
  };
  const cur = hop >= 0 ? steps[hop] : null;

  return (
    <div ref={box}>
      <div className="flex flex-wrap items-center gap-2">
        {TRAVERSALS.map((x, i) => (
          <button
            key={x.slug}
            type="button"
            onClick={() => { setAuto(false); restart(i); }}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors ${
              i === idx ? "border-eaiq-cyan bg-eaiq-cyan/20 text-white" : "border-white/20 text-slate-300 hover:bg-white/10"
            }`}
          >
            <i className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${x.pack === "dc" ? "bg-eaiq-cyan" : "bg-emerald-300"}`} />
            {SHORT[x.slug]}
          </button>
        ))}
        <span className="ml-auto flex gap-2">
          <button type="button" onClick={() => setPlaying((p) => !p)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10">
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {playing ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={() => restart()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10">
            <RotateCcw className="h-3.5 w-3.5" /> Replay
          </button>
        </span>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="relative self-start" style={{ height: 500 }}>
          <OntologyGraph highlightNodes={lit} highlightEdges={litEdges} height={500} />
          {cur && (
            <div key={cur.index} className="pointer-events-none absolute bottom-9 left-3 right-3 rounded-xl border border-eaiq-cyan/40 bg-eaiq-navy/90 px-4 py-2.5 text-sm text-white shadow-lg backdrop-blur [animation:eaiq-rise_.4s_ease-out]">
              <span className="font-black text-eaiq-cyan">Hop {cur.index + 1}</span>{" "}
              <b>{cur.from}</b> {cur.dir === "out" ? "→" : "←"} <code className="rounded bg-white/10 px-1.5 text-xs font-bold">{cur.edge}</code> {cur.dir === "out" ? "→" : "←"} <b>{cur.to}</b>
              <span className="ml-2 text-xs text-slate-300">{n(cur.rows)} relationships</span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* the question, typed */}
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-eaiq-cyan">A question no single tool can answer</p>
            <p className="mt-2 min-h-[4.5rem] text-lg font-bold leading-snug text-white">
              {t.question.slice(0, chars)}
              {chars < t.question.length && <span className="ml-0.5 inline-block h-5 w-0.5 translate-y-1 bg-eaiq-cyan motion-safe:animate-pulse" />}
            </p>
          </div>

          {/* reasoning trace */}
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
            {PIPELINE.map((p, i) => {
              const s = pipeState(i);
              return (
                <li key={p} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${s === "done" ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : s === "active" ? "border-eaiq-cyan bg-eaiq-cyan/15 text-white" : "border-white/10 text-slate-500"}`}>
                  {s === "done" ? <CheckCircle2 className="h-4 w-4" /> : <span className={`h-2.5 w-2.5 rounded-full ${s === "active" ? "bg-eaiq-cyan motion-safe:animate-pulse" : "bg-slate-600"}`} />}
                  {p}
                </li>
              );
            })}
          </ol>

          {/* live counters */}
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <dt className="text-[0.6rem] font-bold uppercase tracking-wider text-slate-400">Hops</dt>
              <dd className="text-2xl font-black text-white">{hopsDone ? H : Math.max(0, hop + 1)}<span className="text-sm text-slate-400"> / {H}</span></dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <dt className="text-[0.6rem] font-bold uppercase tracking-wider text-slate-400">Relationships</dt>
              <dd className="text-2xl font-black tabular-nums text-eaiq-cyan">{n(rows)}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <dt className="text-[0.6rem] font-bold uppercase tracking-wider text-slate-400">Node types</dt>
              <dd className="text-2xl font-black text-white">{lit.size}</dd>
            </div>
          </dl>

          {/* the answer, in the shape of the question */}
          <div className={`rounded-2xl border p-4 transition-colors duration-500 ${stage >= LAST ? "border-emerald-400/50 bg-emerald-400/10" : "border-white/10 bg-white/5"}`}>
            <p className="flex items-center gap-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-emerald-300">
              <ShieldCheck className="h-4 w-4" /> {stage >= LAST ? "Grounded answer" : "Answering your question"}
            </p>
            <ul className="mt-3 space-y-2.5">
              {t.parts.map((part) => {
                const done = part.steps.length === 0 ? hopsDone || hop >= 0 : hopsDone || (hop >= 0 && Math.max(...part.steps) <= hop);
                return (
                  <li key={part.ask} className={`flex gap-2.5 transition-opacity duration-500 ${done ? "opacity-100" : "opacity-40"}`}>
                    {done ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-300" /> : <span className="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full bg-slate-600" />}
                    <div className="min-w-0">
                      <p className="text-sm font-bold leading-snug text-white">{part.ask}</p>
                      <p className="text-xs leading-snug text-slate-300">{part.gives}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            {stage >= LAST && (
              <>
                <p className="mt-3 border-t border-white/10 pt-3 text-xs text-slate-300">
                  Computed over {n(sc.rows)} relationships. Every figure cites a node ID, and a person approves any action.
                </p>
                <p className="mt-2 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">Result on the reference dataset</p>
                <p className="text-sm font-bold leading-snug text-white">{t.result.headline}</p>
                <p className="mt-3 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">A real fragment from the dataset</p>
                <p className="font-mono text-[0.68rem] leading-relaxed text-slate-200">{t.fragment.text}</p>
                <Link href={`/knowledge-graph/traversal/${t.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-eaiq-cyan hover:underline">
                  Open this traversal <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── the section ───────────── */

type Tab = "traversal" | "ontology" | "blast";

const TABS: { id: Tab; label: string; blurb: string }[] = [
  { id: "traversal", label: "Follow a question", blurb: "Watch a question travel the graph, hop by hop, and come back as a grounded answer." },
  { id: "ontology", label: "Explore the ontology", blurb: "28 types of thing, 41 relationships between them. Click any node." },
  { id: "blast", label: "Blast radius", blurb: "Pick any part of the facility and see everything it would take down with it." },
];

export function WatchItThink() {
  const [tab, setTab] = useState<Tab>("traversal");
  const cur = TABS.find((x) => x.id === tab)!;
  return (
    <div>
      <div role="tablist" aria-label="Ways to watch EAiQ think" className="flex flex-wrap gap-2">
        {TABS.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={tab === x.id}
            type="button"
            onClick={() => setTab(x.id)}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${tab === x.id ? "bg-white text-eaiq-kpmg shadow" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-300">{cur.blurb}</p>

      <div className="mt-6">
        {tab === "traversal" && <Cinematic />}
        {tab === "ontology" && <OntologyExplorer initial="Application" />}
        {tab === "blast" && <GraphDemo />}
      </div>
    </div>
  );
}
