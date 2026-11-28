import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Cog, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Reveal } from "@/components/eaiq/Reveal";
import { CtaLink, Heading, Kicker, PageHero } from "@/components/eaiq/ui";
import { TraversalPlayer } from "@/components/eaiq/kg/TraversalPlayer";
import { findAgentByCode, agentPath } from "@/data/eaiq";
import { TRAVERSALS, findTraversal, resolve, scale } from "@/data/eaiqTraversals";

export function generateStaticParams() {
  return TRAVERSALS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = findTraversal((await params).slug);
  return t ? { title: `EAiQ traversal — ${t.title}`, description: t.question } : {};
}

const n = (x: number) => x.toLocaleString("en-IN");

export default async function TraversalPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = findTraversal((await params).slug);
  if (!t) notFound();
  const sc = scale(t);
  const steps = resolve(t);
  const agents = t.agents.map((c) => findAgentByCode(c)).filter((a): a is NonNullable<typeof a> => Boolean(a));
  const others = TRAVERSALS.filter((x) => x.slug !== t.slug).slice(0, 3);

  const pipeline = [
    { icon: Workflow, name: "Orchestrator", does: "Plans the question and chooses the specialist agents. The only door in.", chip: "plan" },
    ...agents.map((a) => ({ icon: Sparkles, name: `${a.code} ${a.name}`, does: a.does, chip: "agent" })),
    { icon: Workflow, name: "Graph traversal", does: `${steps.length} hops over ${sc.edgeTypes} relationship types: ${n(sc.rows)} relationships in scope.`, chip: "graph" },
    { icon: Cog, name: "Engine", does: t.engine, chip: "engine" },
    { icon: CheckCircle2, name: "Critic", does: "Checks the evidence is enough. If a hop came back thin, it asks for another before answering.", chip: "check" },
    { icon: ShieldCheck, name: "Grounding validator", does: "Every figure must cite a node ID. Anything ungrounded is removed from the answer.", chip: "check" },
  ];

  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Knowledge graph", href: "/knowledge-graph" }, { label: "Traversals", href: "/knowledge-graph#traversals" }, { label: t.title.split(":")[0] }]}
        kicker={`${t.pack === "dc" ? "Data center" : "Enterprise"} traversal`}
        title={t.question}
        lead={t.why}
      >
        <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">{steps.length} hops</span>
        <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">{sc.nodeTypes} node types</span>
        <span className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold">{n(sc.rows)} relationships in scope</span>
      </PageHero>

      {/* pipeline */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>How EAiQ answers it</Kicker>
          <Heading>Six steps from question to a grounded answer.</Heading>
          <div className="mt-10 grid gap-3 md:grid-cols-2">
            {pipeline.map((p, i) => (
              <Reveal key={p.name} delay={(i % 2) * 0.05}>
                <div className="flex h-full items-start gap-3 rounded-xl border border-emerald-300 bg-white p-4">
                  <i className="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full bg-emerald-500" />
                  <p.icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-eaiq-bright" strokeWidth={1.6} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center justify-between gap-2 font-extrabold text-eaiq-deep">{p.name}<span className="text-[0.65rem] font-black uppercase tracking-wider text-emerald-600">Done</span></p>
                    <p className="text-sm leading-snug text-slate-600">{p.does}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">A person approves any action that follows. EAiQ itself changes nothing.</p>
        </div>
      </section>

      {/* the answer, part by part */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>Reading the question</Kicker>
          <Heading>The question, part by part.</Heading>
          <p className="mt-4 max-w-3xl text-slate-600">Each part of the question is answered by specific hops through the graph. Nothing in the answer comes from anywhere else.</p>
          <ol className="mt-10 grid gap-4 md:grid-cols-2">
            {t.parts.map((part, i) => (
              <li key={part.ask} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="flex items-start gap-3 text-lg font-black text-eaiq-deep">
                  <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-eaiq-bright text-sm font-black text-white">{i + 1}</span>
                  {part.ask}
                </p>
                <p className="mt-2 text-sm text-slate-700">{part.gives}</p>
                <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-500">
                  {part.steps.length === 0 ? (
                    <span className="rounded bg-white px-2 py-1 ring-1 ring-slate-200">Starting node: {t.start}</span>
                  ) : (
                    part.steps.map((k) => (
                      <span key={k} className="rounded bg-white px-2 py-1 ring-1 ring-slate-200">
                        Hop {k + 1}: {steps[k].from} {steps[k].dir === "out" ? "→" : "←"} <code>{steps[k].edge}</code> {steps[k].dir === "out" ? "→" : "←"} {steps[k].to}
                      </span>
                    ))
                  )}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-xl border border-eaiq-bright/30 bg-white p-5 text-sm text-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-eaiq-bright">Result on the reference dataset</p>
            <p className="mt-1 text-lg font-black text-eaiq-deep">{t.result.headline}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {t.result.lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
            <p className="mt-3 text-xs text-slate-500">Computed by the engine over the synthetic v2.4 dataset: 7,202 nodes and 17,901 relationships. Illustrative, not client data.</p>
          </div>
          <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-800">
            <b className="text-emerald-800">A real fragment from the dataset:</b> <span className="font-mono text-xs">{t.fragment.text}</span>
          </p>
        </div>
      </section>

      {/* player */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>The traversal path</Kicker>
          <Heading>Walk it hop by hop.</Heading>
          <div className="mt-10"><TraversalPlayer t={t} /></div>
        </div>
      </section>

      {/* gql + returns */}
      <section className="eaiq-grid relative bg-eaiq-navy py-16 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <Kicker dark>The query</Kicker>
            <p className="mb-3 text-sm text-slate-300">Graph query language over Spanner Graph. An illustrative query shape: relationship names are real, and property names come from the ontology.</p>
            <pre className="overflow-x-auto rounded-2xl border border-white/15 bg-black/30 p-5 text-xs leading-relaxed text-cyan-100"><code>{t.gql}</code></pre>
          </div>
          <div>
            <Kicker dark>What comes back</Kicker>
            <ul className="space-y-3">
              {t.returns.map((r) => (
                <li key={r.node} className="rounded-xl border border-white/15 bg-white/5 p-4">
                  <Link href={`/knowledge-graph/ontology/${r.node}`} className="font-black text-eaiq-cyan hover:underline">{r.node}</Link>
                  <p className="mt-1 font-mono text-[0.7rem] text-slate-300">{r.fields}</p>
                </li>
              ))}
            </ul>
            {t.note && <p className="mt-4 rounded-xl bg-amber-400/15 p-3 text-xs font-semibold text-amber-100">{t.note}</p>}
          </div>
        </div>
      </section>

      {/* links */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>Level 4 · See it in the product</Kicker>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {agents.map((a) => (
              <div key={a.code} className="rounded-2xl border border-slate-200 p-5">
                <p className="text-lg font-black text-eaiq-deep">{a.code} {a.name}</p>
                <p className="mt-1 text-sm text-slate-600">{a.does}</p>
                <div className="mt-3 flex gap-4 text-sm font-bold">
                  <Link href={agentPath(a)} className="text-eaiq-bright hover:underline">Workflow →</Link>
                  <Link href={`${agentPath(a)}/demo`} className="text-eaiq-bright hover:underline">Live workflow →</Link>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-12">
            <Kicker>More traversals</Kicker>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              {others.map((o) => (
                <Link key={o.slug} href={`/knowledge-graph/traversal/${o.slug}`} className="group rounded-2xl border border-slate-200 p-5 transition-shadow hover:shadow-lg">
                  <p className="font-black text-eaiq-deep">{o.question}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">Walk this path <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-10"><CtaLink href="/knowledge-graph" variant="solid">Back to the knowledge graph</CtaLink></div>
        </div>
      </section>
    </EaiqShell>
  );
}
