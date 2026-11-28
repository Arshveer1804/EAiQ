# EAiQ dataset v2.2: data SME audit and facilities-owner review

Checker: `code/validate.py` (reads only the shipped CSVs, 61 rules, writes `validation_report.json`). Run it with `python3 code/validate.py <dataset dir>`.
Result: original v2 failed 18 of 61 rules; v2.1 fails 0 of 51. Referential integrity: 82,445 checks, 0 broken.

## Defects found in v2 and what changed
| Rule | Defect | Fix |
|---|---|---|
| D7 | 78 to 85% of enterprise servers hosted no component | Components placed across servers; idle share now 14 to 15% per enterprise |
| S10 | DR sites held no placement, so DR capacity could not be checked | New DR_RUNS_ON edges place each DR application's components on DR-site servers |
| P3 | UPS load telemetry was random, not derived from the racks behind it (87 of 90 off by more than 20 points) | UPS and PDU load now computed from downstream rack load with a daily shape |
| P10 | PUE table IT load ignored rack load (2 sites off by more than 15%) | Latest IT load equals summed rack load |
| D13, D15, D16 | Live alerts had no corroborating data: flat 18 C on the thermal-event CRAHs, no PDU telemetry, no open incidents | Thermal and rack-inlet telemetry rise; PDU B2 load drops to 0 and peer A2 doubles; open incidents added |
| D9 | Drifting battery strings had no resistance reading on record | Follow-up test records with 5.0 to 6.4 mohm added |
| P4 | 52 of 180 battery strings past design life, 86 in a naive count | Battery install dates inside the replacement cycle; only 5 aged strings remain, on purpose, at captive sites |
| P7, P8 | Chains sized at 0.8 of rated load oversold almost every full hall; cooling underbuilt at most sites | Design factor 0.9; underbuild and oversell kept only at Navi Mumbai (planted, listed in the rule) |
| T3 | Technology versions carried no release date, and components were pinned to versions before they existed | Release dates added from endoflife.date; pinned_since never earlier than release |
| T4 | 68 repos had commits in the last 90 days but a last commit older than 90 days | Last commit derived from commit activity |
| D1 | 219 of 347 cloud resources carried AWS service names on GCP and Azure accounts | Provider-specific service catalogue |
| D2 | Billing lacked ProviderName and RegionId | Added |
| D3 | 32 of 61 cloud apps cost less to run than their own cloud bill | Run cost = people/licence + infrastructure used (cloud bill x1.25, or server kW x site price x 12) |
| S11 | 21 SaaS applications had components and repos | SaaS apps carry none |
| S14 | Awkward generated names such as UmbraEngineDe | Numeric suffix on collisions |

## What the checker covers
Power and cooling chain reachability and side separation; tenancy and contracts; the bridge from application to server, rack, RPP and feed (C1) and from cloud app to billing (C2); DR placement; load and capacity consistency; telemetry against loads; time ordering; technology dates and support status; cloud provider catalogues; cost lineage; compliance tags; alert corroboration.

## Residual limits (not fixed, by design)
- DR capacity is placed but not sized against primary load.
- Cooling is a capacity chain, not a thermal model; penalties follow a simple rate x hours rule.
- Telemetry is 14 days at 4-hour steps; costs, prices, rates and failure patterns are invented.
- Several results are planted so questions can be proven; the checker cannot tell a planted case from a real one, so planted exceptions are named in the rules (P7, P8).
- The checker was written by the same author as the generator; an independent review by a domain owner is still needed. Regulation nodes are labels to confirm with compliance.
- Counts and results shift slightly when the generator runs again, because the random stream follows code changes; question_results.json matches this package.

## Audit 2: review of the rules by a critical power and cooling owner
The reviewer asked what the 51 rules would let through. Ten new rules (F1 to F8, F6b, F6c) test engineering practice, and P3 was tightened from 20 to 10 points. Run on the data as it stood after audit 1, 5 of the new rules failed.

