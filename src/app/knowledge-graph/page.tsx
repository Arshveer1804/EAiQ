import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Reveal } from "@/components/eaiq/Reveal";
import { CtaLink, Heading, Kicker, PageHero, Takeaway } from "@/components/eaiq/ui";
import { OntologyExplorer } from "@/components/eaiq/kg/OntologyExplorer";
import { DOMAINS, FACT_TABLES, NODE_TYPES, ONTOLOGY_STATS as S, type Domain } from "@/data/eaiqOntology";
import { TRAVERSALS, resolve, scale } from "@/data/eaiqTraversals";
import { DESIGNED_NODES, GROUPS, type GroupId } from "@/data/eaiqOntologyV3";
import { ANSWERED, DEFINED } from "@/data/eaiqQuestions";
import { KgNav } from "@/components/eaiq/kg/KgNav";

export const metadata: Metadata = {
  title: "EAiQ Knowledge graph: one ontology for the facility and the IT estate",
  description: "28 populated node types, 41 relationship types and 17,901 relationships, plus defined types for trust, people and delivery, and the questions they answer.",
};

const n = (x: number) => x.toLocaleString("en-IN");

export default function KnowledgeGraphPage() {
  const stats: [string, string][] = [
    [n(S.nodes), "nodes in the graph"],
    [n(S.edges), "relationships"],
    [`${S.nodeTypes} · ${S.edgeTypes}`, "node types · relationship types"],
    [`${n(S.integrityChecks)} · ${S.violations}`, "integrity checks · violations"],
    ["6.56M", "fact rows hanging off the graph"],
    [`+${DESIGNED_NODES.length}`, "defined types for trust, people and delivery"],
  ];
  const maxFacts = Math.max(...FACT_TABLES.map((f) => f.rows));

  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Knowledge graph" }]}
        kicker="Ontology · knowledge graph · traversal"
        title={<>One graph for the facility <span className="text-eaiq-cyan">and the IT estate.</span></>}
        keywords={["Ontology", "Knowledge graph", "Graph traversal", "Observability", "AIOps", "Root cause analysis"]}
        lead="Power feeds, racks, tenants, applications, code, cloud and regulations live in one connected graph. A question that crosses all of them becomes a path through it."
      >
        <CtaLink href="#ontology">Explore the ontology</CtaLink>
        <CtaLink href="#traversals" variant="ghost">Walk a traversal</CtaLink>
        <CtaLink href="/knowledge-graph/questions" variant="ghost">Questions it answers</CtaLink>
      </PageHero>
      <KgNav current="/knowledge-graph" />

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-6 py-8 lg:grid-cols-6">
          {stats.map(([big, small]) => (
            <div key={small} className="lg:border-l lg:border-slate-200 lg:pl-6 first:lg:border-0 first:lg:pl-0">
              <p className="text-3xl font-black tracking-tight text-eaiq-kpmg">{big}</p>
              <p className="mt-1 text-sm text-slate-600">{small}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 01 ontology */}
      <section id="ontology" className="scroll-mt-16 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="01">The ontology</Kicker>
          <Heading>Every kind of thing in the estate, and how each one connects.</Heading>
          <p className="mt-5 max-w-3xl text-lg text-slate-600">
            An ontology is the map of the graph: the types of thing that exist and the relationships allowed between them.
            Click any node to see what it holds and what it connects to, then open its own page.
          </p>
          <div className="mt-10"><OntologyExplorer initial="Rack" /></div>
        </div>
      </section>

      {/* 02 domains */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="02">How it is organised</Kicker>
          <Heading>Seven domains, one bridge from the application down to the power feed.</Heading>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(DOMAINS) as Domain[]).map((d, i) => {
              const types = NODE_TYPES.filter((t) => t.domain === d);
              const total = types.reduce((a, t) => a + t.rows, 0);
              return (
                <Reveal key={d} delay={(i % 3) * 0.06}>
                  <div className="h-full rounded-2xl border border-slate-200 p-5" style={{ borderTopColor: DOMAINS[d].color, borderTopWidth: 4 }}>
                    <p className="text-lg font-black text-eaiq-deep">{DOMAINS[d].label}</p>
                    <p className="mt-1 text-sm text-slate-600">{DOMAINS[d].blurb}</p>
                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-slate-500">{n(total)} nodes · {types.length} types</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {types.map((t) => (
                        <Link key={t.id} href={`/knowledge-graph/ontology/${t.id}`} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-eaiq-deep hover:bg-eaiq-ice">
                          {t.id} <span className="font-normal text-slate-500">{n(t.rows)}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <Takeaway>
            The bridge is what makes EAiQ different: an application runs as components, on servers, in racks, behind power
            feeds. Tools that see only one side cannot answer “which applications does this feed take down?”.
          </Takeaway>
        </div>
      </section>

      {/* 03 traversals */}
      <section id="traversals" className="eaiq-grid relative scroll-mt-16 bg-eaiq-navy py-24 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="03" dark>Traversal paths</Kicker>
          <Heading dark>A question is a path. Watch the graph walk it.</Heading>
          <p className="mt-5 max-w-3xl text-lg text-slate-300">
            Each traversal below is a real walk over the relationships in the ontology: the same hops EAiQ&apos;s agents run
            before an engine computes the answer and a person approves it.
          </p>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {TRAVERSALS.map((t, i) => {
              const sc = scale(t);
              const chain = [t.start, ...resolve(t).slice(0, 4).map((s) => s.to)];
              return (
                <Reveal key={t.slug} delay={(i % 2) * 0.06}>
                  <Link href={`/knowledge-graph/traversal/${t.slug}`} className="group flex h-full flex-col rounded-2xl border border-white/15 bg-white/5 p-6 transition-colors hover:bg-white/10">
                    <p className={`text-[0.65rem] font-black uppercase tracking-[0.2em] ${t.pack === "dc" ? "text-eaiq-cyan" : "text-emerald-300"}`}>{t.pack === "dc" ? "Data center" : "Enterprise"}</p>
                    <p className="mt-2 text-xl font-black leading-snug">{t.question}</p>
                    <p className="mt-3 flex flex-wrap items-center gap-1 text-xs font-bold text-slate-300">
                      {chain.map((c, k) => (
                        <span key={k} className="flex items-center gap-1">{k > 0 && <ArrowRight className="h-3 w-3 text-slate-500" />}{c}</span>
                      ))}
                    </p>
                    <p className="mt-auto pt-4 text-sm text-slate-300">{t.steps.length} hops · {sc.edgeTypes} relationship types · {n(sc.rows)} relationships in scope</p>
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-eaiq-cyan">Walk this path <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 04 questions */}
      <section className="bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="04">What it can answer</Kicker>
          <Heading>{ANSWERED.length} questions answered on the reference dataset, {DEFINED.length} more defined.</Heading>
          <p className="mt-5 max-w-3xl text-lg text-slate-600">Each one crosses systems that normally never meet, and each result is computed by the engine.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[1, 21, 9].map((id) => {
              const q = ANSWERED.find((x) => x.id === id)!;
              return (
                <Link key={id} href={`/knowledge-graph/questions#q${id}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-lg">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-eaiq-bright">Q{id}</p>
                  <p className="mt-2 text-lg font-black leading-snug text-eaiq-deep">{q.question}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{q.result}</p>
                  <p className="mt-4 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">See the question <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
                </Link>
              );
            })}
          </div>
          <div className="mt-8"><CtaLink href="/knowledge-graph/questions" variant="solid">All {ANSWERED.length + DEFINED.length} questions</CtaLink></div>
        </div>
      </section>

      {/* 05 facts */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="05">Facts at scale</Kicker>
          <Heading>The graph is the spine. 6.56 million fact rows hang off it.</Heading>
          <p className="mt-5 max-w-3xl text-lg text-slate-600">
            Telemetry, alerts, tickets, billing, pipeline runs and service calls all link back to graph nodes, and roll-ups reconcile to them.
          </p>
          <div className="mt-10 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">Fact table</th><th className="px-4 py-3">Rows</th><th className="px-4 py-3">Links to the graph</th></tr>
              </thead>
              <tbody>
                {FACT_TABLES.map((f) => (
                  <tr key={f.name} className="border-t border-slate-100 align-top">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-eaiq-deep">{f.name}</td>
                    <td className="w-56 px-4 py-3">
                      <p className="font-bold text-eaiq-deep">{n(f.rows)}</p>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-eaiq-bright" style={{ width: `${(f.rows / maxFacts) * 100}%` }} /></div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{f.links}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 06 additions */}
      <section id="additions" className="scroll-mt-32 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="06">Defined additions</Kicker>
          <Heading>{DESIGNED_NODES.length} more types, for trust, people, delivery and depth.</Heading>
          <p className="mt-5 max-w-3xl text-lg text-slate-600">
            The 28 types above are populated in the reference dataset. These are defined in the same ontology and filled from a client&apos;s own systems:
            approvals, on-call, deployments and gates, the 12 estate measures, and more.
          </p>
          <div className="mt-12 space-y-8">
            {(Object.keys(GROUPS) as GroupId[]).map((g) => (
              <div key={g} className="rounded-2xl border border-slate-200 bg-white p-6" style={{ borderLeftColor: GROUPS[g].color, borderLeftWidth: 4 }}>
                <p className="text-xl font-black text-eaiq-deep">{GROUPS[g].label}</p>
                <p className="mt-1 text-sm text-slate-600">{GROUPS[g].blurb}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {DESIGNED_NODES.filter((d) => d.group === g).map((d) => (
                    <Link key={d.id} href={`/knowledge-graph/ontology/${d.id}`} className="rounded-md bg-violet-50 px-2.5 py-1.5 text-sm font-bold text-violet-700 ring-1 ring-violet-300 hover:bg-white">{d.id}</Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <CtaLink href="/knowledge-graph/trust" variant="solid">Trust and audit</CtaLink>
            <CtaLink href="/knowledge-graph/coverage" variant="solid">What each feature reads</CtaLink>
          </div>
        </div>
      </section>

      {/* 07 validated */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="07">Validated, and honest about limits</Kicker>
          <Heading>{n(S.integrityChecks)} integrity checks. {S.violations} violations.</Heading>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="flex items-center gap-2 text-lg font-black text-eaiq-deep"><ShieldCheck className="h-5 w-5 text-emerald-600" /> What was checked</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                <li>Power and cooling chains are reachable, and the A and B sides stay separate</li>
                <li>Every application connects down to a server, rack, power panel and feed</li>
                <li>Rack load equals the sum of its servers, hour by hour</li>
                <li>Billed kWh equals metered kWh, cloud bills reconcile to application cost</li>
                <li>Every incident follows its deployment, every alert cascade has a root</li>
                <li>Reviewed by a data specialist and a facilities owner, and corrected where they found defects</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <p className="text-lg font-black text-eaiq-deep">What it is not</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                <li>The data is synthetic, anchored to real endoflife.date and FOCUS 1.0 sources</li>
                <li>Costs, prices, rates and failure patterns are invented, and some cases are planted so answers can be checked</li>
                <li>Regulation nodes are labels to confirm with a compliance owner</li>
                <li>The enterprise-side rules still need review by an enterprise architect, a FinOps lead and a compliance owner</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <CtaLink href="/platform" variant="solid">The intelligence layer</CtaLink>
            <CtaLink href="/features" variant="solid">All features</CtaLink>
          </div>
        </div>
      </section>
    </EaiqShell>
  );
}
