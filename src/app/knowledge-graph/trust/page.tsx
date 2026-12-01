import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Bot, Cog, UserCheck, Workflow } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Reveal } from "@/components/eaiq/Reveal";
import { CtaLink, Heading, Kicker, PageHero, Takeaway } from "@/components/eaiq/ui";
import { KgNav } from "@/components/eaiq/kg/KgNav";
import { DESIGNED_NODES, GROUPS, ORIGINS, RULES, type GroupId } from "@/data/eaiqOntologyV3";

export const metadata: Metadata = {
  title: "EAiQ Knowledge graph: trust, audit and approval",
  description: "How facts, answers and approvals are records in the graph, so every figure can be reproduced and every action waits for a person.",
};

const STEPS = [
  { Icon: Workflow, t: "The orchestrator plans", d: "One front door turns the question into a plan and picks the agents. No request goes past two agents.", node: "Answer" },
  { Icon: Cog, t: "The engine runs", d: "A function computes every figure from the graph and writes it as a Fact, with its version and a hash of its inputs.", node: "Fact" },
  { Icon: Bot, t: "Gemini writes around fact IDs", d: "The model receives fact IDs and wording to explain. It may quote nothing else.", node: "Answer" },
  { Icon: BadgeCheck, t: "The number check", d: "Every numeral in the text is matched to a Fact the answer used. A stray number rejects the answer and a template takes its place.", node: "Answer" },
  { Icon: UserCheck, t: "A person approves", d: "A proposed change becomes an Approval, with the approver, the time and the reason. EAiQ changes nothing by itself.", node: "Approval" },
];

const TRUST_GROUPS: GroupId[] = ["trust", "people"];

export default function TrustPage() {
  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Knowledge graph", href: "/knowledge-graph" }, { label: "Trust and audit" }]}
        kicker="Trust and audit"
        title={<>Every answer can be traced. <span className="text-eaiq-cyan">Every action waits for a person.</span></>}
        keywords={["Audit", "Governance", "Grounded answers", "Human approval", "Observability"]}
        lead="Trust is not a promise in the interface. Facts, answers and approvals are records in the same graph as the plant and the code, so any number can be reproduced and any decision can be found."
      >
        <CtaLink href="#trace">See how an answer is built</CtaLink>
        <CtaLink href="/knowledge-graph/questions" variant="ghost">Questions it answers</CtaLink>
      </PageHero>
      <KgNav current="/knowledge-graph/trust" />

      {/* 01 trace */}
      <section id="trace" className="scroll-mt-32 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="01">How an answer is built</Kicker>
          <Heading>Five steps, each one leaving a record.</Heading>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.05}>
                <div className="relative h-full rounded-2xl border border-slate-200 p-5">
                  <span className="absolute -top-3 left-5 rounded-full bg-eaiq-kpmg px-2.5 py-0.5 text-xs font-black text-white">{i + 1}</span>
                  <s.Icon className="h-6 w-6 text-eaiq-bright" />
                  <p className="mt-3 font-black leading-snug text-eaiq-deep">{s.t}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.d}</p>
                  <Link href={`/knowledge-graph/ontology/${s.node}`} className="mt-3 inline-block rounded-md bg-violet-50 px-2 py-1 text-xs font-bold text-violet-700 ring-1 ring-violet-300 hover:bg-white">{s.node}</Link>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-eaiq-navy p-6 font-mono text-sm text-slate-200">
              <p className="mb-3 font-sans font-black text-white">Example Fact record</p>
              <dl className="space-y-1.5">
                {[
                  ["kind", "figure"],
                  ["value", "40"],
                  ["unit", "racks"],
                  ["computed_by", "single_path_racks v1"],
                  ["input_hash", "9f3c…a1"],
                  ["about", "MUM1-PDU-H1-A2"],
                  ["origin", "derived"],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 text-eaiq-cyan">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <p className="mt-4 font-sans text-xs text-slate-400">Illustrative. The answer says “40 racks” only because this Fact says so.</p>
            </div>
            <div className="rounded-2xl border-2 border-orange-300 bg-orange-50 p-6">
              <p className="flex items-center gap-2 text-lg font-black text-eaiq-deep"><UserCheck className="h-5 w-5 text-orange-600" /> Writes are records, not actions</p>
              <p className="mt-3 text-slate-800">
                An agent can only <b>propose</b>: an ITSM change, a pull request, a rollback, a waiver, a retirement.
                A person turns the proposal into an Approval. The approval names the approver, the time, the outcome and the reason, and it links to the thing it approved.
              </p>
              <p className="mt-3 text-slate-800">Declined approvals are kept too, so the trail shows what was proposed and refused.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 02 records */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="02">The records</Kicker>
          <Heading>Who, what and when, as node types.</Heading>
          <div className="mt-12 space-y-10">
            {TRUST_GROUPS.map((g) => (
              <div key={g}>
                <p className="flex items-baseline gap-3 text-2xl font-black text-eaiq-deep" style={{ borderLeft: `4px solid ${GROUPS[g].color}`, paddingLeft: 12 }}>
                  {GROUPS[g].label} <span className="text-base font-normal text-slate-600">{GROUPS[g].blurb}</span>
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {DESIGNED_NODES.filter((n) => n.group === g).map((n) => (
                    <Link key={n.id} href={`/knowledge-graph/ontology/${n.id}`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-lg">
                      <p className="text-lg font-black text-eaiq-deep">{n.id}</p>
                      <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-600">{n.desc}</p>
                      <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 03 origins */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="03">Where a statement comes from</Kicker>
          <Heading>Four origins, so a guess never looks like a fact.</Heading>
          <p className="mt-4 max-w-3xl text-slate-600">Every node and relationship carries one of these, plus a confidence and its evidence where it applies.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ORIGINS.map((o) => (
              <div key={o.id} className="rounded-2xl border border-slate-200 p-5">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-eaiq-bright">{o.id}</p>
                <p className="mt-1 text-xl font-black text-eaiq-deep">{o.label}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{o.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 04 rules */}
      <section className="eaiq-grid relative bg-eaiq-navy py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker n="04" dark>Seven rules</Kicker>
          <Heading dark>How the graph is kept honest.</Heading>
          <ol className="mt-12 grid gap-4 md:grid-cols-2">
            {RULES.map((r, i) => (
              <li key={r.t} className="flex gap-4 rounded-2xl border border-white/15 bg-white/5 p-5">
                <span className="text-3xl font-black text-eaiq-cyan/70">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="font-black">{r.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">{r.d}</p>
                </div>
              </li>
            ))}
          </ol>
          <Takeaway dark>
            The point is not that the model is careful. The point is that it has no way to be anything else: it can only quote facts, and it can only propose.
          </Takeaway>
          <div className="mt-8 flex flex-wrap gap-3">
            <CtaLink href="/knowledge-graph/coverage" variant="solid">Feature coverage</CtaLink>
            <CtaLink href="/platform" variant="ghost">The intelligence layer</CtaLink>
          </div>
        </div>
      </section>
    </EaiqShell>
  );
}
