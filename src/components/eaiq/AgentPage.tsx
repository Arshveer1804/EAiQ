import Link from "next/link";
import { ArrowLeft, ArrowRight, Cog, ExternalLink, UserCheck, Users, Check } from "lucide-react";
import { Reveal } from "./Reveal";
import { CtaLink, Heading, Kicker, PageHero } from "./ui";
import { AGENTS, PACKS, agentPath, agentsByPack, type EaiqAgent } from "@/data/eaiq";
import { FEATURES } from "@/data/eaiqFeatures";
import { findAgentExtras } from "@/data/eaiqAgentExtras";
import { AgentConsole, Capabilities, DayTimeline, KpiStrip, ReadsAndTerms } from "./AgentSections";

export function AgentPage({ agent }: { agent: EaiqAgent }) {
  const pack = PACKS[agent.pack];
  const siblings = agentsByPack(agent.pack);
  const i = siblings.findIndex((a) => a.code === agent.code);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const extras = findAgentExtras(agent.code);
  const askedBy = AGENTS.filter((a) => a.code !== agent.code && a.asks.includes(agent.code));

  return (
    <>
      <PageHero
        crumbs={[
          { label: "EAiQ", href: "/" },
          { label: pack.label, href: pack.base },
          { label: `${agent.code} ${agent.name}` },
        ]}
        title={agent.headline}
        lead={agent.does}
      >
        <CtaLink href={`${agentPath(agent)}/demo`}>Open the live workflow</CtaLink>
        <span className={`rounded-full px-4 py-1.5 text-sm font-black text-white ${pack.chip}`}>{agent.code}</span>
        <span className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-semibold">{agent.name}</span>
        {agent.note && (
          <span className="rounded-full bg-amber-400/20 px-4 py-1.5 text-sm font-bold text-amber-200">{agent.note}</span>
        )}
      </PageHero>

      {extras && <KpiStrip kpis={extras.kpis} />}

      {/* problem + what it does */}
      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-2">
          <Reveal>
            <Kicker>The problem</Kicker>
            <p className="text-2xl font-bold leading-snug text-eaiq-deep">{agent.problem}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <Kicker>What {agent.code} does</Kicker>
            <p className="text-2xl font-bold leading-snug text-eaiq-deep">{agent.does}</p>
            <p className="mt-4 text-slate-600">
              Gemini explains inside each agent. The orchestrator writes every answer, and specialists never call it back.
            </p>
          </Reveal>
        </div>
      </section>

      {extras && <AgentConsole extras={extras} label={`${agent.code} ${agent.name}`} />}
      {extras && <Capabilities extras={extras} />}
      {extras && <DayTimeline extras={extras} code={agent.code} />}

      {/* workflow */}
      <section className={extras ? "bg-white py-20" : "bg-slate-50 py-20"}>
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>The workflow</Kicker>
          <Heading>From signal to a decision a person can stand behind.</Heading>
          <ol className="mt-12 grid gap-4 md:grid-cols-5">
            {agent.workflow.map((s, idx) => {
              const gate = s.t === "Human gate";
              return (
                <Reveal key={s.t} delay={idx * 0.06}>
                  <li className={`relative h-full list-none rounded-2xl border p-5 ${gate ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-white"}`}>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black text-white ${gate ? "bg-orange-500" : "bg-eaiq-bright"}`}>
                      {gate ? <UserCheck className="h-4 w-4" /> : idx + 1}
                    </span>
                    <p className="mt-3 text-lg font-extrabold text-eaiq-deep">{s.t}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.d}</p>
                    {idx < agent.workflow.length - 1 && (
                      <ArrowRight className="absolute -right-3.5 top-1/2 z-10 hidden h-6 w-6 rounded-full bg-slate-50 p-1 text-eaiq-bright md:block" />
                    )}
                  </li>
                </Reveal>
              );
            })}
          </ol>
          <div className="mt-8 rounded-2xl border-l-4 border-eaiq-bright bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-eaiq-bright">{agent.scenario.label}</p>
            <p className="mt-1 text-xl font-semibold text-eaiq-deep">{agent.scenario.text}</p>
          </div>
        </div>
      </section>

      {extras && <ReadsAndTerms extras={extras} />}

      {/* anatomy */}
      <section className="eaiq-grid relative bg-eaiq-navy py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker dark>Under the hood</Kicker>
          <Heading dark>One job. One engine. A person who decides.</Heading>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              { icon: Cog, t: "The engine computes", d: agent.engine },
              { icon: Users, t: "Works with", d: agent.asks },
              { icon: UserCheck, t: "A person decides", d: agent.person },
            ].map((c, idx) => (
              <Reveal key={c.t} delay={idx * 0.08}>
                <div className="h-full rounded-2xl border border-white/15 bg-white/5 p-6">
                  <c.icon className="h-7 w-7 text-eaiq-cyan" strokeWidth={1.6} />
                  <p className="mt-4 text-xl font-black">{c.t}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {askedBy.length > 0 && (
            <p className="mt-6 text-sm text-slate-400">
              Asked by:{" "}
              {askedBy.map((a, idx) => (
                <span key={a.code}>
                  {idx > 0 && ", "}
                  <Link href={agentPath(a)} className="font-semibold text-eaiq-cyan hover:underline">
                    {a.code} {a.name}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      </section>

      {/* features + proof + live */}
      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-8">
            <Kicker>Features it powers</Kicker>
            <ul className="mt-2 space-y-3">
              {agent.features.map((f) => {
                const feat = FEATURES.find((x) => x.name.toLowerCase() === f.toLowerCase());
                return (
                  <li key={f} className="flex items-start gap-2.5 text-lg font-bold text-eaiq-deep">
                    <Check className="mt-1 h-5 w-5 flex-shrink-0 text-eaiq-bright" />
                    {feat ? <Link href={`/features/${feat.slug}`} className="hover:text-eaiq-bright hover:underline">{f}</Link> : f}
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-600">
              <b className="text-slate-800">Outcome:</b> {agent.proof}
            </p>
          </div>

          <div className="rounded-2xl bg-eaiq-ice p-8">
            <Kicker>See it in action</Kicker>
            <Link
              href={`${agentPath(agent)}/demo`}
              className="mb-4 flex items-center justify-between rounded-xl bg-eaiq-bright px-5 py-4 font-bold text-white transition-colors hover:bg-eaiq-blue"
            >
              Open the {agent.code} live workflow
              <ArrowRight className="h-4 w-4" />
            </Link>
            {agent.live?.length ? (
              <>
                <p className="text-slate-700">
                  Or open a related live console from the same suite.
                </p>
                <div className="mt-4 space-y-3">
                  {agent.live.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="flex items-center justify-between rounded-xl border border-eaiq-bright/30 bg-white px-5 py-4 font-bold text-eaiq-deep transition-shadow hover:shadow-lg"
                    >
                      {l.label}
                      <ExternalLink className="h-4 w-4 text-eaiq-bright" />
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-slate-700">
                Open the live workflow to run this agent from the question to the approved decision, with the human gate and the audit log.
              </p>
            )}
            <div className="mt-6">
              <CtaLink href="/platform" variant="solid">
                See the intelligence layer
              </CtaLink>
            </div>
          </div>
        </div>
      </section>

      {/* prev / next */}
      <section className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6">
          {prev ? (
            <Link href={agentPath(prev)} className="flex items-center gap-2 font-bold text-eaiq-deep hover:text-eaiq-bright">
              <ArrowLeft className="h-4 w-4" /> {prev.code} {prev.name}
            </Link>
          ) : (
            <span />
          )}
          <Link href={pack.base} className="text-sm font-semibold text-slate-500 hover:text-eaiq-bright">
            All {pack.label.toLowerCase()} agents
          </Link>
          {next ? (
            <Link href={agentPath(next)} className="flex items-center gap-2 font-bold text-eaiq-deep hover:text-eaiq-bright">
              {next.code} {next.name} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <span />
          )}
        </div>
      </section>
    </>
  );
}
