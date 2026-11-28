// GENERATED from the supplied EAiQ ONTOLOGY.md (v2.2) by a script. Do not edit by hand.
// Synthetic data, anchored to real endoflife.date and FOCUS 1.0 sources. Graph: Spanner Graph (GQL).

export type Domain = "space" | "power" | "ops" | "estate" | "eng" | "cloud" | "gov";

export interface NodeType {
  id: string;
  rows: number;
  props: string[];
  domain: Domain;
  desc: string;
}
export interface EdgeType {
  name: string;
  rows: number;
  from: string;
  to: string;
  /** One real example from the dataset: [from id, to id]. */
  example: [string, string] | null;
  props: string[];
}
export interface FactTable {
  name: string;
  rows: number;
  columns: string;
  links: string;
}

export const NODE_TYPES: NodeType[] = [
 {
  "id": "Alert",
  "rows": 23,
  "props": [
   "id",
   "site_id",
   "target_id",
   "target_type",
   "severity",
   "message",
   "alert_class",
   "raised_at",
   "status"
  ],
  "domain": "ops",
  "desc": "A live alarm raised on a power or cooling asset, or on a rack."
 },
 {
  "id": "Application",
  "rows": 168,
  "props": [
   "id",
   "enterprise_id",
   "name",
   "owner",
   "criticality",
   "hosting",
   "hosting_model",
   "data_class",
   "annual_run_cost_inr",
   "users",
   "lifecycle",
   "rto_hours",
   "primary_site_id",
   "dr_site_id",
   "infra_cost_inr"
  ],
  "domain": "estate",
  "desc": "A business application: its owner, criticality, hosting model, cost, users and recovery target."
 },
 {
  "id": "Asset",
  "rows": 887,
  "props": [
   "id",
   "site_id",
   "asset_type",
   "hall_id",
   "chain",
   "rated_kw",
   "rated_unit",
   "derate_factor",
   "redundancy_type",
   "redundancy_group",
   "units_required",
   "install_date",
   "design_life_years",
   "model_id",
   "status",
   "fuel_hours",
   "battery_lot"
  ],
  "domain": "power",
  "desc": "A piece of power or cooling plant: feed, ATS, transformer, UPS, battery string, PDU, RPP, chiller, CRAH, generator."
 },
 {
  "id": "AssetModel",
  "rows": 15,
  "props": [
   "id",
   "make",
   "model",
   "asset_type",
   "design_life_years",
   "replacement_cost_inr",
   "lead_time_days"
  ],
  "domain": "power",
  "desc": "A make and model of plant, with design life, replacement cost and lead time."
 },
 {
  "id": "Booking",
  "rows": 4,
  "props": [
   "id",
   "site_id",
   "asset_id",
   "starts_at",
   "ends_at",
   "purpose"
  ],
  "domain": "space",
  "desc": "A planned work window on an asset, such as a maintenance slot."
 },
 {
  "id": "Capability",
  "rows": 56,
  "props": [
   "id",
   "enterprise_id",
   "name",
   "level",
   "parent_id"
  ],
  "domain": "estate",
  "desc": "A business capability, in a hierarchy, that applications support."
 },
 {
  "id": "CloudAccount",
  "rows": 8,
  "props": [
   "id",
   "enterprise_id",
   "provider",
   "region",
   "country"
  ],
  "domain": "cloud",
  "desc": "A cloud account or subscription for one enterprise, in a provider and region."
 },
 {
  "id": "CloudResource",
  "rows": 371,
  "props": [
   "id",
   "enterprise_id",
   "app_id",
   "account_id",
   "provider",
   "region",
   "service_category",
   "service_name",
   "kind",
   "environment",
   "tag_application",
   "tag_owner",
   "avg_cpu_pct",
   "monthly_base_inr"
  ],
  "domain": "cloud",
  "desc": "A billable cloud resource tagged to an application, with its CPU use and monthly cost."
 },
 {
  "id": "Component",
  "rows": 370,
  "props": [
   "id",
   "enterprise_id",
   "app_id",
   "name",
   "kind"
  ],
  "domain": "estate",
  "desc": "A deployable part of an application: a service, a database, a job."
 },
 {
  "id": "Contract",
  "rows": 34,
  "props": [
   "id",
   "tenant_id",
   "site_id",
   "uptime_target_pct",
   "penalty_threshold_hours",
   "penalty_inr_per_hour",
   "notification_minutes",
   "price_inr_per_kw_month",
   "start_date",
   "end_date"
  ],
  "domain": "space",
  "desc": "A tenant's contract at a site: uptime target, penalty rate and notification time."
 },
 {
  "id": "Decision",
  "rows": 31,
  "props": [
   "id",
   "enterprise_id",
   "app_id",
   "forum",
   "decided_on",
   "decision",
   "rationale",
   "approver",
   "evidence_ref",
   "status"
  ],
  "domain": "gov",
  "desc": "An architecture decision taken in a forum, with its rationale, approver and evidence."
 },
 {
  "id": "Enterprise",
  "rows": 3,
  "props": [
   "id",
   "name",
   "kind",
   "hq_country",
   "story"
  ],
  "domain": "estate",
  "desc": "An organisation in the dataset: a bank, a GCC, a colocation operator."
 },
 {
  "id": "Hall",
  "rows": 16,
  "props": [
   "id",
   "name",
   "site_id",
   "design_it_kw",
   "rack_kw"
  ],
  "domain": "space",
  "desc": "A data hall at a site, with its design IT load and rack density."
 },
 {
  "id": "Incident",
  "rows": 219,
  "props": [
   "id",
   "domain",
   "site_id",
   "severity",
   "opened_at",
   "resolved_at",
   "duration_min",
   "root_cause",
   "root_cause_asset_id",
   "status",
   "used_runbook_id",
   "enterprise_id",
   "app_id",
   "caused_by_deployment"
  ],
  "domain": "ops",
  "desc": "An outage or degradation, with its root cause, duration and the runbook used."
 },
 {
  "id": "Library",
  "rows": 4,
  "props": [
   "id",
   "name",
   "version",
   "vulnerable",
   "advisory"
  ],
  "domain": "eng",
  "desc": "A software library, with its version and whether it carries a known vulnerability."
 },
 {
  "id": "MaintenanceRecord",
  "rows": 124,
  "props": [
   "id",
   "asset_id",
   "performed_on",
   "kind",
   "team",
   "outcome",
   "reading_value",
   "reading_name"
  ],
  "domain": "power",
  "desc": "A maintenance visit on an asset, with the reading taken and the outcome."
 },
 {
  "id": "Pipeline",
  "rows": 244,
  "props": [
   "id",
   "enterprise_id",
   "repo_id",
   "name",
   "stages"
  ],
  "domain": "eng",
  "desc": "A CI/CD pipeline that builds a repo, with its stages."
 },
 {
  "id": "Rack",
  "rows": 2048,
  "props": [
   "id",
   "site_id",
   "row_id",
   "hall_id",
   "position",
   "rated_kw",
   "current_load_kw",
   "tenant_id",
   "status",
   "density_zone"
  ],
  "domain": "space",
  "desc": "A rack in a row: rated and current load, the tenant who leases it, density zone."
 },
 {
  "id": "Regulation",
  "rows": 6,
  "props": [
   "id",
   "name",
   "requires_india_residency",
   "note"
  ],
  "domain": "gov",
  "desc": "A rule an application is subject to, such as an India data-residency requirement."
 },
 {
  "id": "Repo",
  "rows": 244,
  "props": [
   "id",
   "enterprise_id",
   "component_id",
   "name",
   "default_branch",
   "last_commit",
   "commits_90d",
   "test_coverage_pct"
  ],
  "domain": "eng",
  "desc": "A code repository for a component: activity over 90 days and test coverage."
 },
 {
  "id": "Row",
  "rows": 118,
  "props": [
   "id",
   "hall_id",
   "row_no"
  ],
  "domain": "space",
  "desc": "A row of racks in a hall."
 },
 {
  "id": "Runbook",
  "rows": 41,
  "props": [
   "id",
   "title",
   "applies_to_asset_type",
   "owner_team",
   "time_limit_min",
   "keywords"
  ],
  "domain": "ops",
  "desc": "A written procedure for an asset type, with an owner and a time limit."
 },
 {
  "id": "RunbookStep",
  "rows": 301,
  "props": [
   "id",
   "runbook_id",
   "seq",
   "kind",
   "text",
   "owner_team",
   "time_limit_min"
  ],
  "domain": "ops",
  "desc": "One step in a runbook, in order, with its own owner and time limit."
 },
 {
  "id": "Server",
  "rows": 1386,
  "props": [
   "id",
   "site_id",
   "rack_id",
   "enterprise_id",
   "hostname",
   "role",
   "draw_kw"
  ],
  "domain": "estate",
  "desc": "A physical server installed in a rack, with its role and power draw."
 },
 {
  "id": "Site",
  "rows": 6,
  "props": [
   "id",
   "name",
   "city",
   "state",
   "country",
   "kind",
   "operator",
   "owner_enterprise_id",
   "tier_design",
   "year_commissioned",
   "utility_grid",
   "seismic_zone",
   "dual_feed"
  ],
  "domain": "space",
  "desc": "A data center site: location, operator, tier design, grid and whether it is dual-fed."
 },
 {
  "id": "Standard",
  "rows": 9,
  "props": [
   "id",
   "enterprise_id",
   "name",
   "framework",
   "mandates_product"
  ],
  "domain": "gov",
  "desc": "An architecture standard that mandates a product, such as an approved database."
 },
 {
  "id": "Technology",
  "rows": 447,
  "props": [
   "id",
   "product",
   "product_title",
   "cycle",
   "eol_date",
   "release_date",
   "status",
   "source"
  ],
  "domain": "eng",
  "desc": "A product and release cycle, with its end-of-life date and support status."
 },
 {
  "id": "Tenant",
  "rows": 19,
  "props": [
   "id",
   "name",
   "kind",
   "tier",
   "base_util",
   "enterprise_id"
  ],
  "domain": "space",
  "desc": "A customer of a colocation site, or an enterprise that owns a workload."
 }
];

