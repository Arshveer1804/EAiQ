import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Reveal } from "@/components/eaiq/Reveal";
import { CtaLink, Heading, Kicker, PageHero } from "@/components/eaiq/ui";
import { FEATURES, type FeaturePack } from "@/data/eaiqFeatures";

export const metadata: Metadata = {
  title: `EAiQ Features: ${FEATURES.length} features, one platform`,
  description: "Every EAiQ feature states what the user gets and the outcome to expect.",
};

const GROUPS: { pack: FeaturePack; title: string; sub: string; bar: string }[] = [
  { pack: "dc", title: "Data center", sub: "The facility, for operators", bar: "bg-eaiq-bright" },
  { pack: "ent", title: "Enterprise", sub: "The estate, for IT leaders", bar: "bg-emerald-600" },
  { pack: "shared", title: "Platform features both suites share", sub: "Built once", bar: "bg-slate-600" },
];

export default function FeaturesPage() {
  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Features" }]}
        kicker="What you get"
        title={<>{FEATURES.length} features. <span className="text-eaiq-cyan">One platform.</span></>}
        keywords={["Observability", "AIOps", "SRE", "FinOps", "ITOM", "Digital twin"]}
        lead="Every feature states what the user gets and the outcome to expect. Open any feature to see the agents behind it and try it."
      >
        <CtaLink href="#dc">Data center</CtaLink>
        <CtaLink href="#ent" variant="ghost">Enterprise</CtaLink>
      </PageHero>

      {GROUPS.map((g, gi) => {
        const items = FEATURES.filter((f) => f.pack === g.pack);
        return (
          <section key={g.pack} id={g.pack} className={`scroll-mt-16 py-20 ${gi % 2 ? "bg-slate-50" : "bg-white"}`}>
            <div className="mx-auto max-w-7xl px-6">
              <Kicker>{g.sub} · {items.length}</Kicker>
              <Heading>{g.title}</Heading>
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((f, i) => (
                  <Reveal key={f.slug} delay={(i % 3) * 0.05}>
                    <Link href={`/features/${f.slug}`} className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-xl">
                      <div className={`mb-4 h-1 w-12 rounded-full ${g.bar}`} />
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-extrabold leading-snug text-eaiq-deep">{f.name}</h3>
                        {f.note && <span className="flex-shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase text-amber-800">{f.note}</span>}
                      </div>
                      <p className="mt-3 line-clamp-4 flex-1 text-sm leading-relaxed text-slate-600">{f.gets}</p>
                      <p className="mt-4 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">
                        Open feature <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </p>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </EaiqShell>
  );
}
