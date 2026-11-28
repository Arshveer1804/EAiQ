/**
 * Traversal paths over the EAiQ ontology.
 *
 * Every path is a walk over real relationship types from the ontology file,
 * and `resolve()` checks each step against the relationship's true direction,
 * so a path that does not exist in the schema cannot be written here.
 */
import { EDGE_TYPES, NODE_TYPES, type EdgeType } from "./eaiqOntology";

export interface Step {
  edge: string;
  /** "out" follows the relationship forward, "in" walks it backwards. */
  dir: "out" | "in";
  /** Index of the step this one continues from; -1 = the starting node. */
  parent: number;
  note: string;
}

export interface Traversal {
  slug: string;
  pack: "dc" | "ent";
  question: string;
  title: string;
  why: string;
  start: string;
  startNote: string;
  steps: Step[];
  returns: { node: string; fields: string }[];
  /**
   * The answer, in the shape of the question: each part of the question, the
   * hops that answer it (indexes into `steps`; empty = the starting node) and
   * what that part gives back.
   */
  parts: { ask: string; steps: number[]; gives: string }[];
  /**
   * One real, coherent fragment from the dataset: every ID is taken from the
   * example column of the ontology file and describes the same entity.
   */
  fragment: { text: string; ids: string[] };
  /** A figure computed over the v2.4 synthetic reference dataset. */
  result: { headline: string; lines: string[] };
  gql: string;
  /** EAiQ agent codes that run this question. */
  agents: string[];
  engine: string;
  /** A real example from the dataset's own ID scheme, where one exists. */
  note?: string;
}

