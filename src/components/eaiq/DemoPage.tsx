import { Suspense } from "react";
import { Reveal } from "./Reveal";
import { CtaLink, Crumbs } from "./ui";
import { DemoBanner } from "./demos/kit";
import { DEMOS } from "./demos";
import { PACKS, agentPath, type EaiqAgent } from "@/data/eaiq";

export function DemoPage({ agent }: { agent: EaiqAgent }) {
  const Demo = DEMOS[agent.code];
  const pack = PACKS[agent.pack];
  return (
    <>
      <section className="eaiq-grid relative overflow-hidden bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg py-12 text-white">
        <div className="relative mx-auto max-w-7xl px-6">
          <Crumbs
            items={[
              { label: "EAiQ", href: "/" },
              { label: pack.label, href: pack.base },
              { label: `${agent.code} ${agent.name}`, href: agentPath(agent) },
              { label: "Live workflow" },
            ]}
          />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-eaiq-cyan">Live workflow · {agent.code}</p>
          <h1 className="mt-2 max-w-4xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">{agent.headline}</h1>
          <p className="mt-3 max-w-2xl text-slate-300">{agent.scenario.text}</p>
        </div>
      </section>
      <section className="bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl space-y-5 px-6">
          <DemoBanner />
          <Reveal>{Demo ? <Suspense fallback={null}><Demo /></Suspense> : null}</Reveal>
          <div className="flex flex-wrap gap-3 pt-4">
            <CtaLink href={agentPath(agent)} variant="solid">Back to the {agent.code} workflow</CtaLink>
            <CtaLink href="/platform" variant="solid">See the intelligence layer</CtaLink>
          </div>
        </div>
      </section>
    </>
  );
}
