-- Fact tables (synthetic). Import the .csv.gz files; keys are logical, FK-style links are in the comments.

-- rack_id>Rack; kw = sum(server power)
CREATE TABLE rack_power_hourly (
  rack_id STRING(MAX),
  ts TIMESTAMP,
  kw FLOAT64
);

-- asset_id>Asset; rolled up via FEEDS / POWERS_RACK / COOLS_ROW
CREATE TABLE asset_state_hourly (
  asset_id STRING(MAX),
  ts TIMESTAMP,
  load_kw FLOAT64,
  load_pct FLOAT64,
  temp_c FLOAT64
);

-- server_id>Server
CREATE TABLE server_metrics_hourly (
  server_id STRING(MAX),
  ts TIMESTAMP,
  cpu_pct FLOAT64,
  power_kw FLOAT64
);

-- site_id>Site
CREATE TABLE weather_hourly (
  site_id STRING(MAX),
  ts TIMESTAMP,
  ambient_c FLOAT64,
  rh_pct FLOAT64
);

-- target_id>Asset|Rack; root_asset_id>Asset; incident_id>Incident
CREATE TABLE alert_events (
  id STRING(MAX),
  site_id STRING(MAX),
  target_id STRING(MAX),
  target_type STRING(MAX),
  alert_class STRING(MAX),
  severity STRING(MAX),
  raised_at TIMESTAMP,
  cleared_at TIMESTAMP,
  origin STRING(MAX),
  root_asset_id FLOAT64,
  incident_id FLOAT64
);

-- asset_id>Asset; incident_id>Incident; maintenance_record_id>MaintenanceRecord
CREATE TABLE work_orders (
  id STRING(MAX),
  site_id STRING(MAX),
  asset_id STRING(MAX),
  kind STRING(MAX),
  opened_at TIMESTAMP,
  hours_spent FLOAT64,
  team STRING(MAX),
  incident_id FLOAT64,
  maintenance_record_id STRING(MAX),
  hall_id STRING(MAX)
);

-- tenant_id>Tenant; hall_id>Hall; ticket_id>tenant_tickets; work_order_id>work_orders
CREATE TABLE access_log (
  ts TIMESTAMP,
  site_id STRING(MAX),
  tenant_id STRING(MAX),
  hall_id STRING(MAX),
  person_type STRING(MAX),
  event STRING(MAX),
  ticket_id STRING(MAX),
  work_order_id STRING(MAX)
);

-- tenant_id>Tenant; incident_id>Incident
CREATE TABLE tenant_tickets (
  id STRING(MAX),
  tenant_id STRING(MAX),
  category STRING(MAX),
  opened_at TIMESTAMP,
  priority STRING(MAX),
  resolution_hours FLOAT64,
  incident_id FLOAT64
);

-- tenant_id>Tenant; rack_id>Rack; metered_kwh = sum(rack_power_hourly)
CREATE TABLE colo_billing_monthly (
  month STRING(MAX),
  tenant_id STRING(MAX),
  site_id STRING(MAX),
  rack_id STRING(MAX),
  metered_kwh FLOAT64,
  avg_kw FLOAT64,
  billed_inr FLOAT64
);

-- ResourceId>CloudResource; follows deployments and incidents
CREATE TABLE cloud_billing_daily (
  ChargePeriodStart STRING(MAX),
  ProviderName STRING(MAX),
  RegionId STRING(MAX),
  SubAccountId STRING(MAX),
  ResourceId STRING(MAX),
  ServiceCategory STRING(MAX),
  ServiceName STRING(MAX),
  SkuDescription STRING(MAX),
  BilledCost FLOAT64,
  BillingCurrency STRING(MAX),
  ChargeCategory STRING(MAX),
  x_tag_application STRING(MAX),
  x_tag_owner STRING(MAX)
);

-- pipeline_id>Pipeline; failed_stage in Pipeline.stages
CREATE TABLE pipeline_runs_extra (
  id STRING(MAX),
  enterprise_id STRING(MAX),
  pipeline_id STRING(MAX),
  started_at STRING(MAX),
  trigger STRING(MAX),
  duration_min INT64,
  result STRING(MAX),
  failed_stage STRING(MAX)
);

-- (src_id,dst_id)>CALLS; errors rise on incident days
CREATE TABLE service_calls_daily (
  day STRING(MAX),
  src_id STRING(MAX),
  dst_id STRING(MAX),
  calls INT64,
  p95_ms FLOAT64,
  error_rate FLOAT64
);

-- app_id>Application; incident_id>Incident; deployment_id>deployments
CREATE TABLE itsm_tickets (
  id STRING(MAX),
  enterprise_id STRING(MAX),
  app_id STRING(MAX),
  type STRING(MAX),
  opened_at TIMESTAMP,
  priority STRING(MAX),
  resolution_hours FLOAT64,
  incident_id FLOAT64,
  deployment_id FLOAT64
);
