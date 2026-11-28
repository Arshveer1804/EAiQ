/**
 * Single source of truth for the EAiQ agents.
 *
 * Content is taken from the EAiQ Solution Document (agents, engines, who
 * decides) and the EAiQ pitch deck (the problems each agent answers). Pages,
 * the home page cards and the chat assistant all read from here.
 */

export type Pack = "dc" | "ent" | "shared";

export interface WorkflowStep {
  t: string;
  d: string;
}

export interface LiveLink {
  label: string;
  href: string;
}

export interface EaiqAgent {
  code: string;
  slug: string;
  pack: Pack;
  name: string;
  headline: string;
  problem: string;
  does: string;
  engine: string;
  asks: string;
  person: string;
  workflow: WorkflowStep[];
  scenario: { label: string; text: string };
  features: string[];
  proof: string;
  note?: "To confirm" | "Proposed";
  /** Related prototype consoles already in this repo (not the EAiQ agent itself). */
  live?: LiveLink[];
}

/** The assistant's name. Placeholder until the final name is picked; change it here only. */
export const BOT_NAME = "Axon";

export const PACKS: Record<
  Pack,
  { label: string; base: string; audience: string; accent: string; chip: string }
> = {
  dc: { label: "Data Center Suite", base: "/data-center", audience: "The facility · for operators", accent: "text-eaiq-bright", chip: "bg-eaiq-bright" },
  ent: { label: "Enterprise Suite", base: "/enterprise", audience: "The estate · for IT leaders", accent: "text-emerald-700", chip: "bg-emerald-600" },
  shared: { label: "Shared by both", base: "/platform", audience: "Built once, used everywhere", accent: "text-slate-600", chip: "bg-slate-600" },
};

