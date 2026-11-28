# EAiQ Ontology and Knowledge Graph Reference (v2.2)

Synthetic data, anchored to real endoflife.date and FOCUS 1.0 sources. Graph: Spanner Graph (GQL). Generated from the dataset.

Stats: {"node_tables": 28, "edge_tables": 41, "nodes": 7202, "edges": 17901, "checks": 82688, "violations": 0, "nodes_by_type": {"AssetModel": 15, "Tenant": 19, "Runbook": 41, "RunbookStep": 301, "Site": 6, "Asset": 887, "Hall": 16, "Row": 118, "Contract": 34, "Rack": 2048, "Server": 1386, "MaintenanceRecord": 124, "Incident": 219, "Alert": 23, "Booking": 4, "Technology": 447, "Regulation": 6, "Enterprise": 3, "CloudAccount": 8, "Capability": 56, "Library": 4, "Application": 168, "Component": 370, "Repo": 244, "Pipeline": 244, "CloudResource": 371, "Standard": 9, "Decision": 31}, "edges_by_type": {"H


## Node tables

| Node | Rows | Properties |
|---|---|---|
| Alert | 23 | id, site_id, target_id, target_type, severity, message, alert_class, raised_at, status |
| Application | 168 | id, enterprise_id, name, owner, criticality, hosting, hosting_model, data_class, annual_run_cost_inr, users, lifecycle, rto_hours, primary_site_id, dr_site_id, infra_cost_inr |
| Asset | 887 | id, site_id, asset_type, hall_id, chain, rated_kw, rated_unit, derate_factor, redundancy_type, redundancy_group, units_required, install_date, design_life_years, model_id, status, fuel_hours, battery_lot |
| AssetModel | 15 | id, make, model, asset_type, design_life_years, replacement_cost_inr, lead_time_days |
| Booking | 4 | id, site_id, asset_id, starts_at, ends_at, purpose |
| Capability | 56 | id, enterprise_id, name, level, parent_id |
| CloudAccount | 8 | id, enterprise_id, provider, region, country |
| CloudResource | 371 | id, enterprise_id, app_id, account_id, provider, region, service_category, service_name, kind, environment, tag_application, tag_owner, avg_cpu_pct, monthly_base_inr |
| Component | 370 | id, enterprise_id, app_id, name, kind |
| Contract | 34 | id, tenant_id, site_id, uptime_target_pct, penalty_threshold_hours, penalty_inr_per_hour, notification_minutes, price_inr_per_kw_month, start_date, end_date |
| Decision | 31 | id, enterprise_id, app_id, forum, decided_on, decision, rationale, approver, evidence_ref, status |
| Enterprise | 3 | id, name, kind, hq_country, story |
| Hall | 16 | id, name, site_id, design_it_kw, rack_kw |
| Incident | 219 | id, domain, site_id, severity, opened_at, resolved_at, duration_min, root_cause, root_cause_asset_id, status, used_runbook_id, enterprise_id, app_id, caused_by_deployment |
| Library | 4 | id, name, version, vulnerable, advisory |
| MaintenanceRecord | 124 | id, asset_id, performed_on, kind, team, outcome, reading_value, reading_name |
| Pipeline | 244 | id, enterprise_id, repo_id, name, stages |
| Rack | 2048 | id, site_id, row_id, hall_id, position, rated_kw, current_load_kw, tenant_id, status, density_zone |
| Regulation | 6 | id, name, requires_india_residency, note |
| Repo | 244 | id, enterprise_id, component_id, name, default_branch, last_commit, commits_90d, test_coverage_pct |
| Row | 118 | id, hall_id, row_no |
| Runbook | 41 | id, title, applies_to_asset_type, owner_team, time_limit_min, keywords |
| RunbookStep | 301 | id, runbook_id, seq, kind, text, owner_team, time_limit_min |
| Server | 1386 | id, site_id, rack_id, enterprise_id, hostname, role, draw_kw |
| Site | 6 | id, name, city, state, country, kind, operator, owner_enterprise_id, tier_design, year_commissioned, utility_grid, seismic_zone, dual_feed |
| Standard | 9 | id, enterprise_id, name, framework, mandates_product |
| Technology | 447 | id, product, product_title, cycle, eol_date, release_date, status, source |
| Tenant | 19 | id, name, kind, tier, base_util, enterprise_id |

## Edge tables

| Edge | Rows | From > To | Properties |
|---|---|---|---|
| ACCOUNT_OF | 8 | e.g. ACCT-BANK-1 > ENT-BANK |  |
| AFFECTS_APP | 193 | e.g. INC-E-0001 > APP-BANK-001 |  |
| BELONGS_TO | 168 | e.g. APP-BANK-001 > ENT-BANK |  |
| BOOKED_ON | 4 | e.g. BK-MUM1-1 > MUM1-PDU-H1-B2 |  |
| BUILDS | 244 | e.g. PL-BANK-0001 > REPO-BANK-0001 |  |
| BUILT_WITH | 511 | e.g. COMP-BANK-0001 > TECH-nginx-1.20 | pinned_since |
| CALLS | 519 | e.g. COMP-BANK-0004 > COMP-BANK-0087 | protocol, evidence, confidence |
| CAUSED_BY_DEPLOYMENT | 153 | e.g. INC-E-0001 > COMP-BANK-0002 | deployment_id |
| CONTRACT_AT | 34 | e.g. CTR-T-INDUS-MUM1 > MUM1 |  |
| COOLS_ROW | 236 | e.g. MUM1-CRAH-H1-01 > MUM1-ROW-H1-R01 |  |
| DECIDES_ON | 31 | e.g. DEC-001 > APP-BANK-016 |  |
| DEPLOYED_AS | 371 | e.g. APP-BANK-004 > RES-0001 |  |
| DR_AT | 32 | e.g. APP-BANK-001 > NOI1 |  |
| DR_RUNS_ON | 122 | e.g. COMP-BANK-0001 > NOI1-SRV-H1-R01-13-3 |  |
| FEEDS | 1592 | e.g. MUM1-FEED-A > MUM1-ATS-A | chain, normally_open, kind |
| GOVERNS_PRODUCT | 9 | e.g. STD-BANK-db > TECH-oracle-database-23 |  |
| HALL_HAS_ROW | 118 | e.g. MUM1-HALL-H1 > MUM1-ROW-H1-R01 |  |
| HAS_CONTRACT | 34 | e.g. T-INDUS > CTR-T-INDUS-MUM1 |  |
| HAS_REPO | 244 | e.g. COMP-BANK-0001 > REPO-BANK-0001 |  |
| HAS_STEP | 301 | e.g. RB-001 > RB-001-S01 |  |
| HOSTED_IN | 69 | e.g. APP-BANK-004 > ACCT-BANK-3 |  |
| INSTALLED_IN | 1386 | e.g. MUM1-SRV-H1-R02-01-1 > MUM1-RACK-H1-R02-01 |  |
| IS_ENTERPRISE | 3 | e.g. T-BANK > ENT-BANK |  |
| LEASES | 1530 | e.g. T-AARAV > MUM1-RACK-H1-R01-01 |  |
| MAINTAINS | 124 | e.g. MR-MUM1-001 > MUM1-TX-H1-A |  |
| OF_MODEL | 887 | e.g. MUM1-FEED-A > MODEL-FEED |  |
| OWNED_BY | 2 | e.g. PUN1 > ENT-GCC |  |
| PART_OF | 370 | e.g. COMP-BANK-0001 > APP-BANK-001 |  |
| POWERS_RACK | 3904 | e.g. MUM1-RPP-H1-R01-A > MUM1-RACK-H1-R01-01 | side |
| PRIMARY_AT | 80 | e.g. APP-BANK-001 > MUM1 |  |
| RAISED_ON_ASSET | 12 | e.g. AL-001 > MUM1-PDU-H1-B2 |  |
| RAISED_ON_RACK | 11 | e.g. AL-004 > MUM1-RACK-H1-R03-04 |  |
| REDUNDANT_WITH | 455 | e.g. MUM1-FEED-A > MUM1-FEED-B | redundancy_group |
| ROOT_CAUSE | 26 | e.g. INC-D-MUM1-1 > MUM1-BATT-H1-B1-S1 |  |
| ROW_HAS_RACK | 2048 | e.g. MUM1-ROW-H1-R01 > MUM1-RACK-H1-R01-01 |  |
| RUNS_ON | 1093 | e.g. COMP-BANK-0001 > MUM1-SRV-H1-R03-18-2 |  |
| SITE_HAS_HALL | 16 | e.g. MUM1 > MUM1-HALL-H1 |  |
| SUBCAPABILITY_OF | 40 | e.g. CAP-BANK-11 > CAP-BANK-1 |  |
| SUBJECT_TO | 365 | e.g. APP-BANK-001 > REG-RBI-OUT |  |
| SUPPORTS_CAPABILITY | 168 | e.g. APP-BANK-001 > CAP-BANK-12 |  |
| USES_LIBRARY | 388 | e.g. COMP-BANK-0001 > LIB-logcore |  |

## Fact tables (time series and events, 6.56M rows)

Derived from the graph so roll-ups reconcile. Window of hourly tables: 2026-10-01 to 2026-11-27 05:00 UTC.

| Table | Rows | Columns | Links to the graph |
|---|---|---|---|
| rack_power_hourly | 2,102,220 | rack_id, ts, kw | rack_id>Rack; kw = sum(server power) |
| asset_state_hourly | 1,166,526 | asset_id, ts, load_kw, load_pct, temp_c | asset_id>Asset; rolled up via FEEDS / POWERS_RACK / COOLS_ROW |
| server_metrics_hourly | 1,904,364 | server_id, ts, cpu_pct, power_kw | server_id>Server |
| weather_hourly | 8,244 | site_id, ts, ambient_c, rh_pct | site_id>Site |
| alert_events | 80,902 | id, site_id, target_id, target_type, alert_class, severity, raised_at, cleared_at, origin, root_asset_id, incident_id | target_id>Asset|Rack; root_asset_id>Asset; incident_id>Incident |
| work_orders | 4,948 | id, site_id, asset_id, kind, opened_at, hours_spent, team, incident_id, maintenance_record_id, hall_id | asset_id>Asset; incident_id>Incident; maintenance_record_id>MaintenanceRecord |
| access_log | 232,962 | ts, site_id, tenant_id, hall_id, person_type, event, ticket_id, work_order_id | tenant_id>Tenant; hall_id>Hall; ticket_id>tenant_tickets; work_order_id>work_orders |
| tenant_tickets | 38,024 | id, tenant_id, category, opened_at, priority, resolution_hours, incident_id | tenant_id>Tenant; incident_id>Incident |
| colo_billing_monthly | 28,198 | month, tenant_id, site_id, rack_id, metered_kwh, avg_kw, billed_inr | tenant_id>Tenant; rack_id>Rack; metered_kwh = sum(rack_power_hourly) |
| cloud_billing_daily | 406,245 | ChargePeriodStart, ProviderName, RegionId, SubAccountId, ResourceId, ServiceCategory, ServiceName, SkuDescription, BilledCost, BillingCurrency, ChargeCategory, x_tag_application, x_tag_owner | ResourceId>CloudResource; follows deployments and incidents |
| pipeline_runs_extra | 360,000 | id, enterprise_id, pipeline_id, started_at, trigger, duration_min, result, failed_stage | pipeline_id>Pipeline; failed_stage in Pipeline.stages |
| service_calls_daily | 189,435 | day, src_id, dst_id, calls, p95_ms, error_rate | (src_id,dst_id)>CALLS; errors rise on incident days |
| itsm_tickets | 37,632 | id, enterprise_id, app_id, type, opened_at, priority, resolution_hours, incident_id, deployment_id | app_id>Application; incident_id>Incident; deployment_id>deployments |

Original small tables kept: telemetry (planted 14-day window), pue_monthly, billing_focus, deployments, pipeline_runs.
