/**
 * Defined additions to the EAiQ ontology, from docs/EAiQ-ontology-final.md.
 *
 * The 28 types in eaiqOntology.ts are populated in the reference dataset. The
 * types here are defined in the schema and filled from a client's own systems.
 * Everything below is plain data so the pages can render it without logic.
 */

export type GroupId = "trust" | "people" | "delivery" | "measure" | "curation" | "plant" | "estate";

export const GROUPS: Record<GroupId, { label: string; color: string; blurb: string }> = {
  trust: { label: "Trust and audit", color: "#7c3aed", blurb: "Every figure, every answer and every approval is a record in the graph." },
  people: { label: "People and ownership", color: "#0284c7", blurb: "Who owns what, who is on call, and who may see or do what." },
  delivery: { label: "Release and delivery", color: "#ea580c", blurb: "Deployments, release gates, rollbacks and the changes behind them." },
  measure: { label: "Measurement", color: "#0d9488", blurb: "The 12 estate measures, their values over time, targets and ranked opportunities." },
  curation: { label: "Curation and knowledge", color: "#db2777", blurb: "Proposed links waiting for a person, documents, and public advisories." },
  plant: { label: "Facility depth", color: "#475569", blurb: "Reservations, network, cooling loops, change windows, work orders and forecasts." },
  estate: { label: "Estate depth", color: "#16a34a", blurb: "Application functions, vulnerabilities, licences, architecture rules and migration waves." },
};

export interface DesignedNode {
  id: string;
  group: GroupId;
  desc: string;
  props: string[];
  /** Agent codes that read or write this type. */
  agents: string[];
}

export interface DesignedEdge {
  name: string;
  from: string;
  /** "*" means any node type. */
  to: string;
  props: string[];
}

const nd = (id: string, group: GroupId, desc: string, props: string[], agents: string[]): DesignedNode => ({ id, group, desc, props, agents });

const ALL = ["D1", "D2", "D3", "D4", "E1", "E2", "E3", "E4", "S1", "S2"];

