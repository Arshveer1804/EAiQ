import { Bot, Cog, Plug, UserCheck } from "lucide-react";
import { Reveal } from "./Reveal";
import { Heading, Kicker } from "./ui";
import { AgentConsoleTabs } from "./AgentConsoleTabs";
import { CONSOLES } from "./features/consoles";
import { ProductWindow } from "./features/ProductWindow";
import { DEMOS } from "./demos";
import { findFeatureDetail } from "@/data/eaiqFeatureDetail";
import type { AgentExtras, CapKind } from "@/data/eaiqAgentExtras";

const KIND: Record<CapKind, { label: string; Icon: typeof Cog; text: string }> = {
  engine: { label: "Engine computes", Icon: Cog, text: "text-emerald-700" },
  ai: { label: "Gemini explains", Icon: Bot, text: "text-eaiq-bright" },
  people: { label: "A person decides", Icon: UserCheck, text: "text-orange-600" },
};

export function KpiStrip({ kpis }: { kpis: AgentExtras["kpis"] }) {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-y-6 px-6 py-8 sm:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.small} className="sm:border-l sm:border-slate-200 sm:pl-6 first:sm:border-0 first:sm:pl-0">
            <p className="text-3xl font-black tracking-tight text-eaiq-kpmg">{k.big}</p>
            <p className="mt-1 text-sm text-slate-600">{k.small}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The working product window(s): the same consoles the feature pages use. */
export function AgentConsole({ extras, label }: { extras: AgentExtras; label: string }) {
  const tabs = extras.consoles
    .map((slug) => {
      if (slug.startsWith("demo:")) {
        const code = slug.slice(5);
        const Demo = DEMOS[code];
        if (!Demo) return null;
        return {
          id: slug,
          label: "Try it on sample data",
          node: (
            <ProductWindow path={`${code.toLowerCase()}/live-demo`}>
              <div className="bg-slate-50 p-5 text-slate-900"><Demo /></div>
            </ProductWindow>
          ),
        };
      }
      const d = findFeatureDetail(slug);
      const C = d ? CONSOLES[d.console] : undefined;
      if (!d || !C) return null;
      return {
        id: slug,
        label: d.title,
        node: (
          <ProductWindow path={slug}>
            <C />
          </ProductWindow>
        ),
      };
    })
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  if (!tabs.length) return null;
  return (
    <section className="eaiq-grid relative overflow-hidden bg-eaiq-navy pb-24 pt-16 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker dark>{label} at work</Kicker>
        <Heading dark>Open it up and use it.</Heading>
        <p className="mb-8 mt-4 max-w-3xl text-lg text-slate-300">
          This is the working console, running on reference data. Click through it the way an operator would.
        </p>
        <AgentConsoleTabs tabs={tabs} />
      </div>
    </section>
  );
}

export function Capabilities({ extras }: { extras: AgentExtras }) {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker>What it covers</Kicker>
        <Heading>Everything the job needs, and who does each part.</Heading>
        <div className="mt-12 space-y-14">
          {extras.groups.map((g, gi) => (
            <div key={g.title}>
              <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <p className="text-2xl font-black text-eaiq-deep"><span className="mr-2 text-eaiq-bright/60">{String(gi + 1).padStart(2, "0")}</span>{g.title}</p>
                <p className="text-slate-600">{g.blurb}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((c, i) => {
                  const k = KIND[c.kind];
                  return (
                    <Reveal key={c.t} delay={(i % 3) * 0.05}>
                      <div className="flex h-full flex-col rounded-xl border border-slate-200 p-5">
                        <p className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${k.text}`}>
                          <k.Icon className="h-4 w-4" /> {k.label}
                        </p>
                        <p className="mt-3 text-lg font-black leading-snug text-eaiq-deep">{c.t}</p>
                        <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-600">{c.d}</p>
                        {c.term && <p className="mt-3 w-fit rounded-md bg-slate-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-slate-600">{c.term}</p>}
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function DayTimeline({ extras, code }: { extras: AgentExtras; code: string }) {
  const d = findFeatureDetail(extras.consoles[0] ?? "");
  return (
    <section className="bg-slate-50 py-20">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker>A day with {code}</Kicker>
        <Heading>What it looks like when it is working.</Heading>
        <p className="mt-3 text-sm text-slate-500">An illustration on reference data. The times and numbers are examples.</p>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.25fr_1fr]">
          <ol className="relative space-y-6 border-l-2 border-eaiq-bright/30 pl-8">
            {extras.day.map((x, i) => (
              <Reveal key={x.title + i} delay={i * 0.05}>
                <li className="relative">
                  <span className="absolute -left-[2.6rem] top-1 flex h-5 w-5 items-center justify-center rounded-full border-4 border-slate-50 bg-eaiq-bright" />
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-eaiq-bright">{x.when}</p>
                  <p className="text-xl font-black text-eaiq-deep">{x.title}</p>
                  <p className="mt-1 text-slate-700">{x.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          {(d || extras.trace) && (
            <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              {extras.trace && (
                <div className="rounded-2xl bg-eaiq-navy p-6 font-mono text-sm text-white">
                  <p className="mb-3 font-sans font-black">How every answer is built</p>
                  <ol className="space-y-2 text-slate-200">
                    {extras.trace.map((t, i) => (
                      <li key={t} className="flex gap-3"><span className="text-eaiq-cyan">{i + 1}</span>{t}</li>
                    ))}
                  </ol>
                </div>
              )}
              {d && (<>
              <div className="rounded-2xl bg-eaiq-navy p-6 text-white">
                <p className="mb-3 font-black">What EAiQ does on its own</p>
                <ul className="space-y-2 text-sm text-slate-200">
                  {d.auto.map((a) => (
                    <li key={a} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-eaiq-cyan" />{a}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border-2 border-orange-300 bg-orange-50 p-6">
                <p className="mb-2 flex items-center gap-2 font-black text-eaiq-deep"><UserCheck className="h-5 w-5 text-orange-600" /> What stays with people</p>
                <p className="text-slate-800">{d.people}</p>
              </div>
              </>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function ReadsAndTerms({ extras }: { extras: AgentExtras }) {
  return (
    <section className="bg-slate-50 py-20">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <Kicker>What it reads</Kicker>
          <Heading>Works with what you already run.</Heading>
          <p className="mt-4 text-slate-600">Read-only by default, and vendor-neutral: connectors bring in data from any make of equipment and normalise it once.</p>
          <div className="mt-8 space-y-5">
            {extras.reads.map((r) => (
              <div key={r.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-500"><Plug className="h-4 w-4 text-eaiq-bright" /> {r.title}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.items.map((x) => (
                    <span key={x} className="rounded-lg bg-eaiq-ice px-3 py-1.5 text-sm font-semibold text-eaiq-deep">{x}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <Kicker>The terms it works with</Kicker>
          <Heading>Plain words for the numbers.</Heading>
          <dl className="mt-8 space-y-3">
            {extras.terms.map((t) => (
              <div key={t.term} className="rounded-xl border border-slate-200 bg-white p-5">
                <dt className="text-lg font-black text-eaiq-deep">{t.term}</dt>
                <dd className="mt-1 text-sm text-slate-700">{t.plain}</dd>
                <dd className="mt-2 text-xs font-semibold text-eaiq-blue">How EAiQ handles it: <span className="font-normal text-slate-600">{t.how}</span></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