| Rule | What the rule asks | Found in v2.1 | Fix |
|---|---|---|---|
| F2 | Batteries behind each UPS add up to the UPS rating | 18 of 90 UPS units had under-sized batteries (strings fixed at 325 kW whatever the UPS) | String rating = half the UPS rating |
| F3 | Each RPP carries 80% of the rated kW behind it | 28 of 224 RPPs under-sized (blanket cap at 160 kW) | Sized from the rack rating; only MUM2 H4 stays undersized, as planted |
| F4 | Chillers with one unit out remove 1.1 x design IT load (heat of losses) | 5 of 6 sites under-sized | Chillers sized for 1.15 x design IT load |
| F6 | No single power or cooling failure leaves a row without cooling | Single chilled-water loop per site was a single point of failure (5 sites) | Two loops, one pump on each |
| F6b, F6c | After any single failure chillers and CRAHs still cover the design load | 20 chiller cases failed; a side loss then took out half the chillers | Towers serve any chiller; chillers, towers, pumps and CRAHs take both power sides |
| F1, F5, F7, F8 | Failover headroom; no single electrical failure drops a rack at dual-fed sites; generator sizing and fuel; every N+1 group has a spare | Passed | none |

Reviewer's notes on existing rules, left unchanged: X2 treats dual-fed as Tier III although Uptime Tier III only requires one active path with a second for maintenance, so the label is the operator's design claim; P8's 1.15 oversubscription limit varies by operator; P11's PUE floor of 1.2 is optimistic for Mumbai and Chennai.
Not reviewed: the enterprise-side rules (estate, cloud cost, compliance), which need an enterprise architect, a FinOps lead and a compliance owner.


# Addendum: volume layer reconciliation (21 rules, 0 failing)

| Rule | Check | Result |
|---|---|---|
| R1 | rack kW equals sum of its servers every hour | PASS: 634,788 rack-hours, max rel err 0.0004 |
| R2 | mean rack kW within 5% of Rack.current_load_kw | PASS: 1.000 within 5%, max 0.010 |
| R3 | rack kW <= rated | PASS:  |
| R4 | site UPS input x efficiency vs sum of rack kW (loss chain, 1.00-1.03) | PASS: median 1.0152 min 1.0151 max 1.0153 |
| R5 | asset load is ~0 while its incident is open (outage applied) | PASS: 3/3 outage windows in range |
| R6 | sibling assets pick up load during an outage | PASS: MUM1-TX-H2-A: siblings 636.7 kW in-window vs 331.5 normal |
| R7 | site CRAH heat removed equals site IT kW | PASS: median 1.0000 |
| R8 | chiller COP falls as ambient rises (physics link to weather) | PASS: corr -1.00 |
| R9 | no asset above 100% except explainable (planted MUM2 under-builds or outage failover) | PASS: 0 assets ever >100%: [] |
| R10 | PUE from telemetry (feed kW / IT kW) matches pue_monthly for Oct 2026 within 0.15 | PASS: {'CHN1': (np.float64(1.473), np.float64(1.473)), 'HYD1': (np.float64(1.375), np.float64(1.375)), 'MUM1': (np.f |
| R11 | cascade alerts: root asset and incident match an incident root and start no earlier than the root alert | PASS:  |
| R11 | every cascade alert has a root alert and is raised after it | PASS: 508 cascade alerts |
| R12 | every DC incident with a root asset has a root alert | PASS: 24 incidents |
| R13 | billed Oct kWh equals telemetry kWh | PASS: max diff 0.51 kWh |
| R14 | cloud billing x1.25 reconciles to Application.infra_cost_inr (cloud apps, within 15%) | PASS: 1.000 within 15%, median err 0.011 |
| R15 | every deployment has a change ticket and every enterprise incident an incident ticket | PASS:  |
| R16 | incident after deployment | PASS: 1.000 |
| R17 | failed_stage is a stage of that pipeline; run ids do not collide with main runs | PASS:  |
| R18 | error rate is higher on days an incident hit the callee component | PASS: median uplift 5.7x over 91 incidents |
| R19 | every work order on a hall has an engineer entry and exit | PASS: 3,743 work orders |
| R20 | every remote-hands/access ticket has a matching entry for that tenant | PASS:  |
| R21 | battery temp history continues the original planted window (hourly vs 4-hourly agree within 0.5 C at shared stamps) | PASS: 15,120 shared points, mean abs diff 0.10 |

Calibration: each site has a cooling-efficiency factor so telemetry PUE for Oct 2026 equals pue_monthly. Not modelled: generator runtime during utility events, rack inlet temperature history, partial-load chiller curves.