export const EDGE_TYPES: EdgeType[] = [
 {
  "name": "ACCOUNT_OF",
  "rows": 8,
  "from": "CloudAccount",
  "to": "Enterprise",
  "example": [
   "ACCT-BANK-1",
   "ENT-BANK"
  ],
  "props": []
 },
 {
  "name": "AFFECTS_APP",
  "rows": 193,
  "from": "Incident",
  "to": "Application",
  "example": [
   "INC-E-0001",
   "APP-BANK-001"
  ],
  "props": []
 },
 {
  "name": "BELONGS_TO",
  "rows": 168,
  "from": "Application",
  "to": "Enterprise",
  "example": [
   "APP-BANK-001",
   "ENT-BANK"
  ],
  "props": []
 },
 {
  "name": "BOOKED_ON",
  "rows": 4,
  "from": "Booking",
  "to": "Asset",
  "example": [
   "BK-MUM1-1",
   "MUM1-PDU-H1-B2"
  ],
  "props": []
 },
 {
  "name": "BUILDS",
  "rows": 244,
  "from": "Pipeline",
  "to": "Repo",
  "example": [
   "PL-BANK-0001",
   "REPO-BANK-0001"
  ],
  "props": []
 },
 {
  "name": "BUILT_WITH",
  "rows": 511,
  "from": "Component",
  "to": "Technology",
  "example": [
   "COMP-BANK-0001",
   "TECH-nginx-1.20"
  ],
  "props": [
   "pinned_since"
  ]
 },
 {
  "name": "CALLS",
  "rows": 519,
  "from": "Component",
  "to": "Component",
  "example": [
   "COMP-BANK-0004",
   "COMP-BANK-0087"
  ],
  "props": [
   "protocol",
   "evidence",
   "confidence"
  ]
 },
 {
  "name": "CAUSED_BY_DEPLOYMENT",
  "rows": 153,
  "from": "Incident",
  "to": "Component",
  "example": [
   "INC-E-0001",
   "COMP-BANK-0002"
  ],
  "props": [
   "deployment_id"
  ]
 },
 {
  "name": "CONTRACT_AT",
  "rows": 34,
  "from": "Contract",
  "to": "Site",
  "example": [
   "CTR-T-INDUS-MUM1",
   "MUM1"
  ],
  "props": []
 },
 {
  "name": "COOLS_ROW",
  "rows": 236,
  "from": "Asset",
  "to": "Row",
  "example": [
   "MUM1-CRAH-H1-01",
   "MUM1-ROW-H1-R01"
  ],
  "props": []
 },
 {
  "name": "DECIDES_ON",
  "rows": 31,
  "from": "Decision",
  "to": "Application",
  "example": [
   "DEC-001",
   "APP-BANK-016"
  ],
  "props": []
 },
 {
  "name": "DEPLOYED_AS",
  "rows": 371,
  "from": "Application",
  "to": "CloudResource",
  "example": [
   "APP-BANK-004",
   "RES-0001"
  ],
  "props": []
 },
 {
  "name": "DR_AT",
  "rows": 32,
  "from": "Application",
  "to": "Site",
  "example": [
   "APP-BANK-001",
   "NOI1"
  ],
  "props": []
 },
 {
  "name": "DR_RUNS_ON",
  "rows": 122,
  "from": "Component",
  "to": "Server",
  "example": [
   "COMP-BANK-0001",
   "NOI1-SRV-H1-R01-13-3"
  ],
  "props": []
 },
 {
  "name": "FEEDS",
  "rows": 1592,
  "from": "Asset",
  "to": "Asset",
  "example": [
   "MUM1-FEED-A",
   "MUM1-ATS-A"
  ],
  "props": [
   "chain",
   "normally_open",
   "kind"
  ]
 },
 {
  "name": "GOVERNS_PRODUCT",
  "rows": 9,
  "from": "Standard",
  "to": "Technology",
  "example": [
   "STD-BANK-db",
   "TECH-oracle-database-23"
  ],
  "props": []
 },
 {
  "name": "HALL_HAS_ROW",
  "rows": 118,
  "from": "Hall",
  "to": "Row",
  "example": [
   "MUM1-HALL-H1",
   "MUM1-ROW-H1-R01"
  ],
  "props": []
 },
 {
  "name": "HAS_CONTRACT",
  "rows": 34,
  "from": "Tenant",
  "to": "Contract",
  "example": [
   "T-INDUS",
   "CTR-T-INDUS-MUM1"
  ],
  "props": []
 },
 {
  "name": "HAS_REPO",
  "rows": 244,
  "from": "Component",
  "to": "Repo",
  "example": [
   "COMP-BANK-0001",
   "REPO-BANK-0001"
  ],
  "props": []
 },
 {
  "name": "HAS_STEP",
  "rows": 301,
  "from": "Runbook",
  "to": "RunbookStep",
  "example": [
   "RB-001",
   "RB-001-S01"
  ],
  "props": []
 },
 {
  "name": "HOSTED_IN",
  "rows": 69,
  "from": "Application",
  "to": "CloudAccount",
  "example": [
   "APP-BANK-004",
   "ACCT-BANK-3"
  ],
  "props": []
 },
 {
  "name": "INSTALLED_IN",
  "rows": 1386,
  "from": "Server",
  "to": "Rack",
  "example": [
   "MUM1-SRV-H1-R02-01-1",
   "MUM1-RACK-H1-R02-01"
  ],
  "props": []
 },
 {
  "name": "IS_ENTERPRISE",
  "rows": 3,
  "from": "Tenant",
  "to": "Enterprise",
  "example": [
   "T-BANK",
   "ENT-BANK"
  ],
  "props": []
 },
 {
  "name": "LEASES",
  "rows": 1530,
  "from": "Tenant",
  "to": "Rack",
  "example": [
   "T-AARAV",
   "MUM1-RACK-H1-R01-01"
  ],
  "props": []
 },
 {
  "name": "MAINTAINS",
  "rows": 124,
  "from": "MaintenanceRecord",
  "to": "Asset",
  "example": [
   "MR-MUM1-001",
   "MUM1-TX-H1-A"
  ],
  "props": []
 },
 {
  "name": "OF_MODEL",
  "rows": 887,
  "from": "Asset",
  "to": "AssetModel",
  "example": [
   "MUM1-FEED-A",
   "MODEL-FEED"
  ],
  "props": []
 },
 {
  "name": "OWNED_BY",
  "rows": 2,
  "from": "Site",
  "to": "Enterprise",
  "example": [
   "PUN1",
   "ENT-GCC"
  ],
  "props": []
 },
 {
  "name": "PART_OF",
  "rows": 370,
  "from": "Component",
  "to": "Application",
  "example": [
   "COMP-BANK-0001",
   "APP-BANK-001"
  ],
  "props": []
 },
 {
  "name": "POWERS_RACK",
  "rows": 3904,
  "from": "Asset",
  "to": "Rack",
  "example": [
   "MUM1-RPP-H1-R01-A",
   "MUM1-RACK-H1-R01-01"
  ],
  "props": [
   "side"
  ]
 },
 {
  "name": "PRIMARY_AT",
  "rows": 80,
  "from": "Application",
  "to": "Site",
  "example": [
   "APP-BANK-001",
   "MUM1"
  ],
  "props": []
 },
 {
  "name": "RAISED_ON_ASSET",
  "rows": 12,
  "from": "Alert",
  "to": "Asset",
  "example": [
   "AL-001",
   "MUM1-PDU-H1-B2"
  ],
  "props": []
 },
 {
  "name": "RAISED_ON_RACK",
  "rows": 11,
  "from": "Alert",
  "to": "Rack",
  "example": [
   "AL-004",
   "MUM1-RACK-H1-R03-04"
  ],
  "props": []
 },
 {
  "name": "REDUNDANT_WITH",
  "rows": 455,
  "from": "Asset",
  "to": "Asset",
  "example": [
   "MUM1-FEED-A",
   "MUM1-FEED-B"
  ],
  "props": [
   "redundancy_group"
  ]
 },
 {
  "name": "ROOT_CAUSE",
  "rows": 26,
  "from": "Incident",
  "to": "Asset",
  "example": [
   "INC-D-MUM1-1",
   "MUM1-BATT-H1-B1-S1"
  ],
  "props": []
 },
 {
  "name": "ROW_HAS_RACK",
  "rows": 2048,
  "from": "Row",
  "to": "Rack",
  "example": [
   "MUM1-ROW-H1-R01",
   "MUM1-RACK-H1-R01-01"
  ],
  "props": []
 },
 {
  "name": "RUNS_ON",
  "rows": 1093,
  "from": "Component",
  "to": "Server",
  "example": [
   "COMP-BANK-0001",
   "MUM1-SRV-H1-R03-18-2"
  ],
  "props": []
 },
 {
  "name": "SITE_HAS_HALL",
  "rows": 16,
  "from": "Site",
  "to": "Hall",
  "example": [
   "MUM1",
   "MUM1-HALL-H1"
  ],
  "props": []
 },
 {
  "name": "SUBCAPABILITY_OF",
  "rows": 40,
  "from": "Capability",
  "to": "Capability",
  "example": [
   "CAP-BANK-11",
   "CAP-BANK-1"
  ],
  "props": []
 },
 {
  "name": "SUBJECT_TO",
  "rows": 365,
  "from": "Application",
  "to": "Regulation",
  "example": [
   "APP-BANK-001",
   "REG-RBI-OUT"
  ],
  "props": []
 },
 {
  "name": "SUPPORTS_CAPABILITY",
  "rows": 168,
  "from": "Application",
  "to": "Capability",
  "example": [
   "APP-BANK-001",
   "CAP-BANK-12"
  ],
  "props": []
 },
 {
  "name": "USES_LIBRARY",
  "rows": 388,
  "from": "Component",
  "to": "Library",
  "example": [
   "COMP-BANK-0001",
   "LIB-logcore"
  ],
  "props": []
 }
];