export const TRAVERSALS: Traversal[] = [
  {
    slug: "feed-failure",
    pack: "dc",
    question: "If Feed A fails, which applications and tenants are hit, and what is the penalty exposure?",
    title: "Feed failure: from the power plant to the application",
    why: "One question crosses the whole estate: from a utility feed, through the power chain, into the racks, then up through the servers to the applications, and across to the tenants and their penalty clauses.",
    start: "Asset",
    startNote: "A feed, such as MUM1-FEED-A",
    steps: [
      { edge: "FEEDS", dir: "out", parent: -1, note: "Follow the power chain downstream, up to six hops: feed, ATS, transformer, UPS, PDU, RPP." },
      { edge: "POWERS_RACK", dir: "out", parent: 0, note: "Find every rack those power assets supply, and on which side (A or B)." },
      { edge: "INSTALLED_IN", dir: "in", parent: 1, note: "Find the servers installed in those racks." },
      { edge: "RUNS_ON", dir: "in", parent: 2, note: "Find the application components running on those servers." },
      { edge: "PART_OF", dir: "out", parent: 3, note: "Roll the components up to the applications they belong to." },
      { edge: "LEASES", dir: "in", parent: 1, note: "From the same racks, find the tenants who lease them." },
      { edge: "HAS_CONTRACT", dir: "out", parent: 5, note: "Read each tenant's contract: uptime target and penalty per hour." },
    ],
    returns: [
      { node: "Application", fields: "name, criticality, rto_hours, primary_site_id" },
      { node: "Tenant", fields: "name, tier" },
      { node: "Contract", fields: "penalty_inr_per_hour, penalty_threshold_hours, notification_minutes" },
    ],
    gql: `GRAPH EAiQ
MATCH (f:Asset {id: @feed})-[:FEEDS]->{1,6}(:Asset)-[:POWERS_RACK]->(k:Rack)
MATCH (k)<-[:INSTALLED_IN]-(:Server)<-[:RUNS_ON]-(:Component)-[:PART_OF]->(a:Application)
MATCH (k)<-[:LEASES]-(t:Tenant)-[:HAS_CONTRACT]->(c:Contract)
RETURN DISTINCT a.name, a.criticality, a.rto_hours,
                t.name, t.tier, c.penalty_inr_per_hour, c.penalty_threshold_hours`,
    parts: [
      { ask: "What does Feed A power?", steps: [0, 1], gives: "Every rack downstream of the feed, and which side (A or B) each one is fed from" },
      { ask: "Which applications are hit?", steps: [2, 3, 4], gives: "Applications whose components run on servers in those racks, with criticality and recovery target" },
      { ask: "Which tenants are hit?", steps: [5], gives: "The tenants who lease those racks" },
      { ask: "What is the penalty exposure?", steps: [6], gives: "Each tenant's contract: penalty per hour and the hours before it applies. The engine does the multiplication" },
    ],
    fragment: { text: "MUM1-RPP-H1-R01-A powers rack MUM1-RACK-H1-R01-01, which tenant T-AARAV leases", ids: ["MUM1-RPP-H1-R01-A", "MUM1-RACK-H1-R01-01", "T-AARAV"] },
    result: { headline: "Loss of the NOI1 feed and generators takes out 192 racks, 105 of them the bank's, with a 60 minute notice duty", lines: ["MUM1 PDUs H1-A2 and H1-B2 down for 4 hours: 40 racks, Bharat Mercantile Bank, penalty ₹8,75,000"] },
    agents: ["D4", "D1"],
    engine: "Switchover engine and correlation engine compute the blast radius and penalty exposure",
  },
  {
    slug: "root-cause",
    pack: "dc",
    question: "Which asset is the root cause of this alert, what is its history, and which tenants does it touch?",
    title: "Root cause: from an alert to the asset behind it",
    why: "An alert names a symptom. The graph walks from the alert to the asset it was raised on, to the incident that found it, its maintenance history, and the racks and tenants downstream.",
    start: "Alert",
    startNote: "A live alarm, such as AL-001",
    steps: [
      { edge: "RAISED_ON_ASSET", dir: "out", parent: -1, note: "Find the asset the alarm was raised on." },
      { edge: "ROOT_CAUSE", dir: "in", parent: 0, note: "Find any incident that names this asset as its root cause." },
      { edge: "MAINTAINS", dir: "in", parent: 0, note: "Read its maintenance records: when, by whom, and the reading taken." },
      { edge: "OF_MODEL", dir: "out", parent: 0, note: "Look up its make and model: design life and replacement lead time." },
      { edge: "POWERS_RACK", dir: "out", parent: 0, note: "Find the racks it powers." },
      { edge: "LEASES", dir: "in", parent: 4, note: "Find the tenants on those racks." },
    ],
    returns: [
      { node: "Asset", fields: "asset_type, chain, redundancy_type, install_date, status" },
      { node: "Incident", fields: "root_cause, duration_min, used_runbook_id" },
      { node: "MaintenanceRecord", fields: "performed_on, kind, outcome, reading_name, reading_value" },
      { node: "AssetModel", fields: "design_life_years, replacement_cost_inr, lead_time_days" },
      { node: "Tenant", fields: "name, tier" },
    ],
    gql: `GRAPH EAiQ
MATCH (al:Alert {id: @alert})-[:RAISED_ON_ASSET]->(a:Asset)
OPTIONAL MATCH (i:Incident)-[:ROOT_CAUSE]->(a)
OPTIONAL MATCH (m:MaintenanceRecord)-[:MAINTAINS]->(a)
MATCH (a)-[:OF_MODEL]->(mod:AssetModel)
MATCH (a)-[:POWERS_RACK]->(k:Rack)<-[:LEASES]-(t:Tenant)
RETURN a.id, a.asset_type, i.root_cause, m.reading_value, mod.design_life_years, t.name`,
    parts: [
      { ask: "Which asset is the root cause?", steps: [0, 1], gives: "The asset the alert was raised on, and any incident that names it as the root cause" },
      { ask: "What is its history?", steps: [2, 3], gives: "Its maintenance records (date, outcome, reading taken) and its make and model's design life" },
      { ask: "Which tenants does it touch?", steps: [4, 5], gives: "The racks it powers, and the tenants who lease them" },
    ],
    fragment: { text: "Alert AL-001 was raised on asset MUM1-PDU-H1-B2", ids: ["AL-001", "MUM1-PDU-H1-B2"] },
    result: { headline: "MUM1 raised 12 alerts and the engine finds one cause, MUM1-PDU-H1-B2", lines: ["8 are symptoms, 1 is an upstream consequence and 2 (AL-011, AL-012) are unrelated", "CHN1: 10 alerts, one cause, CHN1-CHWP-H1-2"] },
    agents: ["D1", "S1"],
    engine: "Correlation engine ranks causes, the knowledge agent fetches the runbook named on the incident",
  },
  {
    slug: "bad-release",
    pack: "ent",
    question: "Which release caused this incident, what does that service call, which applications are hit, and which pipeline built it?",
    title: "Bad release: from an incident to the deployment",
    why: "Incidents carry the deployment that caused them. The graph follows it to the component, to everything that component calls, to the application it belongs to, and back to the repo and pipeline that shipped it.",
    start: "Incident",
    startNote: "An enterprise incident, such as INC-E-0001",
    steps: [
      { edge: "CAUSED_BY_DEPLOYMENT", dir: "out", parent: -1, note: "Find the component whose deployment caused the incident." },
      { edge: "CALLS", dir: "out", parent: 0, note: "Follow its calls to other components: the downstream blast radius, each with a confidence." },
      { edge: "PART_OF", dir: "out", parent: 0, note: "Roll the component up to its application." },
      { edge: "AFFECTS_APP", dir: "out", parent: -1, note: "Cross-check against the applications the incident is recorded as affecting." },
      { edge: "HAS_REPO", dir: "out", parent: 0, note: "Find the repo for that component." },
      { edge: "BUILDS", dir: "in", parent: 4, note: "Find the pipeline that builds the repo, and the stage that failed." },
    ],
    returns: [
      { node: "Component", fields: "name, kind" },
      { node: "Application", fields: "name, criticality, rto_hours" },
      { node: "Repo", fields: "last_commit, commits_90d, test_coverage_pct" },
      { node: "Pipeline", fields: "name, stages" },
    ],
    gql: `GRAPH EAiQ
MATCH (i:Incident {id: @incident})-[d:CAUSED_BY_DEPLOYMENT]->(c:Component)
MATCH (c)-[:PART_OF]->(a:Application)
OPTIONAL MATCH (c)-[k:CALLS]->{1,3}(dep:Component)
MATCH (c)-[:HAS_REPO]->(r:Repo)<-[:BUILDS]-(p:Pipeline)
RETURN c.name, d.deployment_id, a.name, a.criticality, dep.name, r.test_coverage_pct, p.stages`,
    parts: [
      { ask: "Which release caused this incident?", steps: [0], gives: "The component whose deployment caused it, and the deployment ID" },
      { ask: "What does that service call?", steps: [1], gives: "The components it calls, each with a confidence rating" },
      { ask: "Which applications are hit?", steps: [2, 3], gives: "The application the component belongs to, and every application the incident is recorded as affecting" },
      { ask: "Which pipeline built it?", steps: [4, 5], gives: "The repo for that component and the pipeline that builds it, with its stages" },
    ],
    fragment: { text: "Incident INC-E-0001 was caused by a deployment on component COMP-BANK-0002 and affects application APP-BANK-001", ids: ["INC-E-0001", "COMP-BANK-0002", "APP-BANK-001"] },
    result: { headline: "49 of 57 incidents at Zenith Commerce trace to a deployment (86%)", lines: ["Bharat Mercantile Bank: 63 of 82 (77%)", "Halden Global Services India: 41 of 54 (76%)"] },
    agents: ["E3", "E2"],
    engine: "Gate and metrics engines trace the change, the dependency engine sizes the blast radius",
  },
  {
    slug: "data-residency",
    pack: "ent",
    question: "Which applications are subject to India data-residency rules but hosted or recovered outside India, and who owns them?",
    title: "Data residency: from a regulation to where the data lives",
    why: "A regulation node says which rule applies. The graph walks to every application subject to it, then to the cloud account, primary site and disaster-recovery site, so a breach is a query result and not an audit surprise.",
    start: "Regulation",
    startNote: "A rule that requires India residency, such as REG-RBI-OUT",
    steps: [
      { edge: "SUBJECT_TO", dir: "in", parent: -1, note: "Find every application subject to the regulation." },
      { edge: "HOSTED_IN", dir: "out", parent: 0, note: "Read the cloud account each one is hosted in, with its country." },
      { edge: "PRIMARY_AT", dir: "out", parent: 0, note: "Read the primary data center site and its country." },
      { edge: "DR_AT", dir: "out", parent: 0, note: "Read the disaster-recovery site and its country." },
      { edge: "BELONGS_TO", dir: "out", parent: 0, note: "Name the enterprise that owns the application." },
    ],
    returns: [
      { node: "Regulation", fields: "name, requires_india_residency" },
      { node: "Application", fields: "name, hosting_model, data_class, criticality" },
      { node: "CloudAccount", fields: "provider, region, country" },
      { node: "Site", fields: "name, city, country" },
    ],
    gql: `GRAPH EAiQ
MATCH (reg:Regulation {requires_india_residency: true})<-[:SUBJECT_TO]-(a:Application)
OPTIONAL MATCH (a)-[:HOSTED_IN]->(acct:CloudAccount)
OPTIONAL MATCH (a)-[:PRIMARY_AT]->(p:Site)
OPTIONAL MATCH (a)-[:DR_AT]->(dr:Site)
FILTER acct.country <> 'IN' OR p.country <> 'IN' OR dr.country <> 'IN'
RETURN a.name, a.data_class, acct.country, p.country, dr.country`,
    parts: [
      { ask: "Which applications are subject to the rule?", steps: [0], gives: "Every application linked to the regulation" },
      { ask: "Which are hosted outside India?", steps: [1, 2], gives: "The cloud account's country and the primary site's country for each" },
      { ask: "Which are recovered outside India?", steps: [3], gives: "The disaster-recovery site and its country" },
      { ask: "Who owns them?", steps: [4], gives: "The enterprise that owns each application" },
    ],
    fragment: { text: "Application APP-BANK-001 is subject to REG-RBI-OUT, runs at site MUM1 and recovers at NOI1", ids: ["APP-BANK-001", "REG-RBI-OUT", "MUM1", "NOI1"] },
    result: { headline: "3 applications breach residency rules, 2 more cross-border flows need review", lines: ["UPIGateway (bank, asia-southeast1, payment data)", "ClientDataMart (GCC, westeurope, client data)", "PaymentTokenVault (Zenith, ap-southeast-1, payment data)", "To review: ParentHRPortal and GlobalPayrollEngine"] },
    agents: ["E1"],
    engine: "Portfolio engine applies the rule and lists each breach with the node IDs behind it",
    note: "Regulation nodes are labels to confirm with a compliance owner before use with a client.",
  },
  {
    slug: "end-of-life",
    pack: "ent",
    question: "Which applications run on end-of-life technology or vulnerable libraries, which standard governs them, and who owns them?",
    title: "End of life: from a technology release to the applications it puts at risk",
    why: "Technology nodes carry real end-of-life dates. The graph walks from a release to every component built with it, up to the applications and enterprises, and across to vulnerable libraries and the standard that governs the product.",
    start: "Technology",
    startNote: "A release past its end-of-life date, such as TECH-nginx-1.20",
    steps: [
      { edge: "BUILT_WITH", dir: "in", parent: -1, note: "Find every component built on the release, and since when it was pinned." },
      { edge: "PART_OF", dir: "out", parent: 0, note: "Roll components up to their applications." },
      { edge: "USES_LIBRARY", dir: "out", parent: 0, note: "Check the same components for vulnerable libraries." },
      { edge: "GOVERNS_PRODUCT", dir: "in", parent: -1, note: "Find the architecture standard that mandates or governs the product." },
      { edge: "BELONGS_TO", dir: "out", parent: 1, note: "Name the enterprise that owns each application." },
    ],
    returns: [
      { node: "Technology", fields: "product, cycle, eol_date, status" },
      { node: "Application", fields: "name, criticality, lifecycle" },
      { node: "Library", fields: "name, version, vulnerable, advisory" },
      { node: "Standard", fields: "name, framework, mandates_product" },
    ],
    gql: `GRAPH EAiQ
MATCH (t:Technology)<-[w:BUILT_WITH]-(c:Component)-[:PART_OF]->(a:Application)
WHERE t.status = 'eol'
OPTIONAL MATCH (c)-[:USES_LIBRARY]->(l:Library {vulnerable: true})
OPTIONAL MATCH (s:Standard)-[:GOVERNS_PRODUCT]->(t)
RETURN t.product, t.cycle, t.eol_date, a.name, a.criticality, l.name, s.name`,
    parts: [
      { ask: "Which applications run on end-of-life technology?", steps: [0, 1], gives: "Components built with the release past its end-of-life date, rolled up to their applications" },
      { ask: "Or on vulnerable libraries?", steps: [2], gives: "The same components' libraries, flagged where a vulnerability is on record" },
      { ask: "Which standard governs them?", steps: [3], gives: "The architecture standard that governs the product" },
      { ask: "Who owns them?", steps: [4], gives: "The enterprise that owns each application" },
    ],
    fragment: { text: "Component COMP-BANK-0001 is built with TECH-nginx-1.20, uses library LIB-logcore and belongs to APP-BANK-001", ids: ["COMP-BANK-0001", "TECH-nginx-1.20", "LIB-logcore", "APP-BANK-001"] },
    result: { headline: "At the bank, 36 of 68 applications (52.9%) run on end-of-life technology, 7 of them tier-1", lines: ["Halden: 18 applications (37.5%), 4 tier-1", "Zenith: 8 applications (15.4%), none tier-1"] },
    agents: ["E1", "E4"],
    engine: "Scan engine scores the exposure, the portfolio engine proposes a 7R path for each application",
  },
  {
    slug: "cloud-cost",
    pack: "ent",
    question: "Which cloud resources are idle or untagged, which application pays for them, what capability does it support, and who decided on it?",
    title: "Cloud cost: from a billed resource to the owner and the decision",
    why: "Cloud bills only reconcile when each resource is tied to an application. The graph walks from a resource to the application that deploys it, its enterprise, the capability it supports and the architecture decision on record.",
    start: "CloudResource",
    startNote: "A billed resource, such as RES-0001",
    steps: [
      { edge: "DEPLOYED_AS", dir: "in", parent: -1, note: "Find the application deployed as this resource." },
      { edge: "BELONGS_TO", dir: "out", parent: 0, note: "Name the enterprise that pays." },
      { edge: "SUPPORTS_CAPABILITY", dir: "out", parent: 0, note: "Find the business capability the application supports." },
      { edge: "DECIDES_ON", dir: "in", parent: 0, note: "Find any architecture decision made about the application." },
    ],
    returns: [
      { node: "CloudResource", fields: "service_name, environment, avg_cpu_pct, monthly_base_inr, tag_application, tag_owner" },
      { node: "Application", fields: "name, annual_run_cost_inr, infra_cost_inr" },
      { node: "Capability", fields: "name, level" },
      { node: "Decision", fields: "forum, decision, approver, status" },
    ],
    gql: `GRAPH EAiQ
MATCH (r:CloudResource)<-[:DEPLOYED_AS]-(a:Application)-[:BELONGS_TO]->(e:Enterprise)
WHERE r.avg_cpu_pct < 10 OR r.tag_application IS NULL
OPTIONAL MATCH (a)-[:SUPPORTS_CAPABILITY]->(cap:Capability)
OPTIONAL MATCH (d:Decision)-[:DECIDES_ON]->(a)
RETURN r.id, r.avg_cpu_pct, r.monthly_base_inr, a.name, e.name, cap.name, d.decision`,
    parts: [
      { ask: "Which cloud resources are idle or untagged?", steps: [], gives: "Resources with low average CPU or a missing application or owner tag, with their monthly cost" },
      { ask: "Which application pays for them?", steps: [0, 1], gives: "The application deployed as each resource, and the enterprise that owns it" },
      { ask: "What capability does it support?", steps: [2], gives: "The business capability the application supports" },
      { ask: "Who decided on it?", steps: [3], gives: "Any architecture decision on record: forum, decision and approver" },
    ],
    fragment: { text: "Resource RES-0001 is deployed as application APP-BANK-004, which is hosted in cloud account ACCT-BANK-3", ids: ["RES-0001", "APP-BANK-004", "ACCT-BANK-3"] },
    result: { headline: "Zenith Commerce has 16 idle non-production resources costing ₹11,07,270 a month, and 170 of 252 have no owner tag", lines: ["Bharat Mercantile Bank: 4 idle, ₹2,64,080 a month, 7 with no owner tag", "Halden: 2 idle, ₹1,56,026 a month, 18 with no owner tag"] },
    agents: ["E4"],
    engine: "Scan engine ranks idle and untagged spend by value over effort",
  },
];

