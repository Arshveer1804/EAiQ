import Link from "next/link";
import { findAgentByCode, agentPath } from "@/data/eaiq";
import { designedNode } from "@/data/eaiqOntologyV3";
import { nodeType } from "@/data/eaiqOntology";

const ITEMS = [
  { href: "/knowledge-graph", label: "Overview" },
  { href: "/knowledge-graph#ontology", label: "Ontology" },
  { href: "/knowledge-graph#traversals", label: "Traversals" },
  { href: "/knowledge-graph/questions", label: "Questions" },
  { href: "/knowledge-graph/coverage", label: "Feature coverage" },
  { href: "/knowledge-graph/trust", label: "Trust and audit" },
];

/** Sub-navigation shared by every knowledge-graph page. */
export function KgNav({ current }: { current: string }) {
  return (
    <nav aria-label="Knowledge graph" className="sticky top-[57px] z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6 py-2">
        {ITEMS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
              i.href === current ? "bg-eaiq-kpmg text-white" : "text-slate-600 hover:bg-slate-100 hover:text-eaiq-deep"
            }`}
          >
            {i.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** A node type as a small link chip. Types in the reference dataset are blue, defined additions are violet. */
export function TypeChip({ id }: { id: string }) {
  const live = Boolean(nodeType(id));
  const known = live || Boolean(designedNode(id));
  const cls = live
    ? "bg-eaiq-ice text-eaiq-blue hover:bg-white ring-1 ring-eaiq-bright/30"
    : "bg-violet-50 text-violet-700 hover:bg-white ring-1 ring-violet-300";
  return known ? (
    <Link href={`/knowledge-graph/ontology/${id}`} className={`rounded-md px-2 py-1 text-xs font-bold ${cls}`}>{id}</Link>
  ) : (
    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">{id}</span>
  );
}

/** Agent code chips linking to the agent page. */
export function AgentChips({ codes }: { codes: string[] }) {
  return (
    <>
      {codes.map((c) => {
        const a = findAgentByCode(c);
        return a ? (
          <Link key={c} href={agentPath(a)} title={a.name} className="rounded-md bg-slate-900 px-2 py-1 text-xs font-black text-white hover:bg-eaiq-kpmg">{c}</Link>
        ) : (
          <span key={c} className="rounded-md bg-slate-900 px-2 py-1 text-xs font-black text-white">{c}</span>
        );
      })}
    </>
  );
}