export const DESIGNED_NODES: DesignedNode[] = [
  /* Trust and audit */
  nd("Fact", "trust", "One computed figure, list or verdict, with the function and version that produced it and a hash of its inputs. Gemini may quote only facts.", ["id", "kind", "value", "unit", "computed_by", "computed_at", "input_hash", "origin"], ALL),
  nd("Answer", "trust", "A question, the plan the orchestrator made, the text that was written and the result of the number check.", ["id", "question", "plan", "text", "check", "model", "asked_by"], ALL),
  nd("Approval", "trust", "A person's decision on an action an agent proposed: an ITSM change, a pull request, a rollback, a waiver, a retirement.", ["id", "action", "decided_at", "outcome", "reason"], ["D1", "D3", "D4", "E1", "E2", "E3", "E4"]),
  nd("AgentIdentity", "trust", "The identity each agent acts under, and the tools it is allowed to use.", ["id", "code", "tools"], ALL),

  /* People and ownership */
  nd("Person", "people", "A named person who can own, approve, be on call or ask a question.", ["id", "name", "role", "email"], ["D1", "D4", "E3"]),
  nd("Team", "people", "A group that owns applications, plant, runbooks and pipelines.", ["id", "name", "kind"], ["D1", "D4", "E3"]),
  nd("OnCall", "people", "A shift that covers a team, with the person on it.", ["id", "starts_at", "ends_at"], ["D1", "D4", "E3"]),
  nd("Role", "people", "A named set of permissions, scoped to a site or an enterprise.", ["id", "name", "scope_kind"], ["D1", "D2", "D3", "D4", "E1", "E2", "E3", "E4"]),

  /* Release and delivery */
  nd("Deployment", "delivery", "One release of a component to an environment, with its version, result and canary share.", ["id", "deployed_at", "release_version", "environment", "result", "canary_pct"], ["E2", "E3"]),
  nd("Gate", "delivery", "A release check in a pipeline: build, test, security, quality, reach or approval.", ["id", "kind", "owner_team", "avg_delay_min", "flaky_pct"], ["E3", "E4"]),
  nd("GateResult", "delivery", "The verdict of one gate on one deployment, and the incident it later missed, if any.", ["id", "verdict", "ran_at", "reason"], ["E3"]),
  nd("Rollback", "delivery", "A proposed rollback of a deployment, with its scope and status. It waits for the on-call engineer.", ["id", "proposed_at", "scope", "status"], ["E3"]),
  nd("PullRequest", "delivery", "A proposed code change, opened by an agent or a person, that waits for an owner.", ["id", "title", "opened_at", "status"], ["E2", "E3"]),
  nd("Change", "delivery", "A planned change to plant or software, with its window and its approval.", ["id", "kind", "planned_for", "status"], ["D4", "E2"]),

  /* Measurement */
  nd("Measure", "measure", "One of the 12 estate measures, with its formula, unit and direction.", ["id", "area", "label", "formula", "unit", "higher_is_better"], ["E4"]),
  nd("MeasureValue", "measure", "A measure's value for an enterprise on a date, or Unmeasured when the data is not there.", ["id", "scope", "value", "as_of", "data_status"], ["E4"]),
  nd("Target", "measure", "The value a measure should reach, who agreed it and when.", ["id", "value", "agreed_by", "agreed_on"], ["E4"]),
  nd("Opportunity", "measure", "A ranked thing to fix, with its value in rupees, its effort (Small 1, Medium 2, Large 3), its score and its owner.", ["id", "title", "area", "value_inr", "effort", "score", "status"], ["E4", "E1"]),

  /* Curation and knowledge */
  nd("ProposedLink", "curation", "A link an agent proposes with a confidence and its evidence. It becomes a real relationship only when a person confirms it.", ["id", "kind", "confidence", "evidence", "origin"], ["S2", "E2"]),
  nd("Review", "curation", "A person's review of a proposed link: open, confirmed or rejected.", ["id", "status", "reviewer", "decided_at"], ["S2", "E2"]),
  nd("Document", "curation", "A manual, standard, drawing, as-built record or advisory, with its source and validity.", ["id", "kind", "source", "valid_from"], ["S1", "E1"]),
  nd("Chunk", "curation", "A passage of a document with its embedding, so search can match meaning as well as words.", ["id", "document_id", "text", "embedding"], ["S1"]),
  nd("Advisory", "curation", "A public advisory for a make and model, with its source and date. Always labelled external.", ["id", "source_url", "published_on", "severity", "product", "version_range"], ["S1"]),

  /* Facility depth */
  nd("Reservation", "plant", "Space and power held for a customer ask, released automatically when it expires.", ["id", "kw", "racks", "expires_at"], ["D2"]),
  nd("NetworkDevice", "plant", "A switch or router that serves racks, so a failure can be followed to the hosts behind it.", ["id", "kind", "site_id"], ["D1"]),
  nd("CoolingLoop", "plant", "A chilled-water loop that connects chillers to the CRAH units it feeds.", ["id", "site_id", "capacity_kw"], ["D1", "D2"]),
  nd("ChangeWindow", "plant", "An approved period in which planned work may happen.", ["id", "starts_at", "ends_at", "site_id"], ["D4"]),
  nd("FreezePeriod", "plant", "A period in which no planned change is allowed, for a site or a tenant.", ["id", "starts_at", "ends_at", "reason"], ["D4"]),
  nd("WorkOrder", "plant", "A maintenance job on an asset, linked to the incident or the approval behind it.", ["id", "kind", "opened_at", "hours_spent", "team"], ["D3", "D4"]),
  nd("Forecast", "plant", "A predicted failure window for an asset, with its confidence, act-by date and the inputs it used.", ["id", "window_start", "window_end", "confidence", "act_by", "input_hash"], ["D3"]),

  /* Estate depth */
  nd("ApplicationFunction", "estate", "One thing an application does, so overlap between applications can be found and the gap named.", ["id", "name", "app_id"], ["E1"]),
  nd("Vulnerability", "estate", "A known vulnerability with its identifier and severity, on a library or a technology release.", ["id", "cve", "severity", "published_on"], ["E1"]),
  nd("Vendor", "estate", "A supplier of software or services.", ["id", "name"], ["E1"]),
  nd("Licence", "estate", "A subscription or licence for an application, with its cost and renewal date.", ["id", "annual_cost_inr", "renewal_date", "seats", "seats_used"], ["E1"]),
  nd("Rule", "estate", "An architecture rule drawn from a standard, in one of the four TOGAF domains.", ["id", "domain", "text", "standard_id", "confirmed"], ["E1"]),
  nd("Finding", "estate", "A place where an application breaks a rule, with the evidence.", ["id", "severity", "evidence", "found_on"], ["E1"]),
  nd("MigrationWave", "estate", "A group of applications moved together, ordered by what they depend on.", ["id", "name", "sequence"], ["E1"]),
];

