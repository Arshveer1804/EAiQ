import Link from "next/link";
import { keepBrand } from "./brand";
import {
  Activity,
  AppWindow,
  ArrowRight,
  BrainCircuit,
  Check,
  ClipboardCheck,
  Fan,
  FileCheck2,
  FlaskConical,
  GitBranch,
  Layers,
  Lock,
  Coins,
  Radar,
  Route,
  Scale,
  ScrollText,
  Server,
  ShieldAlert,
  ShieldCheck,
  TrafficCone,
  UserCheck,
  Users,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "./Reveal";
import { TalkToExpert } from "./TalkToExpert";
import { AskHero } from "./AskHero";
import { WatchItThink } from "./WatchItThink";
import { Bridge, KeywordStrip } from "./ui";
import { Packs, Guardrails, Features } from "./EaiqPacks";
import { agentPath, agentsByPack } from "@/data/eaiq";
import { KpmgLogo } from "@/components/ui/KpmgLogo";

/* ───────────────────────── shared pieces ───────────────────────── */

function Kicker({ n, children, dark }: { n?: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p
      className={`mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] ${
        dark ? "text-eaiq-cyan" : "text-eaiq-bright"
      }`}
    >
      {n && <span className="text-base font-black tracking-normal opacity-60">{n}</span>}
      <span>{keepBrand(children)}</span>
    </p>
  );
}

function Heading({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <h2
      className={`max-w-4xl text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl ${
        dark ? "text-white" : "text-eaiq-deep"
      }`}
    >
      {children}
    </h2>
  );
}

function Takeaway({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p
      className={`mt-12 border-l-4 py-1 pl-5 text-lg font-medium leading-relaxed ${
        dark ? "border-eaiq-cyan text-slate-200" : "border-eaiq-bright text-slate-700"
      }`}
    >
      {children}
    </p>
  );
}

/* ───────────────────────── 1 · hero ───────────────────────── */

/* Mirrors the deck's "agentic layer" slide: systems of record feed the AI
 * brain, which returns governed decisions. Facility sources use the data-center
 * accent (blue) and enterprise-estate sources the enterprise accent (green),
 * matching the two packs used across the site. */
type Tone = "dc" | "ent";
interface Pill {
  icon: LucideIcon;
  label: string;
  tone: Tone;
  /** Short frameworks line shown under the label. */
  sub?: string;
  /** Full list, shown on hover. */
  full?: string;
}

const SOURCES: Pill[] = [
  { icon: Server, label: "DCIM", tone: "dc" },
  { icon: Fan, label: "BMS / EMS", tone: "dc" },
  { icon: Activity, label: "Telemetry", tone: "dc" },
  { icon: FileCheck2, label: "Standards & audits", tone: "dc", sub: "ISO · TIA-942", full: "ISO 27001, ISO 22301, ISO 50001, TIA-942" },
  { icon: AppWindow, label: "Applications", tone: "ent" },
  { icon: Layers, label: "IT stack", tone: "ent" },
  { icon: Workflow, label: "Business processes", tone: "ent" },
  { icon: Scale, label: "Compliance & policy", tone: "ent", sub: "TOGAF · DPDPA · ISO · SOC 2", full: "TOGAF, DPDPA, ISO 27001, SOC 2, PCI DSS and more" },
  { icon: GitBranch, label: "Code & CI/CD", tone: "ent" },
  { icon: Coins, label: "Cloud & cost", tone: "ent" },
];
const DECISIONS: Pill[] = [
  { icon: ShieldAlert, label: "Risk", tone: "dc" },
  { icon: Radar, label: "Blast radius", tone: "dc" },
  { icon: FlaskConical, label: "What-if", tone: "dc" },
  { icon: TrafficCone, label: "Go / No-go", tone: "dc" },
  { icon: ClipboardCheck, label: "Change plan", tone: "dc" },
  { icon: FileCheck2, label: "Audit readiness", tone: "dc", sub: "ISO · TIA-942", full: "Audit readiness against ISO 27001, ISO 22301, ISO 50001 and TIA-942" },
  { icon: Scale, label: "Compliance gaps", tone: "ent", sub: "TOGAF · DPDPA · ISO", full: "Gaps against TOGAF, DPDPA, ISO 27001, SOC 2, PCI DSS and more" },
  { icon: Coins, label: "Cost & value", tone: "ent" },
  { icon: Route, label: "7R modernization", tone: "ent" },
];
const RULES: { icon: LucideIcon; label: string }[] = [
  { icon: Lock, label: "Read-only by default" },
  { icon: ShieldCheck, label: "Every figure engine-checked" },
  { icon: UserCheck, label: "A person approves" },
  { icon: ScrollText, label: "Audit trail on every decision" },
];

const TONE: Record<Tone, string> = {
  dc: "border-eaiq-bright/50 bg-eaiq-bright/10 text-eaiq-cyan",
  ent: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300",
};

function PillRow({ p }: { p: Pill }) {
  return (
    <div title={p.full} className={`flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[0.68rem] font-semibold leading-tight backdrop-blur ${TONE[p.tone]}`}>
      <p.icon className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={1.8} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-slate-100">{p.label}</span>
        {p.sub && <span className="block truncate text-[0.56rem] font-medium opacity-80">{p.sub}</span>}
      </span>
    </div>
  );
}

/** Evenly spaced row centres (as a % of the column height) for n rows. */
const rowY = (i: number, n: number) => ((i + 0.5) / n) * 100;

function HeroGraph() {
  const cx = 50;
  const cy = 50;
  const H = 470; // px: ten source rows at ~47px each
  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-2 flex items-end justify-between text-[0.6rem] font-bold uppercase tracking-[0.18em] text-eaiq-cyan/80">
        <span>Systems of record</span>
        <span>Decisions</span>
      </div>

      <div className="relative" style={{ height: H }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="eaiq-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22c7ff" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#22c7ff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={cx} cy={cy} r="22" fill="url(#eaiq-core)" className="eaiq-pulse" />
          {SOURCES.map((n, i) => (
            <path
              key={n.label}
              d={`M 37 ${rowY(i, SOURCES.length)} C 44 ${rowY(i, SOURCES.length)}, 43 ${cy}, ${cx - 8} ${cy}`}
              fill="none"
              stroke={n.tone === "dc" ? "#22c7ff" : "#6ee7b7"}
              strokeOpacity="0.8"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
              className="eaiq-flow"
            />
          ))}
          {DECISIONS.map((n, i) => (
            <path
              key={n.label}
              d={`M ${cx + 8} ${cy} C 57 ${cy}, 56 ${rowY(i, DECISIONS.length)}, 63 ${rowY(i, DECISIONS.length)}`}
              fill="none"
              stroke={n.tone === "dc" ? "#22c7ff" : "#6ee7b7"}
              strokeOpacity="0.8"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
              className="eaiq-flow"
            />
          ))}
        </svg>

        {/* sources */}
        <div className="absolute left-0 top-0 grid h-full w-[37%] items-center" style={{ gridTemplateRows: `repeat(${SOURCES.length}, 1fr)` }}>
          {SOURCES.map((p) => (
            <PillRow key={p.label} p={p} />
          ))}
        </div>

        {/* decisions */}
        <div className="absolute right-0 top-0 grid h-full w-[37%] items-center" style={{ gridTemplateRows: `repeat(${DECISIONS.length}, 1fr)` }}>
          {DECISIONS.map((p) => (
            <PillRow key={p.label} p={p} />
          ))}
        </div>

        {/* the brain */}
        <div className="absolute left-1/2 top-1/2 flex w-[26%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-eaiq-cyan bg-eaiq-deep text-eaiq-cyan shadow-[0_0_40px_rgba(34,199,255,0.35)]">
            <BrainCircuit className="h-10 w-10" strokeWidth={1.4} />
          </div>
          <div className="relative z-10 mt-2 rounded-md bg-eaiq-navy/90 px-2 py-1 ring-1 ring-eaiq-cyan/20">
            <p className="whitespace-nowrap text-xs font-black tracking-wide text-white">EAiQ · AI Brain</p>
            <p className="text-[0.58rem] leading-tight text-slate-300">
              Knowledge graph
              <br />+ domain ontology
            </p>
          </div>
        </div>
      </div>

      <p className="mt-3 flex items-center justify-center gap-4 text-[0.62rem] font-semibold text-slate-300">
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-eaiq-cyan" /> Data center</span>
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-emerald-300" /> Enterprise estate</span>
      </p>

      <div className="mt-4 rounded-xl border border-eaiq-cyan/25 bg-eaiq-deep/60 p-3 backdrop-blur">
        <p className="mb-2 text-center text-[0.6rem] font-bold uppercase tracking-[0.18em] text-eaiq-cyan/80">
          Business rules on every answer
        </p>
        <div className="grid grid-cols-2 gap-2">
          {RULES.map((r) => (
            <span
              key={r.label}
              className="flex items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-[0.7rem] font-semibold text-slate-200"
            >
              <r.icon className="h-3.5 w-3.5 flex-shrink-0 text-eaiq-cyan" strokeWidth={1.8} />
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="eaiq-grid relative overflow-hidden bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg text-white">
      <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-eaiq-bright/30 blur-[120px]" />
      <div className="relative mx-auto grid max-w-7xl items-start gap-12 px-6 py-10 sm:py-14 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-eaiq-cyan/40 bg-eaiq-cyan/10 px-3.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-eaiq-cyan sm:text-xs sm:tracking-[0.2em]">
            <span className="h-2 w-2 rounded-full bg-eaiq-cyan" /> <span className="hidden sm:inline">KPMG EA<span className="normal-case">i</span>Q ·</span> Connected · Intelligent · Resilient
          </p>
          <h1 className="text-[1.9rem] font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            The AI orchestration layer for managing <span className="text-eaiq-cyan">IT assets.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:mt-5 sm:text-lg">
            One knowledge-graph-grounded, auditable view of every asset, risk and change —
            empowering decisions from the assets to the boardroom.
          </p>
          <KeywordStrip items={["Observability", "AIOps", "SRE", "ITOM", "FinOps", "DCIM", "CMDB", "Digital twin"]} className="mt-5" />
          <AskHero />
        </div>
        <div className="hidden lg:block lg:pt-6">
          <HeroGraph />
        </div>
      </div>
    </section>
  );
}

function QuickStart() {
  const steps = [
    { icon: Server, t: "It plugs into what you already run.", d: "Read-only connections to your DCIM, BMS, ITSM, CMDB, APM and observability tools, applications, code, cloud and compliance systems. Nothing to rip out." },
    { icon: BrainCircuit, t: "It maps everything into one knowledge graph.", d: "Which power feed serves which rack, which rack serves which customer, which release touched which service. Mapped once, kept current." },
    { icon: Users, t: "AI agents reason over it. People decide.", d: "Engines compute every number, AI explains it, and a person approves any action." },
  ];
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker>New here? EAiQ in 60 seconds</Kicker>
        <Heading>Your tools each see a slice — EAiQ sees the chain that connects them.</Heading>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.08}>
              <div className="h-full rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-eaiq-bright text-lg font-black text-white">{i + 1}</span>
                  <s.icon className="h-6 w-6 text-eaiq-bright" strokeWidth={1.6} />
                </div>
                <p className="mt-4 text-xl font-extrabold leading-snug text-eaiq-deep">{s.t}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Takeaway>EAiQ doesn&apos;t add another dashboard — it connects the ones you have, and answers the questions no single tool can.</Takeaway>
      </div>
    </section>
  );
}


/* ───────────────────────── 2 · challenge ───────────────────────── */

const CHALLENGES = {
  operators: [
    {
      title: "AI workload densification",
      body: "Enterprise facilities are not designed for rapidly rising GPU power and heat loads.",
      tags: "Power · Rack density · Thermal limits",
    },
    {
      title: "Utilities constraints and bottlenecks",
      body: "Grid access, UPS capacity and cooling architecture constrain time-to-capacity.",
      tags: "Capacity · Cooling · Time to power",
    },
    {
      title: "Fragmented multi-site estate",
      body: "Capacity, alarms and dependencies remain distributed across locations and tools.",
      tags: "Siloed sites · Siloed tools · Inconsistent data",
    },
  ],
  enterprises: [
    {
      title: "Suboptimal correlated operating view",
      body: "DCIM, BMS, ITSM, network and app signals are assessed and analysed in isolation.",
      tags: "Silos · Alarm noise · Observability gaps",
    },
    {
      title: "IT infrastructure modernization gaps",
      body: "Legacy apps and infra need to be modernized or replaced before AI can scale.",
      tags: "Audit · Access · Control drift",
    },
    {
      title: "Reactive incident response",
      body: "With services running 24×7, any AI adoption has to be seamless.",
      tags: "Firefighting · Hand-offs · SRE toil",
    },
  ],
};

function ChallengeCard({ c, i }: { c: (typeof CHALLENGES.operators)[number]; i: number }) {
  return (
    <Reveal delay={i * 0.08}>
      <div className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg">
        <div className="mb-4 h-1 w-12 rounded-full bg-eaiq-bright" />
        <h3 className="text-lg font-extrabold leading-snug text-eaiq-deep">{c.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">{c.body}</p>
        <p className="mt-4 text-xs font-semibold text-eaiq-blue">{c.tags}</p>
      </div>
    </Reveal>
  );
}

function Challenge() {
  return (
    <section id="challenge" className="scroll-mt-16 bg-slate-50 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="01">Why it&apos;s hard</Kicker>
        <Heading>Visibility across systems, blindness across integrated impact.</Heading>
        <div className="mt-8 max-w-3xl rounded-2xl border-l-4 border-eaiq-bright bg-white p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-eaiq-bright">2:14 AM</p>
          <p className="mt-2 text-xl font-semibold leading-snug text-eaiq-deep">
            Alarms are firing across power, cooling and network. Each tool shows its own slice.
            Nobody can say which customers are about to be hit, or what to do first.
          </p>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <p className="mb-4 border-b border-slate-300 pb-2 text-sm font-bold uppercase tracking-wider text-eaiq-deep">
              DC operators{" "}
              <span className="font-normal normal-case tracking-normal text-slate-500">
                · infrastructure, assets and build programmes
              </span>
            </p>
            <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {CHALLENGES.operators.map((c, i) => (
                <ChallengeCard key={c.title} c={c} i={i} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-4 border-b border-slate-300 pb-2 text-sm font-bold uppercase tracking-wider text-eaiq-deep">
              Enterprises{" "}
              <span className="font-normal normal-case tracking-normal text-slate-500">
                · running 24×7 IT and business operations
              </span>
            </p>
            <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {CHALLENGES.enterprises.map((c, i) => (
                <ChallengeCard key={c.title} c={c} i={i} />
              ))}
            </div>
          </div>
        </div>

        <Takeaway>
          Both sides share one common gap: data spread across disconnected systems, managed
          reactively, with missing correlation and no single view of risk and cost.
        </Takeaway>
      </div>
    </section>
  );
}

/* ───────────────────────── 3 · opportunity ───────────────────────── */

function Opportunity() {
  const tools = ["DCIM", "BMS", "Power & UPS", "Cooling & chillers", "Batteries", "ITSM", "APM & observability", "IT ops & apps"];
  return (
    <section id="opportunity" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="02">The missing layer</Kicker>
        <Heading>Tools show the fault, yet none takes the accountability.</Heading>

        <div className="mt-14 space-y-8">
          <Reveal>
            <div className="grid gap-4 lg:grid-cols-[10rem_1fr] lg:gap-8">
              <div>
                <p className="text-lg font-extrabold text-eaiq-deep">Today</p>
                <p className="text-sm italic text-slate-500">Siloed point tools</p>
              </div>
              <div>
                <div className="flex flex-wrap gap-2">
                  {tools.map((t) => (
                    <span
                      key={t}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  Each management tool sees one slice. None links or correlates asset health to
                  business risk, cost or compliance.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="grid gap-4 lg:grid-cols-[10rem_1fr] lg:gap-8">
              <div>
                <p className="text-lg font-extrabold text-eaiq-deep">The gap</p>
                <p className="text-sm italic text-slate-500">Unclaimed whitespace</p>
              </div>
              <div className="rounded-2xl border-2 border-dashed border-eaiq-bright/40 bg-eaiq-ice p-8">
                <p className="text-2xl font-medium leading-snug text-eaiq-deep sm:text-3xl">
                  One <strong className="font-black">knowledge graph</strong> powered AI platform in
                  the middle, managing all the data and giving a{" "}
                  <strong className="font-black">single cockpit view</strong> of the entire data
                  center.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-2 text-sm font-bold">
                  {["Data", "Correlation", "Insights"].map((s, i) => (
                    <span key={s} className="flex items-center gap-2">
                      <span className="rounded-full bg-eaiq-deep px-4 py-1.5 text-white">{s}</span>
                      {i < 2 && <ArrowRight className="h-4 w-4 text-eaiq-bright" />}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="grid gap-4 lg:grid-cols-[10rem_1fr] lg:gap-8">
              <div>
                <p className="text-lg font-extrabold text-eaiq-deep">The prize</p>
                <p className="text-sm italic text-slate-500">Value to be unlocked</p>
              </div>
              <div className="grid gap-8 sm:grid-cols-2">
                {[
                  {
                    who: "For data center operators",
                    pts: ["Compliance made easy", "Live digital twin for each asset", "Faster fault detection and restoration"],
                  },
                  {
                    who: "For enterprises",
                    pts: ["Efficient, uninterrupted operations", "Cost brought under control", "AI adopted without disruption"],
                  },
                ].map((col) => (
                  <div key={col.who} className="border-t-4 border-eaiq-deep pt-4">
                    <p className="text-lg font-extrabold text-eaiq-deep">{col.who}</p>
                    <ul className="mt-3 space-y-2">
                      {col.pts.map((p) => (
                        <li key={p} className="flex items-start gap-2.5 text-slate-700">
                          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-eaiq-bright" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <Takeaway>
          No one owns the layer in the middle: the one that connects every system and turns data
          into decisions. That is where EAiQ plays.
        </Takeaway>
      </div>
    </section>
  );
}

/* ───────────────────────── 4 · solution ───────────────────────── */

function Solution() {
  const sources = ["Power", "Cooling", "Racks", "Tenants", "BMS", "DCIM", "ITSM", "Telemetry", "Applications", "IT stack", "Business processes", "Compliance", "Code & CI/CD", "Cloud cost"];
  const agents = ["Capacity", "Impact", "Correlation", "Predictive risk", "Simulation", "Change"];
  const outcomes = [
    "Observability & risk tracking",
    "Impact and blast radius",
    "Simulation and what-if",
    "Switchover go or no-go",
    "Change plan with evidence",
  ];
  return (
    <section id="solution" className="eaiq-grid scroll-mt-16 bg-eaiq-navy py-24 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="03" dark>Meet EAiQ</Kicker>
        <Heading dark>An agentic layer converting signals into smart decisions without any blind spot.</Heading>

        <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-[1fr_1.6fr_1fr]">
          <Reveal>
            <div className="h-full rounded-2xl border border-white/15 bg-white/5 p-6">
              <p className="text-sm font-bold uppercase tracking-wider text-eaiq-cyan">
                Multiple systems of record
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {sources.map((s) => (
                  <span key={s} className="rounded-full border border-white/20 px-3 py-1 text-sm text-slate-200">
                    {s}
                  </span>
                ))}
              </div>
              <p className="mt-6 text-lg font-extrabold">Live data and change history</p>
              <p className="mt-1 text-sm italic text-slate-400">
                Mapped once into a knowledge graph with relationships.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="h-full rounded-2xl border border-eaiq-cyan/40 bg-gradient-to-b from-eaiq-bright/20 to-transparent p-6">
              <div className="rounded-xl border border-white/20 bg-white/5 p-4 text-center">
                <p className="text-lg font-black">EAiQ · the AI brain</p>
                <p className="text-sm text-slate-300">Orchestrates for risk and uptime · built on Gemini Enterprise</p>
              </div>
              <p className="mb-3 mt-5 text-center text-xs font-bold uppercase tracking-[0.2em] text-eaiq-cyan">
                AI agents
              </p>
              <div className="grid grid-cols-2 gap-3">
                {agents.map((a) => (
                  <div key={a} className="rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-center text-sm font-semibold">
                    {a}
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg border border-eaiq-cyan/50 bg-eaiq-cyan/10 px-3 py-2.5 text-center text-sm font-bold text-eaiq-cyan">
                Knowledge graph + domain ontology
              </div>
              <div className="mt-3 rounded-xl border border-white/20 bg-white/5 p-4 text-center">
                <p className="font-bold">Executor</p>
                <p className="text-sm text-slate-300">Recommends and records the change</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="h-full rounded-2xl border border-white/15 bg-white/5 p-6">
              <p className="text-sm font-bold uppercase tracking-wider text-eaiq-cyan">What you get</p>
              <ul className="mt-4 space-y-3">
                {outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2.5 text-slate-100">
                    <ArrowRight className="mt-1 h-4 w-4 flex-shrink-0 text-eaiq-cyan" />
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="rounded-lg bg-white/10 px-4 py-2">Connects to every system of record</span>
          <ArrowRight className="h-4 w-4 text-eaiq-cyan" />
          {["Grounded insights", "Traceable", "Auditable"].map((t) => (
            <span key={t} className="flex items-center gap-1.5 rounded-lg border border-eaiq-cyan/40 px-4 py-2 text-eaiq-cyan">
              <Check className="h-4 w-4" />
              {t}
            </span>
          ))}
          <ArrowRight className="h-4 w-4 text-eaiq-cyan" />
          <span className="rounded-lg bg-eaiq-bright px-4 py-2">Interdependent decisions, backed by evidence</span>
        </div>

        <Takeaway dark>
          EAiQ is an agentic AI orchestration layer that correlates and turns every asset signal
          into a grounded, predictive business decision.
        </Takeaway>
      </div>
    </section>
  );
}

/* ───────────────────────── 5 · how it works ───────────────────────── */

const FLOW = [
  { n: 1, t: "Sense", d: "Read-only", llm: false },
  { n: 2, t: "Connect", d: "Normalize", llm: false },
  { n: 3, t: "Correlate", d: "Knowledge graph + events", llm: true },
  { n: 4, t: "Predict", d: "Impact", llm: true },
  { n: 5, t: "Decide", d: "Evidence", llm: true },
  { n: 6, t: "Control", d: "Automate", llm: true },
];

const KG_STEPS = [
  ["Build relationships", "Map physical-to-business dependencies"],
  ["Correlate", "AIOps-style event correlation: group live signals into one event"],
  ["Predict", "Assess severity and business impact"],
  ["Simulate", "Compare all recovery and scale-up options"],
  ["Decide", "Select evidence-led response"],
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="08">Under the hood · how it works</Kicker>
        <Heading>One intelligent reasoning layer across systems, deciding with confidence.</Heading>

        <div className="mt-14 grid gap-6 lg:grid-cols-[1fr_1.1fr_1fr]">
          <Reveal>
            <div className="h-full rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                1 · Estate &amp; 2 · Systems of record
              </p>
              <ul className="mt-4 space-y-3 text-sm">
                {[
                  ["Business services", "ITSM / CSDM — services, ownership, SLAs"],
                  ["Applications", "NMS / APM — network, compute and app health"],
                  ["Facility", "DCIM — physical assets, power paths, capacity"],
                  ["Power + cooling", "BMS / EMS — cooling, power and environmental signals"],
                ].map(([a, b]) => (
                  <li key={a}>
                    <p className="font-bold text-eaiq-deep">{a}</p>
                    <p className="text-slate-600">{b}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-eaiq-blue ring-1 ring-slate-200">
                Connected through APIs, MCP and standard connectors
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="h-full rounded-2xl bg-gradient-to-b from-eaiq-deep to-eaiq-navy p-6 text-white shadow-xl">
              <p className="text-2xl font-black">
                EA<span className="text-eaiq-cyan">i</span>Q
              </p>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-eaiq-cyan">Knowledge graph</p>
              <ol className="mt-5 space-y-3">
                {KG_STEPS.map(([t, d], i) => (
                  <li key={t} className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-eaiq-bright text-xs font-bold">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-bold leading-tight">{t}</p>
                      <p className="text-sm text-slate-300">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="h-full space-y-4">
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">4 · Decision</p>
                <p className="mt-2 font-extrabold text-eaiq-deep">Prioritize</p>
                <p className="text-sm italic text-slate-600">Big issue or small issue? Business impact · urgency · confidence.</p>
                <p className="mt-3 font-extrabold text-eaiq-deep">Govern</p>
                <p className="text-sm italic text-slate-600">Recommend or automate? Policy · approvals · audit trails.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">5 · Execution + outcome</p>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  <li><b>ITSM workflow</b> — incident, change, approvals</li>
                  <li><b>DCIM / BMS action</b> — operator-controlled</li>
                  <li><b>Automated orchestration</b> — approved runbooks</li>
                  <li className="font-bold text-eaiq-blue">Faster resolution · resilience · auditability</li>
                </ul>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <p className="mb-3 mt-14 text-sm font-bold uppercase tracking-[0.2em] text-slate-500">
            How intelligence flows
          </p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {FLOW.map((f) => (
              <div
                key={f.n}
                className={`rounded-xl border p-4 ${
                  f.llm ? "border-eaiq-bright bg-eaiq-ice" : "border-slate-200 bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                    f.llm ? "bg-eaiq-bright" : "bg-slate-400"
                  }`}
                >
                  {f.n}
                </span>
                <p className="mt-2 font-extrabold text-eaiq-deep">{f.t}</p>
                <p className="text-sm text-slate-600">{f.d}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap gap-5 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-eaiq-bright" /> EAiQ-led intelligence stages</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-slate-400" /> Source / integration stages</span>
          </p>
        </Reveal>

        <Takeaway>
          EAiQ reads your existing systems of record (read-only access by default), reasons across
          them, and turns signals into prioritized, actionable and governed insights.
        </Takeaway>
      </div>
    </section>
  );
}

/* ───────────────────────── 6 · platform ───────────────────────── */

const STACK = [
  { n: 1, layer: "Experience", what: "Role-based insights, copilots, dashboards and operational workflows.", tech: ["Gemini Enterprise", "Looker", "EAiQ Portal (React)"], c: "from-eaiq-deep to-eaiq-kpmg" },
  { n: 2, layer: "Intelligence", what: "Recommendations, predictions, root-cause analysis and autonomous agents.", tech: ["Gemini & ADK", "Vertex AI", "Gemini Embedding"], c: "from-eaiq-kpmg to-eaiq-bright" },
  { n: 3, layer: "Data", what: "A unified operational graph and analytics layer across enterprise systems.", tech: ["Spanner Graph", "BigQuery", "Cloud SQL or AlloyDB"], c: "from-emerald-800 to-emerald-600" },
  { n: 4, layer: "Ingest", what: "Collects, normalizes and streams telemetry, logs, configurations and code data.", tech: ["Pub/Sub & Dataflow", "On-site agent", "Code assessment"], c: "from-eaiq-bright to-eaiq-blue" },
  { n: 5, layer: "Trust", what: "Identity, security, encryption, governance and data sovereignty controls.", tech: ["Identity Platform", "Cloud KMS", "VPC Service Controls"], c: "from-eaiq-navy to-eaiq-deep" },
];

function Platform() {
  return (
    <section id="platform" className="scroll-mt-16 bg-slate-50 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="09">Under the hood · the stack</Kicker>
        <Heading>Five layers, from the portal to the trust controls.</Heading>

        <div className="mt-14 space-y-3">
          {STACK.map((s, i) => (
            <Reveal key={s.layer} delay={i * 0.05}>
              <div className="grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[13rem_1fr_auto]">
                <div className={`bg-gradient-to-br ${s.c} px-5 py-4 text-white`}>
                  <span className="text-xs font-bold opacity-70">{s.n} ·</span>{" "}
                  <span className="text-lg font-black uppercase tracking-wide">{s.layer}</span>
                </div>
                <p className="px-5 py-4 text-slate-700">{s.what}</p>
                <div className="flex flex-wrap items-center gap-2 px-5 py-4">
                  {s.tech.map((t) => (
                    <span key={t} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-eaiq-deep">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Takeaway>
          EAiQ leverages the Google Cloud stack to accelerate development, strengthen security and
          scalability, and deliver enterprise-grade operational intelligence.
        </Takeaway>
      </div>
    </section>
  );
}

/* ───────────────────────── 7 · go-to-market ───────────────────────── */

const SEGMENTS = [
  {
    who: "Data center service providers",
    head: "from-eaiq-deep to-eaiq-kpmg",
    value: "Unified multi-DC operations to prevent failures, accelerate root-cause analysis and improve infrastructure utilization.",
    caps: ["Cross-system event correlation", "Predictive maintenance & failure prevention", "AI-powered root cause analysis", "Automated issue resolution & remediation"],
    targets: "Colocation providers · Data center operators",
    model: "On-premises platform subscription · Outcome-based managed service",
  },
  {
    who: "Enterprise customers",
    head: "from-eaiq-kpmg to-eaiq-bright",
    value: "End-to-end IT visibility to reduce disruption, modernize infrastructure and optimize technology spend.",
    caps: ["IT asset monitoring & code modernization insights", "Infrastructure health monitoring", "IT operations optimization", "Service cost & resource optimization"],
    targets: "GCCs · BFSI · Digital service providers · Large enterprises",
    model: "SaaS platform subscription · Enterprise platform licensing",
  },
  {
    who: "New data center entrants",
    head: "from-slate-700 to-slate-500",
    value: "End-to-end DC planning to evaluate site feasibility, define design and investment requirements, ensure compliance and mitigate risks.",
    caps: ["Site feasibility & location assessment", "Conceptual design & capacity planning", "Regulatory & compliance assessment", "BOQ, investment & supply chain risk planning"],
    targets: "Real estate developers · Construction companies · Sovereign & PE funds",
    model: "Outcome-based managed service",
  },
];

function GoToMarket() {
  return (
    <section id="go-to-market" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="10">Who it&apos;s for</Kicker>
        <Heading>Tailored value for data center operators and enterprise customers.</Heading>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {SEGMENTS.map((s, i) => (
            <Reveal key={s.who} delay={i * 0.08}>
              <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className={`bg-gradient-to-br ${s.head} px-6 py-4 text-lg font-black text-white`}>{s.who}</div>
                <div className="flex flex-1 flex-col gap-5 p-6">
                  <p className="font-semibold italic text-eaiq-deep">{s.value}</p>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Key capabilities</p>
                    <ul className="mt-2 space-y-1.5">
                      {s.caps.map((c) => (
                        <li key={c} className="flex items-start gap-2 text-sm text-slate-700">
                          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-eaiq-bright" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Priority targets</p>
                    <p className="mt-1 text-sm text-slate-700">{s.targets}</p>
                  </div>
                  <div className="mt-auto border-t border-slate-200 pt-4">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Business model</p>
                    <p className="mt-1 text-sm font-semibold text-eaiq-blue">{s.model}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Takeaway>
          Operators need resilient infrastructure while enterprises need uninterrupted services.
          EAiQ delivers for both.
        </Takeaway>
      </div>
    </section>
  );
}

/* ───────────────────────── 8 · closing CTA ───────────────────────── */

function Watch() {
  return (
    <section id="watch" className="eaiq-grid relative scroll-mt-16 bg-eaiq-deep py-24 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <Kicker n="04" dark>Watch it think</Kicker>
        <Heading dark>Ask a question. Watch the graph answer it.</Heading>
        <p className="mt-5 max-w-3xl text-lg text-slate-300">
          This is the ontology and the knowledge graph at work. Every asset, dependency, application and
          customer is connected once, so “what is affected?” becomes a traversal, not a war room.
          That is observability, AIOps and SRE practice on one graph.
        </p>
        <div className="mt-10">
          <WatchItThink />
        </div>
        <div className="mt-8">
          <Link href="/knowledge-graph" className="inline-flex items-center gap-2 font-bold text-eaiq-cyan hover:underline">
            Explore the full ontology: 28 types, 41 relationships <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/platform" className="ml-6 inline-flex items-center gap-2 font-bold text-slate-300 hover:text-white hover:underline">
            More on the intelligence layer <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="eaiq-grid relative overflow-hidden bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg py-24 text-white">
      <div className="mx-auto max-w-4xl px-6 text-center">
        <Zap className="mx-auto h-8 w-8 text-eaiq-cyan" />
        <h2 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          From every asset signal to the boardroom decision.
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-300">
          Meet the agents behind EAiQ — grounded in one knowledge graph, auditable end to end, and never acting without a person&apos;s approval.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link
            href="/data-center"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-7 py-3.5 text-sm font-bold text-eaiq-kpmg shadow-lg transition-colors hover:bg-eaiq-ice"
          >
            Data Center Suite
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/enterprise"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-7 py-3.5 text-sm font-bold text-eaiq-kpmg shadow-lg transition-colors hover:bg-eaiq-ice"
          >
            Enterprise Suite
            <ArrowRight className="h-4 w-4" />
          </Link>
          <TalkToExpert className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-7 py-3.5 text-sm font-bold transition-colors hover:bg-white/10" />
        </div>
      </div>
    </section>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">{title}</p>
      <ul className="space-y-2 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-white">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EaiqFooter() {
  const dc = agentsByPack("dc").map((a) => ({ href: agentPath(a), label: `${a.code} ${a.name}` }));
  const ent = agentsByPack("ent").map((a) => ({ href: agentPath(a), label: `${a.code} ${a.name}` }));
  return (
    <footer className="bg-eaiq-navy py-14 text-slate-400">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div>
            <div className="inline-flex flex-col items-start">
              <KpmgLogo className="h-6 w-auto shrink-0 text-white" />
              <span className="mt-1.5 w-full border-t border-white/20 pt-1.5">
                <span className="text-xl font-extrabold text-white leading-none">
                EA<span className="text-eaiq-cyan">i</span>Q
                </span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm">The AI orchestration layer for managing IT assets. Connected, intelligent, resilient.</p>
          </div>
          <FooterCol title="Platform" links={[
            { href: "/platform", label: "The intelligence layer" },
            { href: "/knowledge-graph", label: "Knowledge graph" },
            { href: "/knowledge-graph/questions", label: "Questions it answers" },
            { href: "/knowledge-graph/coverage", label: "Feature coverage" },
            { href: "/knowledge-graph/trust", label: "Trust and audit" },
            { href: "/platform/knowledge", label: "S1 Knowledge" },
            { href: "/platform/graph-curator", label: "S2 Graph curator" },
            { href: "/features", label: "All features" },
            { href: "/#packs", label: "Meet the agents" },
          ]} />
          <FooterCol title="Data Center Suite" links={[{ href: "/data-center", label: "Overview" }, ...dc]} />
          <FooterCol title="Enterprise Suite" links={[{ href: "/enterprise", label: "Overview" }, ...ent]} />
          <FooterCol title="Try it" links={[
            { href: "/knowledge-graph/traversal/feed-failure", label: "Feed-failure traversal" },
            { href: "/data-center/change-switchover/demo", label: "Switchover planner" },
            { href: "/data-center/capacity-twin/demo", label: "Capacity fit check" },
            { href: "/enterprise/portfolio-architecture/demo", label: "7R portfolio" },
            { href: "/enterprise/code-dependency/demo", label: "Impact sets" },
          ]} />
        </div>
        <p className="mt-12 border-t border-white/10 pt-6 text-xs">
          © 2026 KPMG Assurance and Consulting Services LLP, an Indian limited liability partnership
          and a member firm of the KPMG global organization of independent member firms affiliated
          with KPMG International Limited. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export function EaiqLanding() {
  return (
    <main>
      <Hero />
      <QuickStart />
      <Bridge depth={2} label="The problem" text="Fair question: if answers like that are possible, why doesn't every team already have them?" href="#challenge" />
      <Challenge />
      <Bridge depth={2} label="The problem" text="So the tools work. The trouble is what sits between them." href="#opportunity" />
      <Opportunity />
      <Bridge depth={3} label="The solution" text="Meet the layer nobody owns yet." href="#solution" />
      <Solution />
      <Bridge depth={3} label="The solution" text="Enough diagrams. Watch it think." href="#watch" />
      <Watch />
      <Bridge depth={4} label="The platform" text="That one graph serves two very different worlds." href="#packs" />
      <Packs />
      <Bridge depth={4} label="The platform" text="Which raises the obvious question: can you trust it?" href="#trust" />
      <Guardrails />
      <Bridge depth={4} label="The platform" text="Here is everything you get, feature by feature." href="#features" />
      <Features />
      <Bridge depth={5} label="Under the hood" text="Curious how it works inside? Go one level deeper." href="#how-it-works" />
      <HowItWorks />
      <Bridge depth={5} label="Under the hood" text="…and the technology underneath." href="#platform" />
      <Platform />
      <Bridge depth={5} label="Your turn" text="So who is this for?" href="#go-to-market" />
      <GoToMarket />
      <Closing />
    </main>
  );
}