export const FACT_TABLES: FactTable[] = [
 {
  "name": "rack_power_hourly",
  "rows": 2102220,
  "columns": "rack_id, ts, kw",
  "links": "rack_id>Rack; kw = sum(server power)"
 },
 {
  "name": "asset_state_hourly",
  "rows": 1166526,
  "columns": "asset_id, ts, load_kw, load_pct, temp_c",
  "links": "asset_id>Asset; rolled up via FEEDS / POWERS_RACK / COOLS_ROW"
 },
 {
  "name": "server_metrics_hourly",
  "rows": 1904364,
  "columns": "server_id, ts, cpu_pct, power_kw",
  "links": "server_id>Server"
 },
 {
  "name": "weather_hourly",
  "rows": 8244,
  "columns": "site_id, ts, ambient_c, rh_pct",
  "links": "site_id>Site"
 },
 {
  "name": "alert_events",
  "rows": 80902,
  "columns": "id, site_id, target_id, target_type, alert_class, severity, raised_at, cleared_at, origin, root_asset_id, incident_id",
  "links": "target_id>Asset|Rack; root_asset_id>Asset; incident_id>Incident"
 },
 {
  "name": "work_orders",
  "rows": 4948,
  "columns": "id, site_id, asset_id, kind, opened_at, hours_spent, team, incident_id, maintenance_record_id, hall_id",
  "links": "asset_id>Asset; incident_id>Incident; maintenance_record_id>MaintenanceRecord"
 },
 {
  "name": "access_log",
  "rows": 232962,
  "columns": "ts, site_id, tenant_id, hall_id, person_type, event, ticket_id, work_order_id",
  "links": "tenant_id>Tenant; hall_id>Hall; ticket_id>tenant_tickets; work_order_id>work_orders"
 },
 {
  "name": "tenant_tickets",
  "rows": 38024,
  "columns": "id, tenant_id, category, opened_at, priority, resolution_hours, incident_id",
  "links": "tenant_id>Tenant; incident_id>Incident"
 },
 {
  "name": "colo_billing_monthly",
  "rows": 28198,
  "columns": "month, tenant_id, site_id, rack_id, metered_kwh, avg_kw, billed_inr",
  "links": "tenant_id>Tenant; rack_id>Rack; metered_kwh = sum(rack_power_hourly)"
 },
 {
  "name": "cloud_billing_daily",
  "rows": 406245,
  "columns": "ChargePeriodStart, ProviderName, RegionId, SubAccountId, ResourceId, ServiceCategory, ServiceName, SkuDescription, BilledCost, BillingCurrency, ChargeCategory, x_tag_application, x_tag_owner",
  "links": "ResourceId>CloudResource; follows deployments and incidents"
 },
 {
  "name": "pipeline_runs_extra",
  "rows": 360000,
  "columns": "id, enterprise_id, pipeline_id, started_at, trigger, duration_min, result, failed_stage",
  "links": "pipeline_id>Pipeline; failed_stage in Pipeline.stages"
 },
 {
  "name": "service_calls_daily",
  "rows": 189435,
  "columns": "day, src_id, dst_id, calls, p95_ms, error_rate",
  "links": "(src_id,dst_id)>CALLS; errors rise on incident days"
 },
 {
  "name": "itsm_tickets",
  "rows": 37632,
  "columns": "id, enterprise_id, app_id, type, opened_at, priority, resolution_hours, incident_id, deployment_id",
  "links": "app_id>Application; incident_id>Incident; deployment_id>deployments"
 }
];

