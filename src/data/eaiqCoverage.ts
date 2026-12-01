/** What each feature reads from the graph: types populated in the reference dataset, and types the ontology adds. */

export interface FeatureReads {
  /** Types in the reference dataset. */
  reads: string[];
  /** Types defined by the ontology additions. */
  adds: string[];
  note?: string;
}

export const COVERAGE: Record<string, FeatureReads> = {
  "ceo-command-view": { reads: ["Site", "Hall", "Rack", "Asset", "Incident", "Contract"], adds: ["Fact"] },
  "digital-twin-and-capacity-planner": { reads: ["Hall", "Row", "Rack", "Asset", "AssetModel"], adds: ["Reservation", "CoolingLoop", "Fact"] },
  "predictive-maintenance": { reads: ["Asset", "AssetModel", "MaintenanceRecord"], adds: ["Forecast", "WorkOrder", "Approval"] },
  "facility-knowledge-graph": { reads: ["Site", "Hall", "Row", "Rack", "Asset", "Tenant", "Contract", "Alert", "Runbook"], adds: [] },
  "event-correlation": { reads: ["Alert", "Incident", "Asset", "Rack", "Server", "Tenant"], adds: ["NetworkDevice", "CoolingLoop"] },
  "switchover-planner": { reads: ["Asset", "Rack", "Server", "Booking", "Contract", "Runbook"], adds: ["ChangeWindow", "FreezePeriod", "Change", "Approval"] },
  "incident-command": { reads: ["Incident", "Contract", "Tenant", "Runbook"], adds: ["Person", "Team", "OnCall"] },
  "ai-briefing-and-copilot": { reads: ["Incident", "Asset", "Rack", "Tenant"], adds: ["Fact", "Answer"] },
  "platform-access-and-audit": { reads: [], adds: ["Person", "Role", "AgentIdentity"] },
  "quality-and-handover": { reads: ["Asset", "AssetModel", "MaintenanceRecord"], adds: ["Document"], note: "Commissioning level records are defined with each engagement." },
  "semantic-search": { reads: ["Runbook", "RunbookStep", "Incident"], adds: ["Document", "Chunk"] },
  "advisory-grounding": { reads: ["AssetModel", "Technology"], adds: ["Advisory"] },

  "portfolio-rationalization": { reads: ["Application", "Capability", "Technology", "Library", "Regulation", "Decision"], adds: ["ApplicationFunction", "Vulnerability", "Licence", "Vendor", "MigrationWave", "Opportunity"] },
  "stack-analysis-and-togaf-comparison": { reads: ["Component", "Technology", "Standard", "Application"], adds: ["Rule", "Finding"] },
  "dependency-map-and-impact-sets": { reads: ["Component", "Repo", "Application"], adds: ["ProposedLink", "Review"] },
  "gated-releases": { reads: ["Pipeline", "Repo", "Component", "Incident"], adds: ["Deployment", "Gate", "GateResult", "PullRequest", "Approval"] },
  "production-support": { reads: ["Incident", "Component", "Pipeline"], adds: ["Deployment", "Rollback", "Approval", "OnCall"] },
  "scan-and-scorecard": { reads: ["Application", "CloudResource", "Pipeline", "Technology", "Enterprise"], adds: ["Measure", "MeasureValue", "Target", "Opportunity"] },
  "infrastructure-and-legacy-code-modernization": { reads: ["Application", "Component", "Technology", "Server"], adds: ["MigrationWave", "Change", "PullRequest"] },
  "seamless-operations-and-observability": { reads: ["Component", "Application", "Incident"], adds: ["Deployment", "Gate"] },
  "code-intelligence": { reads: ["Component", "Repo", "Library", "Application"], adds: ["PullRequest", "ProposedLink"], note: "Method and file level detail is shown on a sample change." },
  "link-review-queue": { reads: ["Component"], adds: ["ProposedLink", "Review", "Person"] },

  "guarded-answers": { reads: [], adds: ["Fact", "Answer"] },
  "one-front-door": { reads: [], adds: ["AgentIdentity", "Answer"] },
  "approval-before-action": { reads: [], adds: ["Approval", "Person", "AgentIdentity"] },
  "decision-log-and-audit": { reads: ["Decision"], adds: ["Approval", "Fact", "Answer"] },
  "role-based-access": { reads: ["Site", "Enterprise"], adds: ["Role", "Person", "AgentIdentity"] },
  "quality-gate": { reads: [], adds: ["Answer", "Fact"] },
};
