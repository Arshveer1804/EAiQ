# EAiQ synthetic dataset v2.2: 6 data centres, 3 enterprises (seed 2611)

Synthetic. Not the SoW Nexus Mumbai-1 reference data. Rates, costs, penalties and failure patterns are invented; do not quote as benchmarks.

## Data centres (6)
| Code | Kind | Operator / owner | Tier | Halls | Racks | Note |
|---|---|---|---|---|---|---|
| MUM1 | colo | Nexus DC | III | 3 | 480 | 93% leased, bad battery lot, planted PDU trip |
| MUM2 | colo | Nexus DC | III | 4 | 512 | new, AI tenants at 12-15 kW, cooling underbuilt |
| CHN1 | colo | SouthGrid DC | III | 2 | 320 | ageing batteries, planted pump trip and thermal event |
| HYD1 | colo | SouthGrid DC | III | 3 | 288 | GCC DR racks, bad battery lot |
| PUN1 | captive | Halden GCC (own) | III | 2 | 256 | GCC primary, 2014 build |
| NOI1 | captive | Bharat Mercantile Bank (own) | II, single path | 2 | 192 | bank DR centre, 2009 build |
19 tenants, 34 contracts (colo price per kW-month, SLA, penalty, notice).

## Enterprises (3)
- ENT-BANK Bharat Mercantile Bank: regulated, primary in MUM1 colo, own DR in NOI1, 68 apps, legacy core, RBI-style localisation.
- ENT-GCC Halden Global Services India: global capability centre, own Pune DC because of parent policy and client contracts, 48 apps, some on parent cloud outside India.
- ENT-ZEN Zenith Commerce: digital-native, 52 apps, mostly cloud, GPU and edge racks in colos, weak tagging, pipeline sprawl.
Each has its own capability model, apps, components, repos, pipelines, deployments, incidents, cloud accounts and billing, standards and architecture decisions.

## Layout
nodes/ (28 node tables), edges/ (41 edge tables incl. DR_RUNS_ON), tables/ (telemetry, pue_monthly, pipeline_runs, deployments, billing_focus), ddl.sql (Spanner tables + CREATE PROPERTY GRAPH, generated, not run on Spanner),
code/ (dc2.py, ent2.py, build2.py, queries2.py, common.py), question_results.json, stats.json.

## Rebuild
    python3 code/build2.py     # needs an endoflife.date clone at /tmp/ext/eol (path in ent2.py)
    python3 code/queries2.py /path/to/eaiq_dataset_v2

## Real vs synthetic
Real: endoflife.date release/EOL data (23 products, 447 cycles); FOCUS 1.0 column set and tag style. Regulation nodes are labels (RBI payment-data localisation 2018, RBI IT outsourcing 2023, DPDP Act 2023, CERT-In 2022, client contract, parent policy): confirm wording with compliance before use.
Everything else is generated. Planted: MUM1 PDU trip (12 alerts), CHN1 pump trip with peer in maintenance, drifting batteries in MUM1/HYD1/NOI1/CHN1, bad lot LOT-7731, bank DR in same utility grid as primary for 3 apps, tier-1 apps with no DR, 3 residency breaches (bank, GCC, Zen), 2 GCC cross-border personal-data apps, retire-decided apps still running.
Proposals, not facts: application-to-server link, DR and primary site edges, cost-ownership tags, call-evidence confidence, decision approver fields.

Audit: see VALIDATION_REPORT.md. Run python3 code/validate.py <dir> to check any rebuild (61 rules).

## v2.4 volume layer (6.56M rows)
Fact tables in tables/*.csv.gz are derived from the graph, not random: rack kW = sum of its servers; asset load rolls up through FEEDS/POWERS_RACK with A/B sides and incident failover; cooling heat flows rack > CRAH > pump > loop > chiller > tower with weather-driven COP; PUE for Oct 2026 matches pue_monthly; alerts cascade from incident root assets down the chain; billed kWh = metered kWh; cloud cost, call errors, tickets, change records follow deployments and incidents. Rules R1-R21 in volume_validation.json (run code/verify_volume.py). facts_ddl.sql has the fact-table DDL. Seed 2611.
Limits: statistical values, not recorded data; hourly resolution; generators, rack inlet temperature history and partial-load chiller curves are not modelled.
