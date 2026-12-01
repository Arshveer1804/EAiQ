/**
 * The questions the graph answers. Results are computed over the v2.4 synthetic
 * reference dataset (question_results.json). Amounts are in rupees, written in
 * the Indian grouping. The data is synthetic and not client data.
 */

export interface KgQuestion {
  id: number;
  question: string;
  pack: "dc" | "ent" | "both";
  agents: string[];
  /** Node types the question walks through. */
  nodes: string[];
  /** The computed result on the reference dataset. Null when the question is defined but not yet populated. */
  result: string | null;
  /** The traversal page that walks this question, if one exists. */
  traversal?: string;
}

export const QUESTIONS: KgQuestion[] = [
  { id: 1, question: "If this feed is lost, which racks and tenants go down, and what is the penalty?", pack: "dc", agents: ["D4", "D1"], nodes: ["Asset", "Rack", "Tenant", "Contract"], result: "Losing the NOI1 feed and generators takes out 192 racks, 105 of them the bank's, with a 60 minute notice duty. A MUM1 PDU pair down for 4 hours puts 40 racks and ₹8,75,000 at stake.", traversal: "feed-failure" },
  { id: 2, question: "Which of these alerts is the cause, which are symptoms, and which are unrelated?", pack: "dc", agents: ["D1"], nodes: ["Alert", "Asset", "Incident"], result: "MUM1 raised 12 alerts: 1 cause (MUM1-PDU-H1-B2), 8 symptoms, 1 upstream consequence and 2 unrelated. CHN1 raised 10 with one cause, CHN1-CHWP-H1-2.", traversal: "root-cause" },
  { id: 3, question: "Is it safe to take this asset out of service while other alerts are open?", pack: "dc", agents: ["D4"], nodes: ["Asset", "Rack", "Alert", "Booking"], result: "Taking MUM1-PDU-H1-A2 out leaves 40 racks on a single path. With the B2 alert open, one more failure loses all 40, so the safe window starts after the repair ends." },
  { id: 4, question: "Which halls have power or cooling that cannot be sold?", pack: "dc", agents: ["D2"], nodes: ["Hall", "Asset", "Rack"], result: "MUM2-HALL-H2 has 378 kW stranded, cooling-bound. MUM2-HALL-H1 has 216 kW and MUM1-HALL-H2 has 120 kW." },
  { id: 5, question: "Where can 20 racks at 10 kW go?", pack: "dc", agents: ["D2"], nodes: ["Hall", "Rack", "Asset"], result: "MUM2-HALL-H3 fits it with 863 kW of rated headroom and 97 vacant racks. HYD1-HALL-H3 and HYD1-HALL-H2 also qualify." },
  { id: 6, question: "Which battery strings are drifting, and does a bad lot explain it?", pack: "dc", agents: ["D3"], nodes: ["Asset", "AssetModel", "MaintenanceRecord", "Rack"], result: "Of 180 strings checked, MUM1-BATT-H1-A1-S2 (+7.5 °C) and HYD1-BATT-H1-A1-S2 (+7.4 °C) stand out, both from lot LOT-7731, behind 160 and 96 racks." },
  { id: 7, question: "A storm over these racks: which applications are hit?", pack: "both", agents: ["D1", "E1"], nodes: ["Rack", "Server", "Component", "Application"], result: "A storm over 40 racks reaches 26 applications, all the bank's, including 10 tier-1 applications such as FinCore, PayRail and CardAuth." },
  { id: 8, question: "What is the blast radius of a shared service?", pack: "ent", agents: ["E2"], nodes: ["Component", "Application"], result: "IdentityGate has 31 direct callers and 88 in all, reaching 60 applications, 13 of them tier-1, with 7 weak links to confirm." },
  { id: 9, question: "How many incidents trace back to a deployment?", pack: "ent", agents: ["E3"], nodes: ["Incident", "Component", "Application"], result: "49 of 57 incidents at Zenith Commerce (86%), 63 of 82 at the bank (77%) and 41 of 54 at Halden (76%).", traversal: "bad-release" },
  { id: 10, question: "How much cloud cost can be attributed to an application, by tag and by graph?", pack: "ent", agents: ["E4"], nodes: ["CloudResource", "Application", "CloudAccount"], result: "Tags attribute 97.8% of the bank's cloud bill, 83.0% of Halden's and 65.1% of Zenith's. The graph attributes 100%, on the assumption that application-to-resource links exist." },
  { id: 11, question: "What should each enterprise fix first?", pack: "ent", agents: ["E4"], nodes: ["Application", "Decision", "Pipeline", "CloudResource", "Technology"], result: "At the bank: retire the decided applications (₹2.6 crore at effort 2), then end-of-life technology on tier-1 applications (₹2.8 crore at effort 4), flaky pipelines and idle non-production cloud." },
  { id: 12, question: "Which decisions were taken but never carried out?", pack: "ent", agents: ["E1"], nodes: ["Decision", "Application"], result: "DEC-001 retired LegacyGL on 9 February 2025. It is still running, still costing ₹1.36 crore and still has 3 dependents." },
  { id: 13, question: "Which planned changes would leave racks on a single path?", pack: "dc", agents: ["D4"], nodes: ["Asset", "Rack", "Alert"], result: "Taking MUM1-ATS-A out puts 480 racks on a single path. With open alerts, 40 of them would be one failure from an outage." },
  { id: 14, question: "Which assets are ageing and matter most?", pack: "dc", agents: ["D3"], nodes: ["Asset", "AssetModel", "Rack", "Tenant"], result: "By age alone the NOI1 CRAH units rank first. Weighted by tenants and replacement cost, battery strings at HYD1 and MUM1 come first." },
  { id: 15, question: "How does penalty exposure compare with the cost of preventive work?", pack: "dc", agents: ["D3", "D4"], nodes: ["Contract", "Tenant", "Asset"], result: "A 4 hour MUM1 PDU outage carries ₹8,75,000 of penalty exposure, set beside ₹25,00,000 of preventive work." },
  { id: 16, question: "How much of the estate runs on end-of-life technology?", pack: "ent", agents: ["E1", "E4"], nodes: ["Component", "Technology", "Application"], result: "36 of the bank's 68 applications (52.9%) run on end-of-life technology, 7 of them tier-1. Halden has 18 (37.5%) and Zenith 8 (15.4%).", traversal: "end-of-life" },
  { id: 17, question: "Which retired applications are still running, in what order should they go?", pack: "ent", agents: ["E1"], nodes: ["Decision", "Application", "Component"], result: "At the bank, LegalCase has no dependents and costs ₹80 lakh, then LegacyGL (3 dependents, ₹1.36 crore), CollectionsPlus and ChequeClear." },
  { id: 18, question: "How reliable are the pipelines?", pack: "ent", agents: ["E3", "E4"], nodes: ["Pipeline", "Repo", "Incident"], result: "Failure rates are 12.3% at the bank, 13.5% at Halden and 14.4% at Zenith, with 7, 12 and 12 flaky pipelines." },
  { id: 19, question: "Which cloud resources are idle or untagged?", pack: "ent", agents: ["E4"], nodes: ["CloudResource", "Application", "Capability", "Decision"], result: "Zenith has 16 idle non-production resources costing ₹11,07,270 a month, and 170 of its 252 resources have no owner tag.", traversal: "cloud-cost" },
  { id: 20, question: "How many applications break an architecture standard?", pack: "ent", agents: ["E1"], nodes: ["Standard", "Technology", "Component", "Application"], result: "At the bank, 49 applications are not on the mandated core database and 15 are not on a Java LTS release." },
  { id: 21, question: "Which applications breach data-residency rules?", pack: "ent", agents: ["E1"], nodes: ["Application", "Regulation", "CloudAccount", "Site"], result: "3 breaches: UPIGateway (bank), ClientDataMart (Halden) and PaymentTokenVault (Zenith). Two cross-border personal-data flows need review.", traversal: "data-residency" },
  { id: 22, question: "Where is disaster recovery weak?", pack: "both", agents: ["E1", "D4"], nodes: ["Application", "Site", "Asset"], result: "6 bank applications recover at a site on a single power path, 3 share the primary's utility grid and 3 have no disaster recovery." },
  { id: 23, question: "What does a whole-site event at a shared colocation site cost?", pack: "both", agents: ["D1", "E1"], nodes: ["Site", "Rack", "Tenant", "Application"], result: "A MUM1 site event hits 480 racks and 10 tenants, ₹52,15,000 of penalty over 4 hours, and 10 tier-1 bank applications, 6 of them with recovery on another grid." },
  { id: 24, question: "What does an owned data center cost against colocation?", pack: "both", agents: ["E4", "D2"], nodes: ["Site", "Contract", "Enterprise"], result: "PUN1 costs ₹9,444 per rated kW a month and NOI1 ₹17,618, against a colocation median of ₹9,316. The cost basis is synthetic." },
  { id: 25, question: "How does each enterprise compare?", pack: "ent", agents: ["E4"], nodes: ["Enterprise", "Application", "Incident"], result: "The bank is 65% on-premises and 29% cloud with 15 tier-1 applications. Zenith is 12% on-premises and 71% cloud." },
  { id: 26, question: "Which assets are past their design life?", pack: "dc", agents: ["D3"], nodes: ["Asset", "AssetModel", "Site"], result: "25 assets are past design life: 20 at NOI1 (₹5.8 crore to replace) and 5 at PUN1 (₹99 lakh)." },

  { id: 27, question: "For this incident, which release gate did the faulty release slip through, and what has that gate caught in 90 days?", pack: "ent", agents: ["E3"], nodes: ["Incident", "Deployment", "GateResult", "Gate"], result: null },
  { id: 28, question: "Who is on call for the team that owns this asset, and who approved the last change on it?", pack: "both", agents: ["D1", "D4", "E3"], nodes: ["Asset", "Team", "OnCall", "Person", "Approval"], result: null },
  { id: 29, question: "Which answers used a fact that has since been recomputed?", pack: "both", agents: ["S1"], nodes: ["Answer", "Fact"], result: null },
  { id: 30, question: "What is the estate score for this enterprise on each of the 12 measures, and which are unmeasured?", pack: "ent", agents: ["E4"], nodes: ["Measure", "MeasureValue", "Enterprise"], result: null },
  { id: 31, question: "Which three opportunities rank highest on value over effort, and who owns each?", pack: "ent", agents: ["E4"], nodes: ["Opportunity", "Measure", "Team"], result: null },
  { id: 32, question: "Which proposed links are waiting for review, weakest first?", pack: "both", agents: ["S2"], nodes: ["ProposedLink", "Review"], result: null },
  { id: 33, question: "Which approvals were declined, by whom, and what had the agent proposed?", pack: "both", agents: ["D1", "D3", "D4", "E1", "E2", "E3", "E4"], nodes: ["Approval", "Person", "AgentIdentity"], result: null },
  { id: 34, question: "Is every number in this answer backed by a fact?", pack: "both", agents: ["S1"], nodes: ["Answer", "Fact"], result: null },
];

export const ANSWERED = QUESTIONS.filter((q) => q.result);
export const DEFINED = QUESTIONS.filter((q) => !q.result);