export const AGENTS: EaiqAgent[] = [
  /* ───────────── Data Center Suite ───────────── */
  {
    code: "D1",
    slug: "correlation-incident",
    pack: "dc",
    name: "Correlation and incident",
    headline: "From alarm storm to one root cause.",
    problem:
      "Power, cooling, BMS and network alarms fire in isolation. Operators drown in noise and miss which tenants are really at risk.",
    does: "Decides if alarms are one incident, and if the top cause is certain enough.",
    engine: "Correlation engine ranks causes, with tenants and SLA clocks.",
    asks: "S1 Knowledge, for the next runbook step.",
    person: "The on-call engineer takes uncertain causes; an ITSM incident is raised only after confirmation.",
    workflow: [
      { t: "Sense", d: "Alarms and telemetry arrive read-only from BMS/EMS, DCIM and NMS." },
      { t: "Correlate", d: "The correlation engine groups alerts into one incident over the facility graph and ranks the causes." },
      { t: "Judge", d: "D1 decides if the top cause is certain enough, and asks S1 for the next runbook step with owner and time limit." },
      { t: "Human gate", d: "The on-call engineer takes uncertain causes. An ITSM incident goes out only after confirmation." },
      { t: "Outcome", d: "One incident with ranked causes, blast radius and a per-tenant SLA clock. Every action is written to the audit log." },
    ],
    scenario: { label: "Reference alert storm", text: "The storm resolves to one root cause, with the right tenants and their SLA clocks." },
    features: ["Event correlation", "Incident command", "AI briefing and copilot"],
    proof: "The reference alert storm resolves to one root cause with the right tenants and SLA clocks.",
    live: [{ label: "AIOps Sentry · correlation console", href: "/agents/aiops-sentry/console/correlation" }],
  },
  {
    code: "D2",
    slug: "capacity-twin",
    pack: "dc",
    name: "Capacity and twin",
    headline: "Will 2 MW at 60 kW per rack fit? Know before you commit.",
    problem:
      "AI workloads are pushing rack density past what facilities were designed for, and grid, UPS and cooling constraints stretch time-to-capacity.",
    does: "Turns a request into kW, density and racks, and asks for what is missing.",
    engine: "Capacity engine; the 3D scene shows the fit.",
    asks: "D3 Risk.",
    person: "None. A no-fit returns an upgrade plan.",
    workflow: [
      { t: "Ask", d: "A planner types a request such as “2 MW at 60 kW per rack”." },
      { t: "Frame", d: "D2 turns it into kW, density and racks, and asks for anything that is missing." },
      { t: "Compute", d: "The capacity engine checks the fit across the power chain and cooling." },
      { t: "Check risk", d: "D3 Risk is asked about weak equipment on the path." },
      { t: "Outcome", d: "A navigable 3D view of hall, row and rack shows the fit, or an ordered upgrade plan with components, outage impact and best order." },
    ],
    scenario: { label: "Fit check", text: "“2 MW at 60 kW per rack” — fits, or returns an ordered upgrade plan." },
    features: ["Digital twin and capacity planner", "CEO command view"],
    proof: "Reference fit checks match; a no-fit gives an ordered upgrade plan.",
  },
  {
    code: "D3",
    slug: "risk",
    pack: "dc",
    name: "Risk",
    headline: "Flag the drift before the alarm.",
    problem:
      "Incident response stays reactive because degradation hides in telemetry until something trips: firefighting, hand-offs, downtime.",
    does: "Chooses which assets to scan each hour, and holds back when data is too thin.",
    engine: "Risk engine and BigQuery ML score drift and end of life.",
    asks: "No agent. It reads telemetry and history.",
    person: "A maintenance ticket is raised only after approval.",
    workflow: [
      { t: "Sense", d: "Telemetry and alarm history land in BigQuery, read-only." },
      { t: "Select", d: "D3 chooses which assets to scan each hour." },
      { t: "Score", d: "The risk engine and BigQuery ML score drift and end of life." },
      { t: "Hold back", d: "When the data is too thin, D3 says so instead of guessing." },
      { t: "Outcome", d: "A ranked watchlist with the evidence, an act-by date and a replace-by date. A maintenance ticket follows only after approval." },
    ],
    scenario: { label: "Drifting battery", text: "A drifting asset is flagged first, and a battery reaches the watchlist with a replace-by date." },
    features: ["Predictive maintenance"],
    proof: "A drifting asset is flagged first; a battery reaches the watchlist with a replace-by date.",
    live: [{ label: "AIOps Sentry · predictive console", href: "/agents/aiops-sentry/console/predictive" }],
  },
  {
    code: "D4",
    slug: "change-switchover",
    pack: "dc",
    name: "Change and switchover",
    headline: "Test the switchover before touching the facility.",
    problem:
      "Planned changes carry a hidden blast radius: which loads, which tenants, which window. Today that answer lives in people’s heads.",
    does: "Finds what a change touches, whom to consult and when to stop at NO-GO.",
    engine: "Switchover engine sets the verdict, so every run gives the same answer.",
    asks: "D3 for weak equipment on the path; S1 for runbook steps.",
    person: "An approver signs before any ITSM change.",
    workflow: [
      { t: "Propose", d: "An engineer proposes a change to one asset, such as “Feed A to Feed B”." },
      { t: "Trace", d: "The graph lists affected loads as redundant, single-path or lost, and the tenants behind them." },
      { t: "Rank", d: "The switchover engine ranks windows over 14 days and computes SLA exposure." },
      { t: "Verdict", d: "GO, GO WITH CONDITIONS or NO-GO, with a runbook and rollback. D4 asks D3 and S1 on the way. It simulates only." },
      { t: "Human gate", d: "An approver signs before any ITSM change goes out." },
    ],
    scenario: { label: "Feed A to Feed B", text: "Lists the UPS pairs left on a single path, the tenants, the safest window, the verdict and a runbook. Same input, same output." },
    features: ["Switchover planner"],
    proof: "“Feed A to Feed B” lists the UPS pairs left on a single path, the tenants, the safest window, the verdict and a runbook.",
  },

  /* ───────────── Enterprise Suite ───────────── */
  {
    code: "E1",
    slug: "portfolio-architecture",
    pack: "ent",
    name: "Portfolio and architecture",
    headline: "Every application gets a path, and the evidence behind it.",
    problem:
      "Legacy applications and infrastructure must be modernized or replaced before AI can scale, yet decisions rest on opinion rather than facts.",
    does: "Gives each application a 7R path and compares its stack with TOGAF.",
    engine: "7R scores from fit, cost, risk and debt; TOGAF rule checks.",
    asks: "Reads the graph E2 builds; S1 for standards.",
    person: "The architect approves each path and each TOGAF exception.",
    workflow: [
      { t: "Sense", d: "Applications and owners arrive read-only from the CMDB, repos, cloud inventory and ITSM." },
      { t: "Ground", d: "The graph holds applications, components, pipelines and infrastructure, with E2’s verified dependencies." },
      { t: "Score", d: "The 7R engine scores fit, cost, risk and debt. TOGAF rule checks compare the stack across business, data, application and technology." },
      { t: "Explain", d: "E1 explains the path and asks S1 for the standard behind each rule." },
      { t: "Human gate", d: "The architect approves each path and each TOGAF exception. Approved paths are ordered into waves by dependency and cost." },
    ],
    scenario: { label: "7R path", text: "Retire, retain, rehost, replatform, repurchase, refactor or relocate: each with the facts, failed checks and scores behind it." },
    features: ["Portfolio rationalization", "Stack analysis and TOGAF comparison"],
    proof: "An architect can open any path and see the stack facts, failed TOGAF checks and 7R scores behind it.",
    live: [
      { label: "Portfolio Rationalization console", href: "/agents/portfolio-rationalization/console" },
      { label: "Enterprise Architecture console", href: "/agents/enterprise-architecture-agent/console" },
    ],
  },
  {
    code: "E2",
    slug: "code-dependency",
    pack: "ent",
    name: "Code and dependency",
    headline: "Know what a change touches before you ship it.",
    problem:
      "Dependencies live in code nobody has mapped end to end, so the impact of a change is guesswork and control drifts.",
    does: "Builds the verified map of components, calls and data flows from code.",
    engine: "Dependency engine: impact sets, coupling, and a confidence rating per link, via the code adapter.",
    asks: "No agent. E1, E3 and E4 read its graph.",
    person: "The architect confirms low-confidence links through the S2 review queue.",
    workflow: [
      { t: "Adapt", d: "The code adapter exports components, calls and data flows from a partner engine." },
      { t: "Map", d: "The dependency engine builds the verified map and computes impact sets and coupling." },
      { t: "Rate", d: "Every link carries a confidence rating." },
      { t: "Human gate", d: "Low-confidence links go to the S2 review queue; the architect confirms each one before it is used." },
      { t: "Outcome", d: "The reach of any change, a map E1, E3 and E4 can trust." },
    ],
    scenario: { label: "Impact set", text: "The impact set matches a reference tool’s call graph for the same application." },
    features: ["Dependency map and impact sets", "Link review queue"],
    proof: "The impact set matches a reference tool’s call graph for the same application.",
    note: "To confirm",
    live: [{ label: "Legacy Tech Modernization console", href: "/agents/legacy-tech-modernization/console" }],
  },
  {
    code: "E3",
    slug: "pipeline-support",
    pack: "ent",
    name: "Pipeline support",
    headline: "Releases that gate themselves. Rollbacks that wait for a person.",
    problem:
      "With services running 24×7, a bad release or a slow rollback is an outage. Hand-offs between delivery and operations cost time.",
    does: "Gates releases from commit to production and ties incidents to the change.",
    engine: "Gate and metrics engines: pass or block, lead time, failure rate, time to restore.",
    asks: "No agent. It reads the E2 graph for reach.",
    person: "The owner signs off a release, a pipeline change or a rollback.",
    workflow: [
      { t: "Sense", d: "CI/CD runs, repos and production alerts arrive read-only." },
      { t: "Gate", d: "In the SDLC flow, the engine alone passes or blocks a release. The owner sees each verdict with its run data." },
      { t: "Trace", d: "In production, an alert is tied to its most likely change, with evidence and blast radius from the E2 graph." },
      { t: "Human gate", d: "Fixes arrive only as pull requests and a person merges. No rollback starts without the on-call person’s approval." },
      { t: "Outcome", d: "Lead time, failure rate and time to restore, measured, with the audit trail." },
    ],
    scenario: { label: "Production alert", text: "An alert shown with its most likely change, the evidence and the blast radius, plus a proposed rollback." },
    features: ["Gated releases", "Production support"],
    proof: "A person merges every fix; no rollback starts without the on-call person’s approval.",
    live: [{ label: "Engineering Observability console", href: "/agents/engineering-observability-command-center/console" }],
  },
  {
    code: "E4",
    slug: "estate-scan",
    pack: "ent",
    name: "Estate scan and optimization",
    headline: "One scorecard. Twelve measures. What to fix first.",
    problem:
      "Cost, risk and modernization debt are scattered across tools, so nobody can say which optimization is worth starting first.",
    does: "Scores landscape, applications, pipelines and cloud, and ranks what to fix first.",
    engine: "Scan engine: 12 measures, ranked by value over effort.",
    asks: "No agent. It reads stored results of E1 to E3 instead of calling them.",
    person: "The owner approves which optimization starts.",
    workflow: [
      { t: "Collect", d: "Stored results of E1 to E3, plus cloud billing and monitoring, are read without calling the agents." },
      { t: "Score", d: "The scan engine scores four areas on 12 measures." },
      { t: "Rank", d: "Findings are ranked by value over effort, with a trend until targets are agreed." },
      { t: "Human gate", d: "The owner approves which optimization starts." },
      { t: "Outcome", d: "A re-run on unchanged data gives the same ranking, and the change goes out as a pull request or ITSM change." },
    ],
    scenario: { label: "Scorecard", text: "Four areas scored on 12 measures, ranked by value over effort." },
    features: ["Scan and scorecard"],
    proof: "A re-run on unchanged data gives the same ranking.",
    live: [
      { label: "Cloud Infra Assessment console", href: "/agents/cloud-infra-assessment/console" },
      { label: "Enterprise Assessment Prism console", href: "/agents/enterprise-assessment-prism/console" },
    ],
  },

  /* ───────────── Shared agents ───────────── */
  {
    code: "S1",
    slug: "knowledge",
    pack: "shared",
    name: "Knowledge",
    headline: "The right runbook, with the reason why.",
    problem:
      "Manuals, standards, drawings and runbooks sit in documents nobody can search by meaning, so answers depend on who is on shift.",
    does: "Picks the best source, and says so when no match is good enough.",
    engine: "Gemini Embedding and pgvector search; Google Search for equipment advisories (data center only).",
    asks: "No agent. On the data center side the web lookup sends make and model only, and nothing else; on the Enterprise side the web lookup is off.",
    person: "None.",
    workflow: [
      { t: "Ingest", d: "Document AI reads standards, ADRs, manuals and drawings from storage into records." },
      { t: "Index", d: "Gemini Embedding vectors are stored in AlloyDB with pgvector." },
      { t: "Retrieve", d: "A question such as “Battery getting hot” returns ranked runbooks and incidents, each with a reason and a link." },
      { t: "Be honest", d: "When no match is good enough, S1 says so." },
      { t: "Ground", d: "Public advisories for a component’s make and model come back with a source link and date, labelled external." },
    ],
    scenario: { label: "Semantic search", text: "“Battery getting hot” returns ranked runbooks and incidents, each with a reason and a link." },
    features: ["Semantic search", "Advisory grounding"],
    proof: "The right runbooks come back, with reasons.",
  },
  {
    code: "S2",
    slug: "graph-curator",
    pack: "shared",
    name: "Graph curator",
    headline: "A graph that grows, only with a person’s say-so.",
    problem:
      "A knowledge graph goes stale when new tags and documents are not mapped, and goes wrong when machines link things silently.",
    does: "Finds where an unmapped tag or new document belongs. It only proposes.",
    engine: "Document AI and graph link checks; link checks rate each link before review.",
    asks: "No agent.",
    person: "A data center expert or architect approves every link.",
    workflow: [
      { t: "Notice", d: "An unmapped tag, a new document or a low-confidence link appears." },
      { t: "Rate", d: "Link checks rate each proposed link before review." },
      { t: "Queue", d: "Every proposal lands in one review queue instead of being trusted silently." },
      { t: "Human gate", d: "A domain expert approves each link." },
      { t: "Outcome", d: "A graph that grows without being polluted." },
    ],
    scenario: { label: "Review queue", text: "Low-confidence dependency links wait in one review queue until an architect confirms them." },
    features: ["Link review queue"],
    proof: "An architect confirms each link before it is used.",
    note: "Proposed",
  },
];