export const findTraversal = (slug: string) => TRAVERSALS.find((t) => t.slug === slug);

export interface ResolvedStep extends Step {
  index: number;
  from: string;
  to: string;
  rows: number;
  example: EdgeType["example"];
}

/** Walk the path and check every step against the ontology. Throws if a step is not a real relationship. */
export function resolve(t: Traversal): ResolvedStep[] {
  const out: ResolvedStep[] = [];
  t.steps.forEach((s, i) => {
    const e = EDGE_TYPES.find((x) => x.name === s.edge);
    if (!e) throw new Error(`${t.slug}: unknown relationship ${s.edge}`);
    const from = s.parent < 0 ? t.start : out[s.parent].to;
    const ok = s.dir === "out" ? e.from === from : e.to === from;
    if (!ok) throw new Error(`${t.slug} step ${i}: ${s.edge} does not ${s.dir === "out" ? "leave" : "arrive at"} ${from}`);
    out.push({ ...s, index: i, from, to: s.dir === "out" ? e.to : e.from, rows: e.rows, example: e.example });
  });
  return out;
}

export function traversalNodes(t: Traversal, upTo = Infinity): Set<string> {
  const steps = resolve(t).filter((s) => s.index <= upTo);
  const set = new Set<string>([t.start]);
  steps.forEach((s) => (set.add(s.from), set.add(s.to)));
  return set;
}

