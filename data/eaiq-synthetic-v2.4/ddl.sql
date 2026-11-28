-- EAiQ ontology: Spanner Graph DDL (generated from the dataset; synthetic)

CREATE TABLE AssetModel (
  id STRING(MAX) NOT NULL,
  make STRING(MAX),
  model STRING(MAX),
  asset_type STRING(MAX),
  design_life_years INT64,
  replacement_cost_inr INT64,
  lead_time_days INT64
) PRIMARY KEY (id);

CREATE TABLE Tenant (
  id STRING(MAX) NOT NULL,
  name STRING(MAX),
  kind STRING(MAX),
  tier STRING(MAX),
  base_util FLOAT64,
  enterprise_id STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Runbook (
  id STRING(MAX) NOT NULL,
  title STRING(MAX),
  applies_to_asset_type STRING(MAX),
  owner_team STRING(MAX),
  time_limit_min INT64,
  keywords STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE RunbookStep (
  id STRING(MAX) NOT NULL,
  runbook_id STRING(MAX),
  seq INT64,
  kind STRING(MAX),
  text STRING(MAX),
  owner_team STRING(MAX),
  time_limit_min INT64
) PRIMARY KEY (id);

CREATE TABLE Site (
  id STRING(MAX) NOT NULL,
  name STRING(MAX),
  city STRING(MAX),
  state STRING(MAX),
  country STRING(MAX),
  kind STRING(MAX),
  operator STRING(MAX),
  owner_enterprise_id STRING(MAX),
  tier_design STRING(MAX),
  year_commissioned INT64,
  utility_grid STRING(MAX),
  seismic_zone STRING(MAX),
  dual_feed BOOL
) PRIMARY KEY (id);

CREATE TABLE Asset (
  id STRING(MAX) NOT NULL,
  site_id STRING(MAX),
  asset_type STRING(MAX),
  hall_id STRING(MAX),
  chain STRING(MAX),
  rated_kw FLOAT64,
  rated_unit STRING(MAX),
  derate_factor FLOAT64,
  redundancy_type STRING(MAX),
  redundancy_group STRING(MAX),
  units_required INT64,
  install_date DATE,
  design_life_years INT64,
  model_id STRING(MAX),
  status STRING(MAX),
  fuel_hours INT64,
  battery_lot STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Hall (
  id STRING(MAX) NOT NULL,
  name STRING(MAX),
  site_id STRING(MAX),
  design_it_kw INT64,
  rack_kw FLOAT64
) PRIMARY KEY (id);

CREATE TABLE Row (
  id STRING(MAX) NOT NULL,
  hall_id STRING(MAX),
  row_no INT64
) PRIMARY KEY (id);

CREATE TABLE Contract (
  id STRING(MAX) NOT NULL,
  tenant_id STRING(MAX),
  site_id STRING(MAX),
  uptime_target_pct FLOAT64,
  penalty_threshold_hours FLOAT64,
  penalty_inr_per_hour INT64,
  notification_minutes INT64,
  price_inr_per_kw_month INT64,
  start_date DATE,
  end_date DATE
) PRIMARY KEY (id);

CREATE TABLE Rack (
  id STRING(MAX) NOT NULL,
  site_id STRING(MAX),
  row_id STRING(MAX),
  hall_id STRING(MAX),
  position INT64,
  rated_kw FLOAT64,
  current_load_kw FLOAT64,
  tenant_id STRING(MAX),
  status STRING(MAX),
  density_zone STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Server (
  id STRING(MAX) NOT NULL,
  site_id STRING(MAX),
  rack_id STRING(MAX),
  enterprise_id STRING(MAX),
  hostname STRING(MAX),
  role STRING(MAX),
  draw_kw FLOAT64
) PRIMARY KEY (id);

CREATE TABLE MaintenanceRecord (
  id STRING(MAX) NOT NULL,
  asset_id STRING(MAX),
  performed_on DATE,
  kind STRING(MAX),
  team STRING(MAX),
  outcome STRING(MAX),
  reading_value FLOAT64,
  reading_name STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Incident (
  id STRING(MAX) NOT NULL,
  domain STRING(MAX),
  site_id STRING(MAX),
  severity INT64,
  opened_at TIMESTAMP,
  resolved_at TIMESTAMP,
  duration_min INT64,
  root_cause STRING(MAX),
  root_cause_asset_id STRING(MAX),
  status STRING(MAX),
  used_runbook_id STRING(MAX),
  enterprise_id STRING(MAX),
  app_id STRING(MAX),
  caused_by_deployment STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Alert (
  id STRING(MAX) NOT NULL,
  site_id STRING(MAX),
  target_id STRING(MAX),
  target_type STRING(MAX),
  severity STRING(MAX),
  message STRING(MAX),
  alert_class STRING(MAX),
  raised_at TIMESTAMP,
  status STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Booking (
  id STRING(MAX) NOT NULL,
  site_id STRING(MAX),
  asset_id STRING(MAX),
  starts_at TIMESTAMP,
  ends_at TIMESTAMP,
  purpose STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Technology (
  id STRING(MAX) NOT NULL,
  product STRING(MAX),
  product_title STRING(MAX),
  cycle STRING(MAX),
  eol_date DATE,
  release_date DATE,
  status STRING(MAX),
  source STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Regulation (
  id STRING(MAX) NOT NULL,
  name STRING(MAX),
  requires_india_residency BOOL,
  note STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Enterprise (
  id STRING(MAX) NOT NULL,
  name STRING(MAX),
  kind STRING(MAX),
  hq_country STRING(MAX),
  story STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE CloudAccount (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  provider STRING(MAX),
  region STRING(MAX),
  country STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Capability (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  name STRING(MAX),
  level INT64,
  parent_id STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Library (
  id STRING(MAX) NOT NULL,
  name STRING(MAX),
  version STRING(MAX),
  vulnerable BOOL,
  advisory STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Application (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  name STRING(MAX),
  owner STRING(MAX),
  criticality STRING(MAX),
  hosting STRING(MAX),
  hosting_model STRING(MAX),
  data_class STRING(MAX),
  annual_run_cost_inr INT64,
  users INT64,
  lifecycle STRING(MAX),
  rto_hours INT64,
  primary_site_id STRING(MAX),
  dr_site_id STRING(MAX),
  infra_cost_inr INT64
) PRIMARY KEY (id);

CREATE TABLE Component (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  app_id STRING(MAX),
  name STRING(MAX),
  kind STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Repo (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  component_id STRING(MAX),
  name STRING(MAX),
  default_branch STRING(MAX),
  last_commit DATE,
  commits_90d INT64,
  test_coverage_pct FLOAT64
) PRIMARY KEY (id);

CREATE TABLE Pipeline (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  repo_id STRING(MAX),
  name STRING(MAX),
  stages STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE CloudResource (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  app_id STRING(MAX),
  account_id STRING(MAX),
  provider STRING(MAX),
  region STRING(MAX),
  service_category STRING(MAX),
  service_name STRING(MAX),
  kind STRING(MAX),
  environment STRING(MAX),
  tag_application STRING(MAX),
  tag_owner STRING(MAX),
  avg_cpu_pct FLOAT64,
  monthly_base_inr INT64
) PRIMARY KEY (id);

CREATE TABLE Standard (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  name STRING(MAX),
  framework STRING(MAX),
  mandates_product STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE Decision (
  id STRING(MAX) NOT NULL,
  enterprise_id STRING(MAX),
  app_id STRING(MAX),
  forum STRING(MAX),
  decided_on DATE,
  decision STRING(MAX),
  rationale STRING(MAX),
  approver STRING(MAX),
  evidence_ref STRING(MAX),
  status STRING(MAX)
) PRIMARY KEY (id);

CREATE TABLE HAS_STEP (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_HAS_STEP_src FOREIGN KEY (src_id) REFERENCES Runbook (id),
  CONSTRAINT fk_HAS_STEP_dst FOREIGN KEY (dst_id) REFERENCES RunbookStep (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE OF_MODEL (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_OF_MODEL_src FOREIGN KEY (src_id) REFERENCES Asset (id),
  CONSTRAINT fk_OF_MODEL_dst FOREIGN KEY (dst_id) REFERENCES AssetModel (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE FEEDS (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  chain STRING(MAX),
  normally_open BOOL,
  kind STRING(MAX),
  CONSTRAINT fk_FEEDS_src FOREIGN KEY (src_id) REFERENCES Asset (id),
  CONSTRAINT fk_FEEDS_dst FOREIGN KEY (dst_id) REFERENCES Asset (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE REDUNDANT_WITH (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  redundancy_group STRING(MAX),
  CONSTRAINT fk_REDUNDANT_WITH_src FOREIGN KEY (src_id) REFERENCES Asset (id),
  CONSTRAINT fk_REDUNDANT_WITH_dst FOREIGN KEY (dst_id) REFERENCES Asset (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE SITE_HAS_HALL (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_SITE_HAS_HALL_src FOREIGN KEY (src_id) REFERENCES Site (id),
  CONSTRAINT fk_SITE_HAS_HALL_dst FOREIGN KEY (dst_id) REFERENCES Hall (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE HALL_HAS_ROW (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_HALL_HAS_ROW_src FOREIGN KEY (src_id) REFERENCES Hall (id),
  CONSTRAINT fk_HALL_HAS_ROW_dst FOREIGN KEY (dst_id) REFERENCES Row (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE COOLS_ROW (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_COOLS_ROW_src FOREIGN KEY (src_id) REFERENCES Asset (id),
  CONSTRAINT fk_COOLS_ROW_dst FOREIGN KEY (dst_id) REFERENCES Row (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE HAS_CONTRACT (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_HAS_CONTRACT_src FOREIGN KEY (src_id) REFERENCES Tenant (id),
  CONSTRAINT fk_HAS_CONTRACT_dst FOREIGN KEY (dst_id) REFERENCES Contract (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE CONTRACT_AT (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_CONTRACT_AT_src FOREIGN KEY (src_id) REFERENCES Contract (id),
  CONSTRAINT fk_CONTRACT_AT_dst FOREIGN KEY (dst_id) REFERENCES Site (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE ROW_HAS_RACK (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_ROW_HAS_RACK_src FOREIGN KEY (src_id) REFERENCES Row (id),
  CONSTRAINT fk_ROW_HAS_RACK_dst FOREIGN KEY (dst_id) REFERENCES Rack (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE LEASES (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_LEASES_src FOREIGN KEY (src_id) REFERENCES Tenant (id),
  CONSTRAINT fk_LEASES_dst FOREIGN KEY (dst_id) REFERENCES Rack (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE POWERS_RACK (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  side STRING(MAX),
  CONSTRAINT fk_POWERS_RACK_src FOREIGN KEY (src_id) REFERENCES Asset (id),
  CONSTRAINT fk_POWERS_RACK_dst FOREIGN KEY (dst_id) REFERENCES Rack (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE INSTALLED_IN (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_INSTALLED_IN_src FOREIGN KEY (src_id) REFERENCES Server (id),
  CONSTRAINT fk_INSTALLED_IN_dst FOREIGN KEY (dst_id) REFERENCES Rack (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE MAINTAINS (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_MAINTAINS_src FOREIGN KEY (src_id) REFERENCES MaintenanceRecord (id),
  CONSTRAINT fk_MAINTAINS_dst FOREIGN KEY (dst_id) REFERENCES Asset (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE ROOT_CAUSE (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_ROOT_CAUSE_src FOREIGN KEY (src_id) REFERENCES Incident (id),
  CONSTRAINT fk_ROOT_CAUSE_dst FOREIGN KEY (dst_id) REFERENCES Asset (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE OWNED_BY (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_OWNED_BY_src FOREIGN KEY (src_id) REFERENCES Site (id),
  CONSTRAINT fk_OWNED_BY_dst FOREIGN KEY (dst_id) REFERENCES Enterprise (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE RAISED_ON_ASSET (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_RAISED_ON_ASSET_src FOREIGN KEY (src_id) REFERENCES Alert (id),
  CONSTRAINT fk_RAISED_ON_ASSET_dst FOREIGN KEY (dst_id) REFERENCES Asset (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE RAISED_ON_RACK (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_RAISED_ON_RACK_src FOREIGN KEY (src_id) REFERENCES Alert (id),
  CONSTRAINT fk_RAISED_ON_RACK_dst FOREIGN KEY (dst_id) REFERENCES Rack (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE BOOKED_ON (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_BOOKED_ON_src FOREIGN KEY (src_id) REFERENCES Booking (id),
  CONSTRAINT fk_BOOKED_ON_dst FOREIGN KEY (dst_id) REFERENCES Asset (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE IS_ENTERPRISE (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_IS_ENTERPRISE_src FOREIGN KEY (src_id) REFERENCES Tenant (id),
  CONSTRAINT fk_IS_ENTERPRISE_dst FOREIGN KEY (dst_id) REFERENCES Enterprise (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE ACCOUNT_OF (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_ACCOUNT_OF_src FOREIGN KEY (src_id) REFERENCES CloudAccount (id),
  CONSTRAINT fk_ACCOUNT_OF_dst FOREIGN KEY (dst_id) REFERENCES Enterprise (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE SUBCAPABILITY_OF (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_SUBCAPABILITY_OF_src FOREIGN KEY (src_id) REFERENCES Capability (id),
  CONSTRAINT fk_SUBCAPABILITY_OF_dst FOREIGN KEY (dst_id) REFERENCES Capability (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE BELONGS_TO (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_BELONGS_TO_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_BELONGS_TO_dst FOREIGN KEY (dst_id) REFERENCES Enterprise (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE SUPPORTS_CAPABILITY (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_SUPPORTS_CAPABILITY_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_SUPPORTS_CAPABILITY_dst FOREIGN KEY (dst_id) REFERENCES Capability (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE PRIMARY_AT (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_PRIMARY_AT_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_PRIMARY_AT_dst FOREIGN KEY (dst_id) REFERENCES Site (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE DR_AT (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_DR_AT_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_DR_AT_dst FOREIGN KEY (dst_id) REFERENCES Site (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE SUBJECT_TO (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_SUBJECT_TO_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_SUBJECT_TO_dst FOREIGN KEY (dst_id) REFERENCES Regulation (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE PART_OF (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_PART_OF_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_PART_OF_dst FOREIGN KEY (dst_id) REFERENCES Application (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE BUILT_WITH (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  pinned_since DATE,
  CONSTRAINT fk_BUILT_WITH_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_BUILT_WITH_dst FOREIGN KEY (dst_id) REFERENCES Technology (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE HAS_REPO (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_HAS_REPO_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_HAS_REPO_dst FOREIGN KEY (dst_id) REFERENCES Repo (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE RUNS_ON (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_RUNS_ON_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_RUNS_ON_dst FOREIGN KEY (dst_id) REFERENCES Server (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE HOSTED_IN (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_HOSTED_IN_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_HOSTED_IN_dst FOREIGN KEY (dst_id) REFERENCES CloudAccount (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE DR_RUNS_ON (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_DR_RUNS_ON_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_DR_RUNS_ON_dst FOREIGN KEY (dst_id) REFERENCES Server (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE USES_LIBRARY (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_USES_LIBRARY_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_USES_LIBRARY_dst FOREIGN KEY (dst_id) REFERENCES Library (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE CALLS (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  protocol STRING(MAX),
  evidence STRING(MAX),
  confidence FLOAT64,
  CONSTRAINT fk_CALLS_src FOREIGN KEY (src_id) REFERENCES Component (id),
  CONSTRAINT fk_CALLS_dst FOREIGN KEY (dst_id) REFERENCES Component (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE BUILDS (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_BUILDS_src FOREIGN KEY (src_id) REFERENCES Pipeline (id),
  CONSTRAINT fk_BUILDS_dst FOREIGN KEY (dst_id) REFERENCES Repo (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE AFFECTS_APP (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_AFFECTS_APP_src FOREIGN KEY (src_id) REFERENCES Incident (id),
  CONSTRAINT fk_AFFECTS_APP_dst FOREIGN KEY (dst_id) REFERENCES Application (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE CAUSED_BY_DEPLOYMENT (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  deployment_id STRING(MAX),
  CONSTRAINT fk_CAUSED_BY_DEPLOYMENT_src FOREIGN KEY (src_id) REFERENCES Incident (id),
  CONSTRAINT fk_CAUSED_BY_DEPLOYMENT_dst FOREIGN KEY (dst_id) REFERENCES Component (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE DEPLOYED_AS (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_DEPLOYED_AS_src FOREIGN KEY (src_id) REFERENCES Application (id),
  CONSTRAINT fk_DEPLOYED_AS_dst FOREIGN KEY (dst_id) REFERENCES CloudResource (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE GOVERNS_PRODUCT (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_GOVERNS_PRODUCT_src FOREIGN KEY (src_id) REFERENCES Standard (id),
  CONSTRAINT fk_GOVERNS_PRODUCT_dst FOREIGN KEY (dst_id) REFERENCES Technology (id)
) PRIMARY KEY (src_id, dst_id);

CREATE TABLE DECIDES_ON (
  src_id STRING(MAX) NOT NULL,
  dst_id STRING(MAX) NOT NULL,
  CONSTRAINT fk_DECIDES_ON_src FOREIGN KEY (src_id) REFERENCES Decision (id),
  CONSTRAINT fk_DECIDES_ON_dst FOREIGN KEY (dst_id) REFERENCES Application (id)
) PRIMARY KEY (src_id, dst_id);

CREATE PROPERTY GRAPH EaiqGraph
  NODE TABLES (
    AssetModel KEY (id),
    Tenant KEY (id),
    Runbook KEY (id),
    RunbookStep KEY (id),
    Site KEY (id),
    Asset KEY (id),
    Hall KEY (id),
    Row KEY (id),
    Contract KEY (id),
    Rack KEY (id),
    Server KEY (id),
    MaintenanceRecord KEY (id),
    Incident KEY (id),
    Alert KEY (id),
    Booking KEY (id),
    Technology KEY (id),
    Regulation KEY (id),
    Enterprise KEY (id),
    CloudAccount KEY (id),
    Capability KEY (id),
    Library KEY (id),
    Application KEY (id),
    Component KEY (id),
    Repo KEY (id),
    Pipeline KEY (id),
    CloudResource KEY (id),
    Standard KEY (id),
    Decision KEY (id)
  )
  EDGE TABLES (
    HAS_STEP KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Runbook (id) DESTINATION KEY (dst_id) REFERENCES RunbookStep (id) LABEL HAS_STEP,
    OF_MODEL KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Asset (id) DESTINATION KEY (dst_id) REFERENCES AssetModel (id) LABEL OF_MODEL,
    FEEDS KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Asset (id) DESTINATION KEY (dst_id) REFERENCES Asset (id) LABEL FEEDS,
    REDUNDANT_WITH KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Asset (id) DESTINATION KEY (dst_id) REFERENCES Asset (id) LABEL REDUNDANT_WITH,
    SITE_HAS_HALL KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Site (id) DESTINATION KEY (dst_id) REFERENCES Hall (id) LABEL SITE_HAS_HALL,
    HALL_HAS_ROW KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Hall (id) DESTINATION KEY (dst_id) REFERENCES Row (id) LABEL HALL_HAS_ROW,
    COOLS_ROW KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Asset (id) DESTINATION KEY (dst_id) REFERENCES Row (id) LABEL COOLS_ROW,
    HAS_CONTRACT KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Tenant (id) DESTINATION KEY (dst_id) REFERENCES Contract (id) LABEL HAS_CONTRACT,
    CONTRACT_AT KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Contract (id) DESTINATION KEY (dst_id) REFERENCES Site (id) LABEL CONTRACT_AT,
    ROW_HAS_RACK KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Row (id) DESTINATION KEY (dst_id) REFERENCES Rack (id) LABEL ROW_HAS_RACK,
    LEASES KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Tenant (id) DESTINATION KEY (dst_id) REFERENCES Rack (id) LABEL LEASES,
    POWERS_RACK KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Asset (id) DESTINATION KEY (dst_id) REFERENCES Rack (id) LABEL POWERS_RACK,
    INSTALLED_IN KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Server (id) DESTINATION KEY (dst_id) REFERENCES Rack (id) LABEL INSTALLED_IN,
    MAINTAINS KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES MaintenanceRecord (id) DESTINATION KEY (dst_id) REFERENCES Asset (id) LABEL MAINTAINS,
    ROOT_CAUSE KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Incident (id) DESTINATION KEY (dst_id) REFERENCES Asset (id) LABEL ROOT_CAUSE,
    OWNED_BY KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Site (id) DESTINATION KEY (dst_id) REFERENCES Enterprise (id) LABEL OWNED_BY,
    RAISED_ON_ASSET KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Alert (id) DESTINATION KEY (dst_id) REFERENCES Asset (id) LABEL RAISED_ON_ASSET,
    RAISED_ON_RACK KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Alert (id) DESTINATION KEY (dst_id) REFERENCES Rack (id) LABEL RAISED_ON_RACK,
    BOOKED_ON KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Booking (id) DESTINATION KEY (dst_id) REFERENCES Asset (id) LABEL BOOKED_ON,
    IS_ENTERPRISE KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Tenant (id) DESTINATION KEY (dst_id) REFERENCES Enterprise (id) LABEL IS_ENTERPRISE,
    ACCOUNT_OF KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES CloudAccount (id) DESTINATION KEY (dst_id) REFERENCES Enterprise (id) LABEL ACCOUNT_OF,
    SUBCAPABILITY_OF KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Capability (id) DESTINATION KEY (dst_id) REFERENCES Capability (id) LABEL SUBCAPABILITY_OF,
    BELONGS_TO KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES Enterprise (id) LABEL BELONGS_TO,
    SUPPORTS_CAPABILITY KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES Capability (id) LABEL SUPPORTS_CAPABILITY,
    PRIMARY_AT KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES Site (id) LABEL PRIMARY_AT,
    DR_AT KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES Site (id) LABEL DR_AT,
    SUBJECT_TO KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES Regulation (id) LABEL SUBJECT_TO,
    PART_OF KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Application (id) LABEL PART_OF,
    BUILT_WITH KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Technology (id) LABEL BUILT_WITH,
    HAS_REPO KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Repo (id) LABEL HAS_REPO,
    RUNS_ON KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Server (id) LABEL RUNS_ON,
    HOSTED_IN KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES CloudAccount (id) LABEL HOSTED_IN,
    DR_RUNS_ON KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Server (id) LABEL DR_RUNS_ON,
    USES_LIBRARY KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Library (id) LABEL USES_LIBRARY,
    CALLS KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Component (id) DESTINATION KEY (dst_id) REFERENCES Component (id) LABEL CALLS,
    BUILDS KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Pipeline (id) DESTINATION KEY (dst_id) REFERENCES Repo (id) LABEL BUILDS,
    AFFECTS_APP KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Incident (id) DESTINATION KEY (dst_id) REFERENCES Application (id) LABEL AFFECTS_APP,
    CAUSED_BY_DEPLOYMENT KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Incident (id) DESTINATION KEY (dst_id) REFERENCES Component (id) LABEL CAUSED_BY_DEPLOYMENT,
    DEPLOYED_AS KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Application (id) DESTINATION KEY (dst_id) REFERENCES CloudResource (id) LABEL DEPLOYED_AS,
    GOVERNS_PRODUCT KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Standard (id) DESTINATION KEY (dst_id) REFERENCES Technology (id) LABEL GOVERNS_PRODUCT,
    DECIDES_ON KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES Decision (id) DESTINATION KEY (dst_id) REFERENCES Application (id) LABEL DECIDES_ON
  );