const ed = (name: string, from: string, to: string | string[], props: string[] = []): DesignedEdge[] =>
  (Array.isArray(to) ? to : [to]).map((t) => ({ name, from, to: t, props }));

export const DESIGNED_EDGES: DesignedEdge[] = [
  ...ed("ABOUT", "Fact", "*"),
  ...ed("DERIVED_FROM", "Fact", "Fact"),
  ...ed("CITED_IN", "Fact", "Answer"),
  ...ed("USED_FACT", "Answer", "Fact"),
  ...ed("ASKED_BY", "Answer", "Person"),
  ...ed("APPROVES", "Approval", ["Change", "PullRequest", "Rollback", "Decision", "Opportunity", "WorkOrder"]),
  ...ed("DECIDED_BY", "Approval", "Person"),
  ...ed("REQUESTED_BY", "Approval", "AgentIdentity"),

  ...ed("MEMBER_OF", "Person", "Team"),
  ...ed("HAS_ROLE", "Person", "Role"),
  ...ed("OWNS", "Team", ["Application", "Asset", "Runbook", "Pipeline"]),
  ...ed("COVERS", "OnCall", "Team"),
  ...ed("STAFFED_BY", "OnCall", "Person"),
  ...ed("SCOPED_TO", "Role", ["Site", "Enterprise"]),

  ...ed("OF_COMPONENT", "Deployment", "Component"),
  ...ed("BY_PIPELINE", "Deployment", "Pipeline"),
  ...ed("CAUSED", "Deployment", "Incident"),
  ...ed("RUNS_IN", "Gate", "Pipeline"),
  ...ed("FOR_DEPLOYMENT", "GateResult", "Deployment"),
  ...ed("OF_GATE", "GateResult", "Gate"),
  ...ed("MISSED", "GateResult", "Incident"),
  ...ed("ROLLS_BACK", "Rollback", "Deployment"),
  ...ed("IN_REPO", "PullRequest", "Repo"),
  ...ed("CHANGES", "PullRequest", "Component"),
  ...ed("TARGETS", "Change", ["Asset", "Component"]),

  ...ed("OF_MEASURE", "MeasureValue", "Measure"),
  ...ed("FOR_ENTERPRISE", "MeasureValue", "Enterprise"),
  ...ed("HAS_FACT", "MeasureValue", "Fact"),
  ...ed("FOR_MEASURE", "Target", "Measure"),
  ...ed("IMPROVES", "Opportunity", "Measure"),
  ...ed("OWNED_BY_TEAM", "Opportunity", "Team"),

  ...ed("PROPOSES_FROM", "ProposedLink", "*"),
  ...ed("PROPOSES_TO", "ProposedLink", "*"),
  ...ed("REVIEWED_IN", "ProposedLink", "Review"),
  ...ed("DESCRIBES", "Document", "*"),
  ...ed("CHUNK_OF", "Chunk", "Document"),
  ...ed("AFFECTS_MODEL", "Advisory", "AssetModel"),
  ...ed("AFFECTS_TECH", "Advisory", "Technology"),

  ...ed("RESERVES", "Reservation", "Hall"),
  ...ed("HELD_BY", "Reservation", "Tenant"),
  ...ed("CONNECTS_RACK", "NetworkDevice", "Rack"),
  ...ed("LOOP_SERVES", "CoolingLoop", "Asset"),
  ...ed("WINDOW_AT", "ChangeWindow", "Site"),
  ...ed("FREEZES", "FreezePeriod", "Site"),
  ...ed("WORK_ON", "WorkOrder", "Asset"),
  ...ed("WORK_FOR", "WorkOrder", "Incident"),
  ...ed("FORECASTS", "Forecast", "Asset"),

  ...ed("FUNCTION_OF", "ApplicationFunction", "Application"),
  ...ed("OVERLAPS_WITH", "ApplicationFunction", "ApplicationFunction"),
  ...ed("AFFECTS_LIBRARY", "Vulnerability", "Library"),
  ...ed("AFFECTS_RELEASE", "Vulnerability", "Technology"),
  ...ed("SUPPLIED_BY", "Application", "Vendor"),
  ...ed("LICENCE_FOR", "Licence", "Application"),
  ...ed("LICENSED_FROM", "Licence", "Vendor"),
  ...ed("DRAWN_FROM", "Rule", "Standard"),
  ...ed("FOUND_IN", "Finding", "Application"),
  ...ed("BREAKS", "Finding", "Rule"),
  ...ed("IN_WAVE", "Application", "MigrationWave"),
];