export function traversalEdges(t: Traversal, upTo = Infinity): Set<string> {
  return new Set(resolve(t).filter((s) => s.index <= upTo).map((s) => s.edge));
}

export function scale(t: Traversal) {
  const edges = [...traversalEdges(t)];
  const rows = EDGE_TYPES.filter((e) => edges.includes(e.name)).reduce((a, e) => a + e.rows, 0);
  return { edgeTypes: edges.length, rows, nodeTypes: traversalNodes(t).size };
}

// Fail loudly in development and at build time if any path stops matching the ontology.
TRAVERSALS.forEach(resolve);

const REAL_IDS = new Set(EDGE_TYPES.flatMap((e) => (e.example ? e.example : [])));
TRAVERSALS.forEach((t) => {
  const covered = new Set(t.parts.flatMap((p) => p.steps));
  t.steps.forEach((_, i) => {
    if (!covered.has(i)) throw new Error(`${t.slug}: hop ${i + 1} is not part of any answer`);
  });
  t.parts.forEach((p) => p.steps.forEach((i) => {
    if (i < 0 || i >= t.steps.length) throw new Error(`${t.slug}: "${p.ask}" points at a hop that does not exist`);
  }));
  t.fragment.ids.forEach((id) => {
    if (!REAL_IDS.has(id)) throw new Error(`${t.slug}: fragment ID ${id} is not an example in the ontology file`);
    if (!t.fragment.text.includes(id)) throw new Error(`${t.slug}: fragment text does not mention ${id}`);
  });
});
void NODE_TYPES;
