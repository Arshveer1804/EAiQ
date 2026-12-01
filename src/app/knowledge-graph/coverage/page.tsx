import type { Metadata } from "next";
import Link from "next/link";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { CtaLink, Kicker, PageHero } from "@/components/eaiq/ui";
import { AgentChips, KgNav, TypeChip } from "@/components/eaiq/kg/KgNav";
import { FEATURES, type FeaturePack } from "@/data/eaiqFeatures";
import { COVERAGE } from "@/data/eaiqCoverage";
import { NODE_TYPES } from "@/data/eaiqOntology";
import { DESIGNED_NODES } from "@/data/eaiqOntologyV3";

export const metadata: Metadata = {
  title: "EAiQ Knowledge graph: what each feature reads",
  description: "Every EAiQ feature, the node types it reads from the graph, and the ontology additions it relies on.",
};

const SECTIONS: { pack: FeaturePack; title: string; blurb: string }[] = [
  { pack: "dc", title: "Data center suite", blurb: "Facility health, capacity, maintenance, correlation, change and handover." },
  { pack: "ent", title: "Enterprise suite", blurb: "Portfolio, code and dependencies, releases, production support and the estate scan." },
  { pack: "shared", title: "Shared platform", blurb: "Guarded answers, approval, audit and access. These rely on the trust and people types." },
];

export default function CoveragePage() {
  const rows = FEATURES.map((f) => ({ f, c: COVERAGE[f.slug] ?? { reads: [], adds: [] } }));
  const reading = rows.filter((r) => r.c.reads.length > 0).length;
  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Knowledge graph", href: "/knowledge-graph" }, { label: "Feature coverage" }]}
        kicker="Feature coverage"
        title={<>Every feature is a view <span className="text-eaiq-cyan">onto one graph.</span></>}
        keywords={["Ontology", "Knowledge graph", "Observability", "AIOps", "FinOps", "DevSecOps"]}
        lead="No feature keeps its own copy of the facts. Each one reads the same node types, so a fix in the graph improves every screen that touches it."
      >
        <CtaLink href="#coverage">See the matrix</CtaLink>
        <CtaLink href="/features" variant="ghost">All features</CtaLink>
      </PageHero>
      <KgNav current="/knowledge-graph/coverage" />

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-6 py-8 lg:grid-cols-4">
          {[
            [String(FEATURES.length), "features"],
            [String(NODE_TYPES.length), "types populated in the reference dataset"],
            [String(DESIGNED_NODES.length), "types defined by the ontology additions"],
            [String(reading), "features that read types already populated"],
          ].map(([big, small]) => (
            <div key={small} className="lg:border-l lg:border-slate-200 lg:pl-6 first:lg:border-0 first:lg:pl-0">
              <p className="text-3xl font-black tracking-tight text-eaiq-kpmg">{big}</p>
              <p className="mt-1 text-sm text-slate-600">{small}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="coverage" className="scroll-mt-32 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-eaiq-ice ring-1 ring-eaiq-bright/40" /> Type populated in the reference dataset</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-violet-50 ring-1 ring-violet-300" /> Type defined by the ontology additions</span>
          </div>

          {SECTIONS.map((s, si) => (
            <div key={s.pack} className={si === 0 ? "mt-8" : "mt-14"}>
              <Kicker n={String(si + 1).padStart(2, "0")}>{s.title}</Kicker>
              <p className="mb-4 text-slate-600">{s.blurb}</p>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr><th className="px-4 py-3">Feature</th><th className="px-4 py-3">Agents</th><th className="px-4 py-3">Reads</th><th className="px-4 py-3">Also uses</th></tr>
                  </thead>
                  <tbody>
                    {rows.filter((r) => r.f.pack === s.pack).map(({ f, c }) => (
                      <tr key={f.slug} className="border-t border-slate-100 align-top">
                        <td className="w-64 px-4 py-3">
                          <Link href={`/features/${f.slug}`} className="font-black text-eaiq-deep hover:text-eaiq-bright">{f.name}</Link>
                          {c.note && <p className="mt-1 text-xs text-slate-500">{c.note}</p>}
                        </td>
                        <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{f.agents.length ? <AgentChips codes={f.agents} /> : <span className="text-xs text-slate-500">Orchestrator</span>}</div></td>
                        <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{c.reads.length ? c.reads.map((t) => <TypeChip key={t} id={t} />) : <span className="text-xs text-slate-400">Added types only</span>}</div></td>
                        <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{c.adds.length ? c.adds.map((t) => <TypeChip key={t} id={t} />) : <span className="text-xs text-slate-400">None needed</span>}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div className="mt-12 flex flex-wrap gap-3">
            <CtaLink href="/knowledge-graph/questions" variant="solid">Questions it answers</CtaLink>
            <CtaLink href="/knowledge-graph/trust" variant="solid">Trust and audit</CtaLink>
          </div>
        </div>
      </section>
    </EaiqShell>
  );
}
