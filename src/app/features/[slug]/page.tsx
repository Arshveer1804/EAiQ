import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, UserCheck } from "lucide-react";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { CtaLink, Heading, Kicker, PageHero } from "@/components/eaiq/ui";
import { FEATURES, findFeature } from "@/data/eaiqFeatures";
import { PACKS, agentPath, findAgentByCode } from "@/data/eaiq";
import { findFeatureDetail } from "@/data/eaiqFeatureDetail";
import { FeatureDeepDive } from "@/components/eaiq/features/FeatureDeepDive";
import { FeatureLive } from "@/components/eaiq/features/FeatureLive";

export function generateStaticParams() {
  return FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = findFeature((await params).slug);
  return f ? { title: `EAiQ feature — ${f.name}`, description: f.gets } : {};
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const f = findFeature((await params).slug);
  if (!f) notFound();

  const agents = f.agents.map((c) => findAgentByCode(c)!).filter(Boolean);
  const first = agents[0];
  const detail = findFeatureDetail(f.slug);
  const related = FEATURES.filter((x) => x.slug !== f.slug && x.pack === f.pack).slice(0, 3);

  return (
    <EaiqShell>
      <PageHero
        crumbs={[{ label: "EAiQ", href: "/" }, { label: "Features", href: "/features" }, { label: detail?.title ?? f.name }]}
        kicker={f.pack === "dc" ? "Data Center Suite" : f.pack === "ent" ? "Enterprise Suite" : "Shared by both suites"}
        title={detail?.title ?? f.name}
        lead={detail?.oneLine ?? f.gets}
      >
        {first ? (
          <CtaLink href={`${agentPath(first)}/demo`}>Try it: {first.code} interactive demo</CtaLink>
        ) : (
          <CtaLink href="/platform">See how the platform delivers it</CtaLink>
        )}
        {f.note && <span className="rounded-full bg-amber-400/20 px-4 py-2 text-sm font-bold text-amber-200">{f.note}</span>}
      </PageHero>

      {detail ? <FeatureDeepDive d={detail} /> : <FeatureLive slug={f.slug} agent={f.agents[0]} title={f.name} />}

      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-8">
            <Kicker>{f.pack === "shared" ? "Built on" : "Proven when"}</Kicker>
            <p className="flex items-start gap-3 text-2xl font-bold leading-snug text-eaiq-deep">
              <Check className="mt-1 h-6 w-6 flex-shrink-0 text-eaiq-bright" /> {f.proof}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-orange-300 bg-orange-50 p-8">
            <Kicker>Always</Kicker>
            <p className="flex items-start gap-3 text-lg font-semibold text-eaiq-deep">
              <UserCheck className="mt-1 h-6 w-6 flex-shrink-0 text-orange-600" />
              Engines compute every figure, a person approves every action, and EAiQ records both.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>Delivered by</Kicker>
          <Heading>{agents.length ? "The agents behind this feature" : "The orchestrator and platform services"}</Heading>
          {agents.length ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {agents.map((a) => (
                <div key={a.code} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className={`rounded-md px-2 py-1 text-xs font-black text-white ${PACKS[a.pack].chip}`}>{a.code}</span>
                    <p className="text-xl font-extrabold text-eaiq-deep">{a.name}</p>
                  </div>
                  <p className="mt-3 text-slate-600">{a.does}</p>
                  <div className="mt-5 flex flex-wrap gap-4 text-sm font-bold">
                    <Link href={agentPath(a)} className="inline-flex items-center gap-1.5 text-eaiq-bright hover:underline">Workflow <ArrowRight className="h-4 w-4" /></Link>
                    <Link href={`${agentPath(a)}/demo`} className="inline-flex items-center gap-1.5 text-eaiq-bright hover:underline">Interactive demo <ArrowRight className="h-4 w-4" /></Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-6 max-w-3xl text-lg text-slate-600">
              This feature comes from the shared platform rather than a single specialist agent. See how the orchestrator, the knowledge graph and the controls fit together.
            </p>
          )}
          <div className="mt-8"><CtaLink href="/platform" variant="solid">The intelligence layer</CtaLink></div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-white py-16">
          <div className="mx-auto max-w-7xl px-6">
            <Kicker>Related features</Kicker>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {related.map((r) => (
                <Link key={r.slug} href={`/features/${r.slug}`} className="rounded-xl border border-slate-200 p-5 font-bold text-eaiq-deep transition-shadow hover:shadow-lg">
                  {r.name}
                  <span className="mt-1 block text-sm font-normal text-slate-600 line-clamp-2">{r.gets}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </EaiqShell>
  );
}
