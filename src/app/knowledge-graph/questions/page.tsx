import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Reveal } from "@/components/eaiq/Reveal";
import { CtaLink, Heading, Kicker, PageHero } from "@/components/eaiq/ui";
import { AgentChips, KgNav, TypeChip } from "@/components/eaiq/kg/KgNav";
import { ANSWERED, DEFINED, type KgQuestion } from "@/data/eaiqQuestions";

export const metadata: Metadata = {
  title: "EAiQ Knowledge graph: the questions it answers",
  description: "26 questions answered over the reference dataset, with the result of each, and 8 more the ontology additions are built to answer.",
};

const PACK = { dc: "Data center", ent: "Enterprise", both: "Both suites" } as const;

function Card({ q, i }: { q: KgQuestion; i: number }) {
  const answered = Boolean(q.result);
  return (
    <Reveal delay={(i % 2) * 0.05}>
      <div id={`q${q.id}`} className="flex h-full scroll-mt-32 flex-col rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-eaiq-kpmg px-2 py-0.5 text-xs font-black text-white">Q{q.id}</span>
          <span className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-slate-500">{PACK[q.pack]}</span>
          {!answered && <span className="ml-auto rounded-full bg-violet-100 px-2.5 py-0.5 text-[0.65rem] font-black uppercase tracking-wider text-violet-700">Defined</span>}
        </div>
        <p className="mt-3 text-lg font-black leading-snug text-eaiq-deep">{q.question}</p>
        {answered ? (
          <p className="mt-3 rounded-xl bg-emerald-50 p-4 text-sm leading-relaxed text-slate-800">
            <b className="text-emerald-800">Result on the reference dataset: </b>{q.result}
          </p>
        ) : (
          <p className="mt-3 rounded-xl bg-violet-50 p-4 text-sm leading-relaxed text-slate-700">
            The ontology defines everything this question needs. It is answered once the client&apos;s own records fill those types.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">Walks</span>
          {q.nodes.map((n) => <TypeChip key={n} id={n} />)}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">Agents</span>
          <AgentChips codes={q.agents} />
        </div>
        {q.traversal && (
          <Link href={`/knowledge-graph/traversal/${q.traversal}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-eaiq-bright hover:underline">
            Watch the graph walk it <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </Reveal>
  );
}

export default function QuestionsPage() {
  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Knowledge graph", href: "/knowledge-graph" }, { label: "Questions" }]}
        kicker="Questions the graph answers"
        title={<>Ask across the facility <span className="text-eaiq-cyan">and the estate.</span></>}
        keywords={["Root cause analysis", "Blast radius", "Capacity", "FinOps", "Observability", "DORA"]}
        lead="Each question below crosses at least two systems that normally never meet. The engine computes the result from the graph, and a person decides what to do with it."
      >
        <CtaLink href="#answered">See the results</CtaLink>
        <CtaLink href="/knowledge-graph/coverage" variant="ghost">Feature coverage</CtaLink>
      </PageHero>
      <KgNav current="/knowledge-graph/questions" />

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-6 py-8 sm:grid-cols-3">
          {[
            [String(ANSWERED.length), "answered on the reference dataset"],
            [String(DEFINED.length), "more defined by the ontology additions"],
            ["0", "figures written by a model"],
          ].map(([big, small]) => (
            <div key={small} className="sm:border-l sm:border-slate-200 sm:pl-6 first:sm:border-0 first:sm:pl-0">
              <p className="text-3xl font-black tracking-tight text-eaiq-kpmg">{big}</p>
              <p className="mt-1 text-sm text-slate-600">{small}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="answered" className="scroll-mt-32 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="01">Answered</Kicker>
          <Heading>{ANSWERED.length} questions, each with a computed result.</Heading>
          <p className="mt-4 max-w-3xl text-slate-600">
            The reference dataset is synthetic: 7,202 nodes and 17,901 relationships across six data centers and three enterprises.
            Results are computed by the engine over that data and are illustrative, not client figures.
          </p>
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {ANSWERED.map((q, i) => <Card key={q.id} q={q} i={i} />)}
          </div>
        </div>
      </section>

      <section id="defined" className="scroll-mt-32 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="02">Defined</Kicker>
          <Heading>Questions about trust, people and delivery.</Heading>
          <p className="mt-4 max-w-3xl text-slate-600">
            These need the added types: facts, answers, approvals, people, deployments, gates and measures. Each one is a plain graph question once those records exist.
          </p>
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {DEFINED.map((q, i) => <Card key={q.id} q={q} i={i} />)}
          </div>
          <div className="mt-12 flex flex-wrap gap-3">
            <CtaLink href="/knowledge-graph/trust" variant="solid">How answers are proved</CtaLink>
            <CtaLink href="/knowledge-graph#traversals" variant="solid">Walk a traversal</CtaLink>
          </div>
        </div>
      </section>
    </EaiqShell>
  );
}
