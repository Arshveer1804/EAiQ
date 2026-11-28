import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { GraphDemo } from "@/components/eaiq/GraphDemo";
import { Reveal } from "@/components/eaiq/Reveal";
import { CtaLink, Heading, Kicker, PageHero, Takeaway } from "@/components/eaiq/ui";
import { STACK, agentPath, agentsByPack } from "@/data/eaiq";

export const metadata: Metadata = {
  title: "EAiQ Platform — knowledge-graph-grounded intelligence on the Gemini stack",
  description: "One knowledge graph, one orchestrator and one set of controls, powered by Google Gemini, Spanner Graph, BigQuery and AlloyDB.",
};

const ANSWER_STEPS = [
  { t: "A question arrives", d: "“What depends on UPS-1?” reaches the orchestrator, the only door for people and other agents." },
  { t: "The orchestrator plans", d: "Gemini Pro plans which agents to call. No request goes past two agents deep." },
  { t: "Engines compute", d: "Deterministic engines on Cloud Run query the Spanner Graph and compute every figure." },
  { t: "Gemini writes", d: "Gemini Flash writes the answer around engine fact IDs. It never invents a number." },
  { t: "Every number is checked", d: "The orchestrator checks each figure against the engine facts. A stray number is rejected, and a template answer is the fallback." },
  { t: "A person decides", d: "If an action follows, a person approves in a workflow before anything leaves EAiQ." },
];

const GEMINI = [
  ["Gemini Pro", "Plans each request"],
  ["Gemini Flash", "Writes the answer"],
  ["Gemini Embedding", "Meaning-based search"],
  ["ADK + Agent Runtime", "Hosts every agent"],
  ["Sessions + Memory Bank", "Keep state across turns"],
  ["Agent Evaluation", "Golden test sets gate each release"],
];

export default function PlatformPage() {
  const shared = agentsByPack("shared");
  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "The platform" }]}
        kicker="The intelligence layer"
        title={<>The layer in the middle that <span className="text-eaiq-cyan">turns data into decisions.</span></>}
        keywords={["Observability", "AIOps", "Knowledge graph", "Ontology", "Root cause analysis", "Digital twin"]}
        lead="One knowledge graph grounds every answer. One orchestrator is the only door. The Gemini stack reasons over it, and a person approves every action."
      >
        <CtaLink href="#graph">See the graph think</CtaLink>
        <CtaLink href="/#packs" variant="ghost">Meet the agents</CtaLink>
      </PageHero>

      {/* graph */}
      <section id="graph" className="eaiq-grid relative scroll-mt-16 bg-eaiq-navy py-24 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="01" dark>Why a knowledge graph</Kicker>
          <Heading dark>Siloed tools see a slice. A graph sees what depends on what.</Heading>
          <p className="mt-5 max-w-3xl text-lg text-slate-300">
            DCIM, BMS and ITSM each hold one part of the story. EAiQ maps them once into a graph of
            relationships, so “what is affected, and who is exposed?” becomes a query, not a meeting.
          </p>
          <div className="mt-10">
            <GraphDemo />
          </div>
          <div className="mt-6">
            <CtaLink href="/knowledge-graph">See the full ontology and traversal paths</CtaLink>
          </div>
          <Takeaway dark>
            The reference facility graph holds 148 components and 220 links, so the same question
            works at real scale: upstream, downstream, path, tenant and redundancy-peer.
          </Takeaway>
        </div>
      </section>

      {/* anatomy of an answer */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="02">Grounded intelligence</Kicker>
          <Heading>Every number computed by an engine. Every answer traceable to a fact.</Heading>
          <ol className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ANSWER_STEPS.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.05}>
                <li className="h-full list-none rounded-2xl border border-slate-200 bg-slate-50 p-6">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-eaiq-bright text-sm font-black text-white">{i + 1}</span>
                  <p className="mt-3 text-lg font-extrabold text-eaiq-deep">{s.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* gemini stack */}
      <section className="bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="03">Powered by the Gemini stack</Kicker>
          <Heading>Five layers, from the experience to the trust controls.</Heading>

          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {GEMINI.map(([a, b]) => (
              <div key={a} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-eaiq-bright" />
                <div>
                  <p className="font-extrabold text-eaiq-deep">{a}</p>
                  <p className="text-sm text-slate-600">{b}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 space-y-3">
            {STACK.map((s) => (
              <div key={s.layer} className="grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[13rem_1fr_auto]">
                <div className={`bg-gradient-to-br ${s.c} px-5 py-4 text-white`}>
                  <span className="text-xs font-bold opacity-70">{s.n} ·</span>{" "}
                  <span className="text-lg font-black uppercase tracking-wide">{s.layer}</span>
                </div>
                <p className="px-5 py-4 text-slate-700">{s.what}</p>
                <div className="flex flex-wrap items-center gap-2 px-5 py-4">
                  {s.tech.map((t) => (
                    <span key={t} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-eaiq-deep">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* shared agents */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="04">Built once, used by both suites</Kicker>
          <Heading>Two shared agents keep the graph and the knowledge honest.</Heading>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {shared.map((a) => (
              <Link key={a.code} href={agentPath(a)} className="group rounded-2xl border border-slate-200 p-7 shadow-sm transition-shadow hover:shadow-xl">
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-slate-600 px-2 py-1 text-xs font-black text-white">{a.code}</span>
                  <p className="text-xl font-extrabold text-eaiq-deep">{a.name}</p>
                  {a.note && <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase text-amber-800">{a.note}</span>}
                </div>
                <p className="mt-4 text-lg font-bold text-eaiq-deep">{a.headline}</p>
                <p className="mt-2 text-sm text-slate-600">{a.does}</p>
                <p className="mt-5 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">
                  See the workflow <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="eaiq-grid relative bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg py-20 text-center text-white">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Two estates — one brain.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-300">
            Start with the facility or the IT estate — the same knowledge graph, orchestrator and controls sit underneath both.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CtaLink href="/data-center">Data Center Suite</CtaLink>
            <CtaLink href="/enterprise" variant="ghost">Enterprise Suite</CtaLink>
          </div>
        </div>
      </section>
    </EaiqShell>
  );
}
