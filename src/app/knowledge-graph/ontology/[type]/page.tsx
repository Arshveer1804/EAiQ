import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { CtaLink, Kicker, PageHero } from "@/components/eaiq/ui";
import { OntologyGraph } from "@/components/eaiq/kg/OntologyGraph";
import { DOMAINS, EDGE_TYPES, NODE_TYPES, nodeType } from "@/data/eaiqOntology";
import { TRAVERSALS, traversalNodes } from "@/data/eaiqTraversals";

export function generateStaticParams() {
  return NODE_TYPES.map((t) => ({ type: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const t = nodeType((await params).type);
  return t ? { title: `EAiQ ontology — ${t.id}`, description: t.desc } : {};
}

const n = (x: number) => x.toLocaleString("en-IN");

export default async function TypePage({ params }: { params: Promise<{ type: string }> }) {
  const t = nodeType((await params).type);
  if (!t) notFound();
  const out = EDGE_TYPES.filter((e) => e.from === t.id);
  const inn = EDGE_TYPES.filter((e) => e.to === t.id && e.from !== t.id);
  const near = new Set<string>([t.id, ...out.map((e) => e.to), ...inn.map((e) => e.from)]);
  const used = TRAVERSALS.filter((tr) => traversalNodes(tr).has(t.id));
  const dom = DOMAINS[t.domain];
  const idx = NODE_TYPES.findIndex((x) => x.id === t.id);
  const prev = NODE_TYPES[(idx + NODE_TYPES.length - 1) % NODE_TYPES.length];
  const next = NODE_TYPES[(idx + 1) % NODE_TYPES.length];

  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Knowledge graph", href: "/knowledge-graph" }, { label: "Ontology", href: "/knowledge-graph#ontology" }, { label: t.id }]}
        kicker={`${dom.label} · node type`}
        title={t.id}
        lead={t.desc}
      >
        <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">{n(t.rows)} nodes</span>
        <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">{t.props.length} properties</span>
        <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">{out.length + inn.length} relationship types</span>
      </PageHero>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Kicker>Its neighbourhood</Kicker>
            <OntologyGraph only={near} selected={t.id} height={460} />
            <p className="mt-2 text-xs text-slate-500">{t.id} and the types it connects to. The full ontology is on the <Link href="/knowledge-graph#ontology" className="font-bold text-eaiq-bright hover:underline">knowledge graph page</Link>.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Kicker>Properties</Kicker>
            <ul className="divide-y divide-slate-100 text-sm">
              {t.props.map((p, i) => (
                <li key={p} className="flex items-center gap-3 py-1.5"><span className="w-6 text-xs text-slate-400">{i + 1}</span><code className="font-mono text-xs font-bold text-eaiq-deep">{p}</code></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>Relationships · Level 3</Kicker>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">Direction</th><th className="px-4 py-3">Relationship</th><th className="px-4 py-3">Connected type</th><th className="px-4 py-3">Rows</th><th className="px-4 py-3">A real example</th></tr>
              </thead>
              <tbody>
                {[...out.map((e) => ({ e, dir: "out" as const })), ...inn.map((e) => ({ e, dir: "in" as const }))].map(({ e, dir }) => {
                  const other = dir === "out" ? e.to : e.from;
                  return (
                    <tr key={e.name + dir} className="border-t border-slate-100">
                      <td className="px-4 py-3 text-xs font-bold text-slate-500">{dir === "out" ? `${t.id} →` : `→ ${t.id}`}</td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-eaiq-deep">{e.name}{e.props.length ? <span className="font-normal text-slate-500"> ({e.props.join(", ")})</span> : null}</td>
                      <td className="px-4 py-3"><Link href={`/knowledge-graph/ontology/${other}`} className="font-bold text-eaiq-bright hover:underline">{other}</Link></td>
                      <td className="px-4 py-3">{n(e.rows)}</td>
                      <td className="px-4 py-3 font-mono text-[0.7rem] text-slate-600">{e.example ? `${e.example[0]} → ${e.example[1]}` : ""}</td>
                    </tr>
                  );
                })}
                {out.length + inn.length === 0 && <tr><td className="px-4 py-3 text-slate-500" colSpan={5}>No relationships.</td></tr>}
              </tbody>
            </table>
          </div>

          {used.length > 0 && (
            <div className="mt-10">
              <Kicker>Traversals that walk through {t.id} · Level 4</Kicker>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {used.map((tr) => (
                  <Link key={tr.slug} href={`/knowledge-graph/traversal/${tr.slug}`} className="group rounded-2xl border border-slate-200 p-5 transition-shadow hover:shadow-lg">
                    <p className="font-black text-eaiq-deep">{tr.question}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">Walk this path <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-sm font-bold">
            <Link href={`/knowledge-graph/ontology/${prev.id}`} className="text-eaiq-deep hover:text-eaiq-bright">← {prev.id}</Link>
            <CtaLink href="/knowledge-graph" variant="solid">Back to the ontology</CtaLink>
            <Link href={`/knowledge-graph/ontology/${next.id}`} className="text-eaiq-deep hover:text-eaiq-bright">{next.id} →</Link>
          </div>
        </div>
      </section>
    </EaiqShell>
  );
}
