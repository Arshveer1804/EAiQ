import { ArrowRight, Check, Cog, Lock, Scale, ScrollText, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { keepBrand } from "./brand";
import Link from "next/link";
import { Reveal } from "./Reveal";
import { CtaLink } from "./ui";
import { agentPath, agentsByPack, type EaiqAgent } from "@/data/eaiq";
import { FEATURES } from "@/data/eaiqFeatures";
import { FeatureShowcase } from "./FeatureShowcase";

function Kicker({ n, children, dark }: { n: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] ${dark ? "text-eaiq-cyan" : "text-eaiq-bright"}`}>
      <span className="text-base font-black tracking-normal opacity-60">{n}</span>
      <span>{keepBrand(children)}</span>
    </p>
  );
}
function Heading({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <h2 className={`max-w-4xl text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl ${dark ? "text-white" : "text-eaiq-deep"}`}>
      {children}
    </h2>
  );
}
function Takeaway({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`mt-12 border-l-4 py-1 pl-5 text-lg font-medium leading-relaxed ${dark ? "border-eaiq-cyan text-slate-200" : "border-eaiq-bright text-slate-700"}`}>
      {children}
    </p>
  );
}

function AgentCard({ a, tone }: { a: EaiqAgent; tone: "dc" | "ent" | "shared" }) {
  const styles = {
    dc: "border-eaiq-bright/40 bg-eaiq-ice",
    ent: "border-emerald-400/50 bg-emerald-50",
    shared: "border-slate-300 bg-white",
  }[tone];
  const chip = { dc: "bg-eaiq-bright", ent: "bg-emerald-600", shared: "bg-slate-600" }[tone];
  return (
    <Link href={agentPath(a)} className={`block rounded-xl border p-4 transition-shadow hover:shadow-lg ${styles}`}>
      <div className="flex items-center gap-2">
        <span className={`rounded px-1.5 py-0.5 text-[0.65rem] font-black text-white ${chip}`}>{a.code}</span>
        <p className="font-extrabold leading-tight text-eaiq-deep">{a.name}</p>
        {a.note && (
          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[0.6rem] font-bold uppercase text-amber-800">{a.note}</span>
        )}
      </div>
      <p className="mt-2 text-sm leading-snug text-slate-600">{a.does}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-eaiq-blue">
        <Cog className="h-3.5 w-3.5 flex-shrink-0" /> <span className="line-clamp-1">{a.engine}</span>
      </p>
    </Link>
  );
}

export function Packs() {
  return (
    <section id="packs" className="scroll-mt-16 bg-slate-50 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="06">Two worlds, one brain</Kicker>
        <Heading>One orchestrator. One knowledge graph. Two suites for two kinds of estate.</Heading>
        <p className="mt-5 max-w-3xl text-lg text-slate-600">
          The facility and the IT estate run on the same brain — only the agents, engines and client
          adapters differ, so a single front door serves both.
        </p>

        <Reveal>
          <div className="mt-12 rounded-2xl bg-eaiq-deep px-6 py-5 text-center text-white shadow-lg">
            <p className="text-lg font-black">Orchestrator · the only door</p>
            <p className="text-sm text-slate-300">
              Plans each request, calls the agents, checks every number against engine facts and writes the answer.
            </p>
          </div>
        </Reveal>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr_1.3fr]">
          <Reveal>
            <div className="h-full rounded-2xl border-2 border-eaiq-bright/40 p-5">
              <p className="mb-1 text-sm font-black uppercase tracking-wider text-eaiq-bright">Data Center Suite</p>
              <p className="mb-4 text-sm text-slate-500">The facility · for operators</p>
              <div className="space-y-3">{agentsByPack("dc").map((a) => <AgentCard key={a.code} a={a} tone="dc" />)}</div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="h-full rounded-2xl border-2 border-slate-300 p-5">
              <p className="mb-1 text-sm font-black uppercase tracking-wider text-slate-600">Shared by both</p>
              <p className="mb-4 text-sm text-slate-500">Built once, used everywhere</p>
              <div className="space-y-3">{agentsByPack("shared").map((a) => <AgentCard key={a.code} a={a} tone="shared" />)}</div>
            </div>
          </Reveal>
          <Reveal delay={0.16}>
            <div className="h-full rounded-2xl border-2 border-emerald-500/40 p-5">
              <p className="mb-1 text-sm font-black uppercase tracking-wider text-emerald-700">Enterprise Suite</p>
              <p className="mb-4 text-sm text-slate-500">The estate · for IT leaders</p>
              <div className="space-y-3">{agentsByPack("ent").map((a) => <AgentCard key={a.code} a={a} tone="ent" />)}</div>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-5 flex items-start gap-4 rounded-2xl border-2 border-orange-300 bg-orange-50 px-6 py-5">
            <UserCheck className="mt-0.5 h-6 w-6 flex-shrink-0 text-orange-600" />
            <div>
              <p className="font-black text-eaiq-deep">Executor and human gate</p>
              <p className="text-sm text-slate-700">
                A person approves in a workflow first. Only then does an ITSM incident or change, a
                pull request or a rollback go out. Nothing runs on the facility.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-10 flex flex-wrap gap-3">
          <CtaLink href="/data-center" variant="solid">Explore the Data Center Suite</CtaLink>
          <CtaLink href="/enterprise" variant="solid">Explore the Enterprise Suite</CtaLink>
        </div>

        <Takeaway>
          Six layers, two suites, one front door — one orchestrator, one Spanner Graph and one set of
          controls serve both.
        </Takeaway>
      </div>
    </section>
  );
}

export function Guardrails() {
  const steps = [
    { icon: Cog, t: "Engines compute", d: "Every figure comes from a deterministic engine on Cloud Run. Same input, same output." },
    { icon: Sparkles, t: "Gemini explains", d: "Gemini writes around engine fact IDs. A stray number is rejected, a template answer is the fallback." },
    { icon: UserCheck, t: "A person approves", d: "Nothing leaves EAiQ until an accountable person signs off in a workflow." },
    { icon: ScrollText, t: "Everything is logged", d: "Inputs, fact IDs, approver and time are stored and exportable as the audit record." },
  ];
  /* Trust layer from the solution blueprint: applied on every call and every layer. */
  const trust = [
    ["Identity", "IAP, IAM, agent IDs"],
    ["Agent registry", "Approved agents and tools"],
    ["Call policy", "Agent Gateway, Model Armor"],
    ["Perimeter", "VPC Service Controls"],
    ["Keys and secrets", "Cloud KMS, Secret Manager"],
    ["Data protection", "Scanned before storage"],
    ["Audit", "Cloud Audit Logs"],
    ["Evaluate and trace", "Agent Evaluation gates each release"],
  ];
  /* Governance controls both suites share, built once. */
  const controls = [
    { t: "Read-only by default", d: "Systems of record are read through governed APIs, connectors and MCP. EAiQ itself changes nothing.", on: "Apigee, Integration Connectors" },
    { t: "One front door", d: "People and other agents reach the platform only through the orchestrator, no request goes past two agents.", on: "Agent Runtime, ADK, Agent Registry" },
    { t: "Approval before action", d: "An ITSM change, pull request or rollback goes out only after a person approves it in a workflow.", on: "Workflows" },
    { t: "Decision log and audit", d: "Every decision is stored with its inputs, fact IDs, approver and time, and exported as the audit record.", on: "AlloyDB, Cloud Audit Logs" },
    { t: "Role-based access", d: "Each user sees only their own sites or applications, each agent has its own identity and approved tools.", on: "IAP, IAM, Agent Identity" },
    { t: "Quality gate", d: "Golden test sets gate every release, and traces flag anomalies before they reach a user.", on: "Agent Evaluation, Agent Observability" },
  ];
  /* Where an accountable person signs off, per the agent cards. */
  const decides = [
    ["D1", "On-call engineer confirms an uncertain cause before any ITSM incident"],
    ["D3", "Maintenance ticket raised only after approval"],
    ["D4", "Approver signs before any ITSM change"],
    ["S2", "A domain expert approves every new graph link"],
    ["E1", "Architect approves each 7R path and TOGAF exception"],
    ["E3", "Owner signs off a release, pipeline change or rollback"],
    ["E4", "Owner chooses which optimization starts"],
  ];
  return (
    <section id="trust" className="eaiq-grid relative scroll-mt-16 bg-eaiq-navy py-24 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="03" dark>Trust, governance and compliance</Kicker>
        <Heading dark>Every number computed by an engine — every action approved by a person.</Heading>
        <p className="mt-5 max-w-3xl text-lg text-slate-300">
          Identity, security, encryption, governance and data sovereignty controls are enforced on
          every call and every layer, so an answer is grounded, traceable and auditable before anyone acts on it.
        </p>

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.08}>
              <div className="relative h-full rounded-2xl border border-white/15 bg-white/5 p-6">
                <s.icon className="h-7 w-7 text-eaiq-cyan" strokeWidth={1.6} />
                <p className="mt-4 text-xl font-black">{s.t}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{s.d}</p>
                {i < steps.length - 1 && (
                  <ArrowRight className="absolute -right-3.5 top-1/2 z-10 hidden h-6 w-6 rounded-full bg-eaiq-navy p-1 text-eaiq-cyan lg:block" />
                )}
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-6">
            <p className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-eaiq-cyan">
              <ShieldCheck className="h-4 w-4" /> Trust on every call and every layer
            </p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {trust.map(([a, b]) => (
                <div key={a} className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <p className="flex items-center gap-1.5 text-sm font-bold"><Lock className="h-3 w-3 text-eaiq-cyan" />{a}</p>
                  <p className="mt-1 text-xs text-slate-400">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <div className="h-full rounded-2xl border border-white/15 bg-white/5 p-6">
              <p className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-eaiq-cyan">
                <Scale className="h-4 w-4" /> Governance controls · built once, used by both suites
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {controls.map((c) => (
                  <div key={c.t} className="rounded-lg border border-white/10 bg-white/5 p-4">
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                      <Check className="h-3.5 w-3.5 text-eaiq-cyan" />{c.t}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{c.d}</p>
                    <p className="mt-2 text-[0.65rem] font-semibold uppercase tracking-wider text-slate-500">Built on · {c.on}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="h-full rounded-2xl border-2 border-orange-300/50 bg-orange-400/5 p-6">
              <p className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-orange-300">
                <UserCheck className="h-4 w-4" /> Where a person decides
              </p>
              <ul className="space-y-2.5">
                {decides.map(([code, text]) => (
                  <li key={code} className="flex items-start gap-3 text-sm text-slate-200">
                    <span className="mt-0.5 rounded bg-white/10 px-1.5 py-0.5 text-[0.65rem] font-black text-white">{code}</span>
                    {text}
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400">
                Access runs on email and Microsoft sign-in with four roles enforced on every server
                route. The audit log exports to CSV, and model usage is tracked by user and feature.
              </p>
            </div>
          </Reveal>
        </div>

        <div className="mt-10">
          <CtaLink href="/platform">See the intelligence layer</CtaLink>
        </div>

        <Takeaway dark>
          EAiQ reads your systems read-only and changes nothing itself — the decision, and the
          accountability, stay with your people.
        </Takeaway>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="01">What you get</Kicker>
        <Heading>From the command center view to the release gates: {FEATURES.length} features.</Heading>
        <p className="mt-5 max-w-3xl text-lg text-slate-600">
          Every feature states what the user gets and the outcome to expect.
        </p>
        <div className="mt-10">
          <FeatureShowcase />
        </div>
      </div>
    </section>
  );
}
