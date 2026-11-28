"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowLeft, ArrowUpRight } from "lucide-react";
import { DOMAINS, EDGE_TYPES, nodeType } from "@/data/eaiqOntology";
import { TRAVERSALS, traversalNodes } from "@/data/eaiqTraversals";
import { GraphLegend, OntologyGraph } from "./OntologyGraph";

const n = (x: number) => x.toLocaleString("en-IN");

/** The detail card for one node type: what it is, how big, what it holds, and what it connects to. */
export function TypePanel({ id, onSelect }: { id: string; onSelect?: (id: string) => void }) {
  const t = nodeType(id);
  if (!t) return null;
  const out = EDGE_TYPES.filter((e) => e.from === id);
  const inn = EDGE_TYPES.filter((e) => e.to === id && e.from !== id);
  const used = TRAVERSALS.filter((tr) => traversalNodes(tr).has(id));
  const dom = DOMAINS[t.domain];
  const Pick = ({ target, children }: { target: string; children: React.ReactNode }) =>
    onSelect ? (
      <button type="button" onClick={() => onSelect(target)} className="font-bold text-eaiq-bright hover:underline">{children}</button>
    ) : (
      <Link href={`/knowledge-graph/ontology/${target}`} className="font-bold text-eaiq-bright hover:underline">{children}</Link>
    );
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="flex items-center gap-2 text-[0.65rem] font-black uppercase tracking-[0.2em]" style={{ color: dom.color }}>
        <i className="h-2.5 w-2.5 rounded-full" style={{ background: dom.color }} /> {dom.label} · Level 2
      </p>
      <p className="mt-1 text-2xl font-black text-eaiq-deep">{t.id}</p>
      <p className="text-sm font-semibold text-slate-500">{n(t.rows)} nodes in the graph</p>
      <p className="mt-3 text-sm leading-relaxed text-slate-700">{t.desc}</p>

      <p className="mb-1.5 mt-4 text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">Properties ({t.props.length})</p>
      <div className="flex flex-wrap gap-1.5">
        {t.props.map((p) => (
          <span key={p} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[0.68rem] text-slate-700">{p}</span>
        ))}
      </div>

      <p className="mb-1.5 mt-4 text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">Connects to</p>
      <ul className="space-y-1 text-sm">
        {out.map((e) => (
          <li key={e.name} className="flex flex-wrap items-center gap-1.5 text-slate-700">
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            <code className="text-xs font-bold text-slate-500">{e.name}</code>
            <Pick target={e.to}>{e.to}</Pick>
            <span className="text-xs text-slate-400">{n(e.rows)}</span>
          </li>
        ))}
        {inn.map((e) => (
          <li key={e.name} className="flex flex-wrap items-center gap-1.5 text-slate-700">
            <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
            <Pick target={e.from}>{e.from}</Pick>
            <code className="text-xs font-bold text-slate-500">{e.name}</code>
            <span className="text-xs text-slate-400">{n(e.rows)}</span>
          </li>
        ))}
      </ul>

      {used.length > 0 && (
        <>
          <p className="mb-1.5 mt-4 text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">Walked by these traversals</p>
          <div className="flex flex-wrap gap-1.5">
            {used.map((tr) => (
              <Link key={tr.slug} href={`/knowledge-graph/traversal/${tr.slug}`} className="rounded-md border border-eaiq-bright/30 bg-eaiq-ice px-2 py-1 text-xs font-bold text-eaiq-blue hover:bg-white">
                {tr.title.split(":")[0]}
              </Link>
            ))}
          </div>
        </>
      )}

      <Link href={`/knowledge-graph/ontology/${t.id}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-eaiq-bright hover:underline">
        Open the {t.id} page <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

/** Graph on the left, the selected type's panel on the right. */
export function OntologyExplorer({ initial = "Rack" }: { initial?: string }) {
  const [sel, setSel] = useState<string | null>(initial);
  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <OntologyGraph selected={sel} onSelect={setSel} height={600} />
        <div>
          {sel ? (
            <TypePanel id={sel} onSelect={setSel} />
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
              <p className="font-black text-eaiq-deep">Click any node.</p>
              <p className="mt-1">Each circle is a type of thing in the estate. Size shows how many of them exist. Lines are the relationships between types.</p>
            </div>
          )}
        </div>
      </div>
      <GraphLegend className="mt-5" />
    </div>
  );
}