export const designedNode = (id: string) => DESIGNED_NODES.find((n) => n.id === id);
export const designedEdgesFrom = (id: string) => DESIGNED_EDGES.filter((e) => e.from === id);
export const designedEdgesTo = (id: string) => DESIGNED_EDGES.filter((e) => e.to === id && e.from !== id);

/** The four origins a node or relationship can carry. */
export const ORIGINS = [
  { id: "observed", label: "Observed", text: "Read from a system of record: a DCIM, a BMS, a CMDB, a pipeline, a bill." },
  { id: "derived", label: "Derived", text: "Computed by the engine from observed facts. Stored with the function, version and inputs that produced it." },
  { id: "proposed", label: "Proposed", text: "Suggested by an agent with a confidence and evidence. Not a fact until a person confirms it." },
  { id: "external", label: "External", text: "Public information such as an advisory, always labelled with its source and date." },
] as const;

/** The modelling rules the whole graph follows. */
export const RULES = [
  { t: "Stable, readable IDs", d: "Every node has an ID a person can find, such as MUM1-PDU-H1-B2 or APP-BANK-001. Every Fact resolves to one." },
  { t: "Facts and proposals stay apart", d: "Each node and relationship carries an origin, a confidence and its evidence. Proposals are first-class records, promoted only on approval." },
  { t: "Current state in the graph, history in facts", d: "Hourly and daily measurements live in fact tables. A few relationships carry valid-from and valid-to dates, so “what changed” can be asked." },
  { t: "Computed, never stored as truth", d: "Capacity headroom, penalties, 7R scores and measure values are derived. The graph keeps the inputs and the Fact, so any number can be reproduced." },
  { t: "Access follows the graph", d: "A role is scoped to a site or an enterprise, so what a person sees is a filter on the graph, not only a check on a route." },
  { t: "Writes are records, not actions", d: "No agent changes plant or code. The only writes are proposals and approvals. A person turns a proposal into an approval." },
  { t: "One schema, two views", d: "The facility and the IT estate share one graph. Tenant to enterprise, application to site and component to server are the bridge." },
] as const;