export function agentPath(a: EaiqAgent): string {
  return `${PACKS[a.pack].base}/${a.slug}`;
}

export function agentsByPack(pack: Pack): EaiqAgent[] {
  return AGENTS.filter((a) => a.pack === pack);
}

export function findAgent(pack: Pack, slug: string): EaiqAgent | undefined {
  return AGENTS.find((a) => a.pack === pack && a.slug === slug);
}

export function findAgentByCode(code: string): EaiqAgent | undefined {
  return AGENTS.find((a) => a.code.toLowerCase() === code.toLowerCase());
}

/** The five-layer Google stack shown on the home page and the platform page. */
export const STACK = [
  { n: 1, layer: "Experience", what: "Role-based insights, copilots, dashboards and operational workflows.", tech: ["Gemini Enterprise", "Looker", "EAiQ Portal (React)"], c: "from-eaiq-deep to-eaiq-kpmg" },
  { n: 2, layer: "Intelligence", what: "Recommendations, predictions, root-cause analysis and autonomous agents.", tech: ["Gemini & ADK", "Vertex AI", "Gemini Embedding"], c: "from-eaiq-kpmg to-eaiq-bright" },
  { n: 3, layer: "Data", what: "A unified operational graph and analytics layer across enterprise systems.", tech: ["Spanner Graph", "BigQuery", "AlloyDB (pgvector)"], c: "from-emerald-800 to-emerald-600" },
  { n: 4, layer: "Ingest", what: "Collects, normalizes and streams telemetry, logs, configurations and code data.", tech: ["Pub/Sub & Dataflow", "On-site agent", "Code assessment"], c: "from-eaiq-bright to-eaiq-blue" },
  { n: 5, layer: "Trust", what: "Identity, security, encryption, governance and data sovereignty controls.", tech: ["Identity Platform", "Cloud KMS", "VPC Service Controls"], c: "from-eaiq-navy to-eaiq-deep" },
];
