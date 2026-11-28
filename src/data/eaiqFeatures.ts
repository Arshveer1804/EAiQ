export type FeaturePack = "dc" | "ent" | "shared";

export interface EaiqFeature {
  slug: string;
  pack: FeaturePack;
  name: string;
  gets: string;
  proof: string;
  note?: string;
  /** Agent codes that deliver this feature. Empty means the orchestrator and platform services do. */
  agents: string[];
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const f = (pack: FeaturePack, name: string, agents: string[], gets: string, proof: string, note?: string): EaiqFeature => ({
  slug: slug(name), pack, name, agents, gets, proof, note,
});

export const FEATURES: EaiqFeature[] = [
  f("dc", "CEO command view", [], "One screen with facility health, live incident queue, SLA exposure in INR, capacity headroom, PUE trend and an AI brief. Every tile drills to its records.", "Every tile is computed from the dataset and carries an as-of date."),
  f("dc", "Digital twin and capacity planner", ["D2"], "A navigable 3D view of hall, row and rack with colour overlays, a fit check such as “2 MW at 60 kW per rack”, an upgrade plan with components, outage impact and best order.", "A no-fit gives an ordered upgrade plan."),
  f("dc", "Predictive maintenance", ["D3"], "Predictive maintenance: drift flagged before any alarm with an act-by date, end-of-life score and replace-by date, a ranked watchlist with the evidence.", "A drifting asset is flagged first."),
  f("dc", "Facility knowledge graph", [], "Halls, racks, components, tenants, contracts, alerts and runbooks as one graph, with upstream, downstream, path, tenant and redundancy-peer queries.", "The downstream set matches the expected result for all 148 components."),
  f("dc", "Event correlation", ["D1"], "AIOps event correlation: alerts grouped into one incident with ranked causes, a confidence indication, blast radius and the next runbook step with owner and time limit.", "The reference alert storm resolves to one root cause with the right tenants and SLA clocks."),
  f("dc", "Switchover planner", ["D4"], "For a planned change: affected loads, SLA exposure, ranked windows over 14 days, a GO, GO WITH CONDITIONS or NO-GO verdict and a runbook with rollback. It simulates only.", "Same input, same output."),
  f("dc", "Incident command", ["D1"], "Acknowledge and assign, an SLA clock per tenant with time to threshold and penalty exposure, an analyst brief.", "Every action is written to the audit log."),
  f("dc", "AI briefing and copilot", [], "Daily, incident, risk and switchover briefs, and a question box such as “What depends on UPS-1?”.", "A template answer appears with Gemini off, any stray number is rejected."),
  f("dc", "Platform, access and audit", [], "Email and Microsoft sign-in, four roles enforced on every server route, and an audit log exportable to CSV.", "Each role sees and does only what it should."),
  f("dc", "Quality and handover", [], "Commissioning tracked from L1 to L5, every asset checked for complete records, snags chased by contractor, and a TCCC readiness score before the hall is accepted.", "The hall is not accepted until data accuracy passes."),
  f("dc", "Semantic search", ["S1"], "“Battery getting hot” returns ranked runbooks and incidents, each with a reason and a link.", "The right runbooks come back, with reasons."),
  f("dc", "Advisory grounding", ["S1"], "Public advisories for a component’s make and model, with source link and date, labelled external.", "Built only after every Must item passes acceptance."),

  f("ent", "Portfolio rationalization", ["E1"], "A 7R path per application (retire, retain, rehost, replatform, repurchase, refactor, relocate) from fit, cost, risk and debt, with approved paths ordered into waves by dependency and cost.", "An architect can open any path and see the facts behind it."),
  f("ent", "Stack analysis and TOGAF comparison", ["E1"], "Each application’s languages, frameworks, hosting, data stores and integrations, checked against TOGAF across business, data, application and technology.", "Every number in the answer traces to an engine fact ID."),
  f("ent", "Dependency map and impact sets", ["E2", "S2"], "A verified map of components, calls and data flows, with the reach of any change and a confidence rating on each link.", "The impact set matches a reference tool’s call graph."),
  f("ent", "Gated releases", ["E3"], "DevOps release gates: automated checks from commit to production, the engine alone passes or blocks, and fixes arrive only as pull requests.", "A person merges every fix."),
  f("ent", "Production support", ["E3"], "SRE-style incident response: an alert shown with its most likely change, the evidence and the blast radius, plus a proposed rollback.", "No rollback starts without the on-call person’s approval."),
  f("ent", "Scan and scorecard", ["E4"], "FinOps and estate health: four areas scored on 12 measures from stored results, ranked by value over effort, with trend until targets are agreed.", "A re-run on unchanged data gives the same ranking."),
  f("ent", "Infrastructure and legacy code modernization", ["E2"], "Apps moved to modern infrastructure and code in planned waves, with business rules pulled from old code and old and new run side by side before cutover.", "No cutover until the side-by-side run shows matching outputs."),
  f("ent", "Seamless operations and observability", ["E3"], "Every service watched from signal to rupees at risk, with the root cause found on the dependency graph and every playbook approved by a person.", "Every suggestion shows its evidence path and confidence."),
  f("ent", "Code intelligence", ["E2"], "Apps explained from the code graph, impact mapped before any change, and every change verified against tests and architecture rules.", "Every change is checked against the graph and the tests before acceptance."),
  f("ent", "Link review queue", ["S2"], "Low-confidence dependency links sent to one review queue instead of trusted silently.", "An architect confirms each link before it is used."),

  f("shared", "Guarded answers", [], "Engines compute every figure, Gemini writes around fact IDs, stray numbers are rejected and a template answer is the fallback.", "Cloud Run engines · Gemini Pro and Flash"),
  f("shared", "One front door", [], "People and other agents reach the platform only through the orchestrator, specialists never call it back and no request goes past two agents.", "Agent Runtime · ADK · Agent Registry"),
  f("shared", "Approval before action", [], "A person approves in a workflow before an ITSM change, pull request or rollback goes out. EAiQ itself changes nothing.", "Workflows · Apigee · Integration Connectors"),
  f("shared", "Decision log and audit", [], "Every decision is stored with its inputs, fact IDs, approver and time, and exported as the audit record.", "AlloyDB · Cloud Audit Logs"),
  f("shared", "Role-based access", [], "Each user sees only their own sites or applications, each agent has its own identity and approved tools.", "IAP · IAM · Agent Identity · Agent Gateway"),
  f("shared", "Quality gate", [], "Golden test sets gate every release, traces flag anomalies.", "Agent Evaluation · Agent Observability"),
];

/** Display names that changed after slugs were published; slugs stay stable. */
const RENAMED: Record<string, string> = {
  "ceo-command-view": "Command view",
  "predictive-maintenance": "Proactive monitoring and predictive maintenance",
  "portfolio-rationalization": "Application rationalization",
};
for (const x of FEATURES) if (RENAMED[x.slug]) x.name = RENAMED[x.slug];

export function findFeature(s: string) {
  return FEATURES.find((x) => x.slug === s);
}
