import Link from "next/link";
import { ArrowRight, Cog, UserCheck } from "lucide-react";
import { Reveal } from "./Reveal";
import { CtaLink, Heading, Kicker, PageHero, Takeaway } from "./ui";
import { PACKS, agentPath, agentsByPack, findAgentByCode, type Pack } from "@/data/eaiq";

export interface StoryBeat {
  when: string;
  title: string;
  body: string;
  agent: string; // agent code
}

export function PackPage({
  pack,
  title,
  lead,
  storyKicker,
  storyHeading,
  beats,
  closing,
  kpis,
  keywords,
}: {
  pack: Exclude<Pack, "shared">;
  title: React.ReactNode;
  lead: string;
  storyKicker: string;
  storyHeading: string;
  beats: StoryBeat[];
  closing: string;
  kpis: { big: string; small: string }[];
  keywords?: string[];
}) {
  const meta = PACKS[pack];
  const agents = agentsByPack(pack);

  return (
    <>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: meta.label }]}
        kicker={meta.audience}
        title={title}
        lead={lead}
        keywords={keywords}
      >
        <CtaLink href="#agents">Meet the four agents</CtaLink>
        <CtaLink href="/platform" variant="ghost">
          How the platform works
        </CtaLink>
      </PageHero>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-6 py-8 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.big} className="lg:border-l lg:border-slate-200 lg:pl-6 first:lg:border-0 first:lg:pl-0">
              <p className="text-3xl font-black tracking-tight text-eaiq-kpmg">{k.big}</p>
              <p className="mt-1 text-sm text-slate-600">{k.small}</p>
            </div>
          ))}
        </div>
      </section>

      {/* story */}
      <section className="bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>{storyKicker}</Kicker>
          <Heading>{storyHeading}</Heading>
          <div className="mt-14 space-y-5">
            {beats.map((b, i) => {
              const a = findAgentByCode(b.agent)!;
              return (
                <Reveal key={b.title} delay={0.04}>
                  <Link
                    href={agentPath(a)}
                    className="group grid items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg md:grid-cols-[9rem_1fr_auto]"
                  >
                    <div>
                      <p className={`text-4xl font-black ${meta.accent} opacity-70`}>{String(i + 1).padStart(2, "0")}</p>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">{b.when}</p>
                    </div>
                    <div>
                      <p className="text-2xl font-black leading-tight text-eaiq-deep">{b.title}</p>
                      <p className="mt-1 text-slate-600">{b.body}</p>
                    </div>
                    <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white ${meta.chip}`}>
                      {a.code} {a.name}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
          <Takeaway>{closing}</Takeaway>
        </div>
      </section>

      {/* agent grid */}
      <section id="agents" className="scroll-mt-16 bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>The agents</Kicker>
          <Heading>Four specialists. One engine each. A person at every gate.</Heading>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {agents.map((a, i) => (
              <Reveal key={a.code} delay={i * 0.06}>
                <Link
                  href={agentPath(a)}
                  className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-shadow hover:shadow-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className={`rounded-md px-2 py-1 text-xs font-black text-white ${meta.chip}`}>{a.code}</span>
                    <p className="text-xl font-extrabold text-eaiq-deep">{a.name}</p>
                    {a.note && (
                      <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase text-amber-800">{a.note}</span>
                    )}
                  </div>
                  <p className="mt-4 text-lg font-bold leading-snug text-eaiq-deep">{a.headline}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{a.does}</p>
                  <div className="mt-5 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-start gap-2"><Cog className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-eaiq-blue" />{a.engine}</p>
                    <p className="flex items-start gap-2"><UserCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-orange-500" />{a.person}</p>
                  </div>
                  <p className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-bold text-eaiq-bright">
                    See the live workflow <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="eaiq-grid relative bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg py-20 text-center text-white">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            {pack === "dc" ? "Ready to see the other half of the estate?" : "Ready to see the facility underneath it?"}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-slate-300">
            {pack === "dc"
              ? "Explore the Enterprise Suite — or go one level deeper into the intelligence layer both suites share."
              : "Explore the Data Center Suite — or go one level deeper into the intelligence layer both suites share."}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <CtaLink href={pack === "dc" ? "/enterprise" : "/data-center"}>
              {pack === "dc" ? "Enterprise Suite" : "Data Center Suite"}
            </CtaLink>
            <CtaLink href="/platform" variant="ghost">The intelligence layer</CtaLink>
          </div>
        </div>
      </section>
    </>
  );
}
