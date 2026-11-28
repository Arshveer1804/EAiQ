"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { DOMAINS, nodeType } from "@/data/eaiqOntology";
import { resolve, traversalEdges, traversalNodes, type Traversal } from "@/data/eaiqTraversals";
import { GraphLegend, OntologyGraph } from "./OntologyGraph";

const n = (x: number) => x.toLocaleString("en-IN");

function Chip({ id }: { id: string }) {
  const t = nodeType(id);
  return (
    <Link href={`/knowledge-graph/ontology/${id}`} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold text-eaiq-deep hover:border-eaiq-bright">
      <i className="h-2 w-2 rounded-full" style={{ background: t ? DOMAINS[t.domain].color : "#999" }} />
      {id}
    </Link>
  );
}

/** Walks a traversal one hop at a time on the ontology graph. */
export function TraversalPlayer({ t }: { t: Traversal }) {
  const steps = resolve(t);
  const [at, setAt] = useState(-1); // -1 = only the start node is lit
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (at >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setAt((v) => v + 1), 1100);
    return () => clearTimeout(id);
  }, [playing, at, steps.length]);

  const cur = at >= 0 ? steps[at] : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr]">
      <div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { if (at >= steps.length - 1) setAt(-1); setPlaying((p) => !p); }} className="inline-flex items-center gap-2 rounded-lg bg-eaiq-bright px-4 py-2 text-sm font-bold text-white hover:bg-eaiq-blue">
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? "Pause" : "Play the traversal"}
          </button>
          <button type="button" disabled={at >= steps.length - 1} onClick={() => { setPlaying(false); setAt((v) => Math.min(steps.length - 1, v + 1)); }} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40">
            <SkipForward className="h-4 w-4" /> Next hop
          </button>
          <button type="button" onClick={() => { setPlaying(false); setAt(-1); }} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        </div>

        <ol className="mt-5 space-y-2">
          <li className={`rounded-xl border p-3 ${at === -1 ? "border-eaiq-bright bg-eaiq-ice" : "border-slate-200 bg-white"}`}>
            <button type="button" className="w-full text-left" onClick={() => { setPlaying(false); setAt(-1); }}>
              <p className="text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">Start</p>
              <p className="font-bold text-eaiq-deep">{t.start} <span className="font-normal text-slate-500">· {t.startNote}</span></p>
            </button>
          </li>
          {steps.map((s) => (
            <li key={s.index} className={`rounded-xl border p-3 transition-colors ${at === s.index ? "border-eaiq-bright bg-eaiq-ice" : s.index < at ? "border-slate-200 bg-slate-50" : "border-slate-200 bg-white opacity-70"}`}>
              <button type="button" className="w-full text-left" onClick={() => { setPlaying(false); setAt(s.index); }}>
                <p className="flex flex-wrap items-center gap-1.5 text-sm">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-eaiq-bright text-[0.65rem] font-black text-white">{s.index + 1}</span>
                  <b className="text-eaiq-deep">{s.from}</b>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <code className="rounded bg-slate-100 px-1.5 text-[0.7rem] font-bold text-slate-700">{s.dir === "in" ? "←" : ""}{s.edge}{s.dir === "out" ? "→" : ""}</code>
                  <b className="text-eaiq-deep">{s.to}</b>
                </p>
                <p className="mt-1 text-xs leading-snug text-slate-600">{s.note}</p>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <OntologyGraph highlightNodes={traversalNodes(t, at)} highlightEdges={traversalEdges(t, at)} height={520} />
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          {cur ? (
            <>
              <p className="text-[0.65rem] font-bold uppercase tracking-wider text-eaiq-bright">Hop {cur.index + 1} of {steps.length} · Level 3</p>
              <p className="mt-1 text-lg font-black text-eaiq-deep">{cur.from} {cur.dir === "out" ? "→" : "←"} {cur.to} <span className="text-sm font-bold text-slate-500">via {cur.edge}</span></p>
              <p className="mt-1 text-sm text-slate-700">{cur.note}</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-500">Relationships of this type in the dataset</dt><dd className="text-xl font-black text-eaiq-deep">{n(cur.rows)}</dd></div>
                <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-500">A real example from the dataset</dt><dd className="font-mono text-xs font-bold text-eaiq-deep">{cur.example ? `${cur.example[0]} → ${cur.example[1]}` : "n/a"}</dd></div>
              </dl>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">Open a type: <Chip id={cur.from} /> <Chip id={cur.to} /></p>
            </>
          ) : (
            <p className="text-sm text-slate-600"><b className="text-eaiq-deep">Press play.</b> The graph lights up one hop at a time: this is the path the query walks. Click any hop to jump to it.</p>
          )}
        </div>
      </div>
      <GraphLegend className="lg:col-span-2" />
    </div>
  );
}