export const ONTOLOGY_STATS = {
  version: "v2.2",
  nodeTypes: 28,
  edgeTypes: 41,
  nodes: 7202,
  edges: 17901,
  integrityChecks: 82688,
  violations: 0,
  factRows: 6559700,
  validationRules: 82,
};

export const DOMAINS: Record<Domain, { label: string; color: string; blurb: string }> = {
  space: { label: "Space & tenancy", color: "#3b82f6", blurb: "Sites, halls, rows, racks, and the tenants and contracts on them" },
  power: { label: "Power & cooling plant", color: "#f59e0b", blurb: "Feeds, UPS, PDUs, chillers: what powers and cools each rack" },
  ops: { label: "Operations", color: "#ef4444", blurb: "Alerts, incidents, runbooks and their steps" },
  estate: { label: "IT estate", color: "#22c55e", blurb: "Enterprises, applications, components, servers and capabilities" },
  eng: { label: "Engineering", color: "#8b5cf6", blurb: "Code, pipelines, libraries and technology lifecycles" },
  cloud: { label: "Cloud", color: "#14b8a6", blurb: "Cloud accounts and the resources billed to each application" },
  gov: { label: "Governance", color: "#ec4899", blurb: "Regulations, standards and architecture decisions" },
};

export const nodeType = (id: string) => NODE_TYPES.find((n) => n.id === id);
