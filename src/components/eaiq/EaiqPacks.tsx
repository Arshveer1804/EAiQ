import { ArrowRight, Cog, Lock, ScrollText, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { Reveal } from "./Reveal";
import { FeatureShowcase } from "./FeatureShowcase";

function Kicker({ n, children, dark }: { n: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] ${dark ? "text-eaiq-cyan" : "text-eaiq-bright"}`}>
      <span className="text-base font-black tracking-normal opacity-60">{n}</span>
      {children}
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

type Agent = { id: string; name: string; does: string; engine: string; note?: string };

const DC_AGENTS: Agent[] = [
  { id: "D1", name: "Correlation and incident", does: "Decides if alarms are one incident, and if the top cause is certain enough.", engine: "Correlation engine" },
  { id: "D2", name: "Capacity and twin", does: "Turns a request into kW, density and racks; asks for what is missing.", engine: "Capacity engine" },
  { id: "D3", name: "Risk", does: "Chooses which assets to scan each hour; holds back when data is too thin.", engine: "Risk engine · BigQuery ML" },
  { id: "D4", name: "Change and switchover", does: "Finds what a change touches, whom to consult and when to stop at NO-GO.", engine: "Switchover engine" },
];
const ENT_AGENTS: Agent[] = [
  { id: "E1", name: "Portfolio and architecture", does: "Gives each application a 7R path and compares its stack with TOGAF.", engine: "7R and TOGAF engines" },
  { id: "E2", name: "Code and dependency", does: "Builds the verified map of components, calls and data flows from code.", engine: "Dependency engine", note: "To confirm" },
  { id: "E3", name: "Pipeline support", does: "Gates releases from commit to production and ties incidents to the change.", engine: "Gate and metrics engines" },
  { id: "E4", name: "Estate scan and optimization", does: "Scores landscape, applications, pipelines and cloud; ranks what to fix first.", engine: "Scan engine · 12 measures" },
];
const SHARED_AGENTS: Agent[] = [
  { id: "S1", name: "Knowledge", does: "Picks the best source, and says so when no match is good enough.", engine: "Gemini Embedding · pgvector" },
  { id: "S2", name: "Graph curator", does: "Finds where an unmapped tag or new document belongs. It only proposes; a person approves every link.", engine: "Document AI · link checks" },
];

function AgentCard({ a, tone }: { a: Agent; tone: "dc" | "ent" | "shared" }) {
  const styles = {
    dc: "border-eaiq-bright/40 bg-eaiq-ice",
    ent: "border-emerald-400/50 bg-emerald-50",
    shared: "border-slate-300 bg-white",
  }[tone];
  const chip = { dc: "bg-eaiq-bright", ent: "bg-emerald-600", shared: "bg-slate-600" }[tone];
  return (
    <div className={`rounded-xl border p-4 ${styles}`}>
      <div className="flex items-center gap-2">
        <span className={`rounded px-1.5 py-0.5 text-[0.65rem] font-black text-white ${chip}`}>{a.id}</span>
        <p className="font-extrabold leading-tight text-eaiq-deep">{a.name}</p>
        {a.note && (
          <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[0.6rem] font-bold uppercase text-amber-800">{a.note}</span>
        )}
      </div>
      <p className="mt-2 text-sm leading-snug text-slate-600">{a.does}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-eaiq-blue">
        <Cog className="h-3.5 w-3.5" /> {a.engine}
      </p>
    </div>
  );
}

export function Packs() {
  return (
    <section id="packs" className="scroll-mt-16 bg-slate-50 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="05">Two packs, one platform</Kicker>
        <Heading>One orchestrator. One knowledge graph. Two packs for two kinds of estate.</Heading>
        <p className="mt-5 max-w-3xl text-lg text-slate-600">
          The facility and the IT estate run on the same brain. Only the agents, engines and client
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
              <p className="mb-1 text-sm font-black uppercase tracking-wider text-eaiq-bright">Data center pack</p>
              <p className="mb-4 text-sm text-slate-500">The facility · for operators</p>
              <div className="space-y-3">{DC_AGENTS.map((a) => <AgentCard key={a.id} a={a} tone="dc" />)}</div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="h-full rounded-2xl border-2 border-slate-300 p-5">
              <p className="mb-1 text-sm font-black uppercase tracking-wider text-slate-600">Shared by both</p>
              <p className="mb-4 text-sm text-slate-500">Built once, used everywhere</p>
              <div className="space-y-3">{SHARED_AGENTS.map((a) => <AgentCard key={a.id} a={a} tone="shared" />)}</div>
            </div>
          </Reveal>
          <Reveal delay={0.16}>
            <div className="h-full rounded-2xl border-2 border-emerald-500/40 p-5">
              <p className="mb-1 text-sm font-black uppercase tracking-wider text-emerald-700">Enterprise pack</p>
              <p className="mb-4 text-sm text-slate-500">The estate · for IT leaders</p>
              <div className="space-y-3">{ENT_AGENTS.map((a) => <AgentCard key={a.id} a={a} tone="ent" />)}</div>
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

        <Takeaway>
          Six layers, two packs, one front door. One orchestrator, one Spanner Graph and one set of
          controls serve both.
        </Takeaway>
      </div>
    </section>
  );
}

export function Guardrails() {
  const steps = [
    { icon: Cog, t: "Engines compute", d: "Every figure comes from a deterministic engine on Cloud Run. Same input, same output." },
    { icon: Sparkles, t: "Gemini explains", d: "Gemini writes around engine fact IDs. A stray number is rejected; a template answer is the fallback." },
    { icon: UserCheck, t: "A person approves", d: "Nothing leaves EAiQ until an accountable person signs off in a workflow." },
    { icon: ScrollText, t: "Everything is logged", d: "Inputs, fact IDs, approver and time are stored and exportable as the audit record." },
  ];
  const trust = [
    ["Identity", "IAP, IAM, agent IDs"],
    ["Agent registry", "Approved agents and tools"],
    ["Call policy", "Gateway, Model Armor"],
    ["Perimeter", "VPC Service Controls"],
    ["Keys and secrets", "KMS, Secret Manager"],
    ["Data protection", "Scan before storage"],
  ];
  return (
    <section id="trust" className="eaiq-grid relative scroll-mt-16 bg-eaiq-navy py-24 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="06" dark>Guarded by design</Kicker>
        <Heading dark>Every number computed by an engine. Every action approved by a person.</Heading>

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
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {trust.map(([a, b]) => (
                <div key={a} className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <p className="flex items-center gap-1.5 text-sm font-bold"><Lock className="h-3 w-3 text-eaiq-cyan" />{a}</p>
                  <p className="mt-1 text-xs text-slate-400">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Takeaway dark>
          EAiQ reads your systems read-only and changes nothing itself. The decision, and the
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
        <Kicker n="07">What you get</Kicker>
        <Heading>From the CEO command view to the release gate: 24 features, each one proven.</Heading>
        <p className="mt-5 max-w-3xl text-lg text-slate-600">
          Every feature states what the user gets and how it is proven, so nothing ships on a promise.
        </p>
        <div className="mt-10">
          <FeatureShowcase />
        </div>
      </div>
    </section>
  );
}
