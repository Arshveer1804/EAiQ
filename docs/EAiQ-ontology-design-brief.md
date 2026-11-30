# EAiQ: where we are, and what the ontology and knowledge graph must carry

Status date: 30 November 2026. Source: `main` at `f41cb45`, the v2.4 synthetic dataset (`dataset-v2.4` branch), the research pack, and a read of every agent page, feature console and demo.

The purpose of this note is to put everything built so far in one place, so the ontology and knowledge graph are designed against what the product actually shows and promises, not against what we remember of it. Section 7 lists the open decisions. Section 6 is the gap list and is the part to argue about.

---

## 1. Who changed what

| Contributor | Recent work (since 27 Nov) | State |
|---|---|---|
| Varun | 32 commits to `main`. All of the new visual consoles: 3D digital twin and floor view, correlation topology replay, degradation forecast, single-line switchover diagram, 7R capability map, code impact graph, E2 self-playing sample run, E3 release and gate-effectiveness views, E4 estate scorecard. Also trimmed copy and removed the "to confirm" notes from the E2 and S2 cards. | On `main`. Adds 3D libraries (three, react-three-fiber) to `package.json`. |
| Claude (this session) | Storyline, auth hardening and open access, knowledge-graph section (ontology explorer, 6 traversals, grounded answers), agent pages D1–D4, S1, S2 and E1–E4, real v2.4 results on the traversals, flow and link clean-up, new icon. | On `main`, except the legacy-route removal (below). |
| Anoushka55 (upstream `knexus`) | Last commit 19 Nov (TSLM tab on the AI Operations console). Nothing newer than our base. | Fully included. Nothing new to pull. |
| anirudheyyani7-cpu | 12 older commits (May to June): ontology implementation, DC lifecycle demo. | Already in history. |

Branch state to be aware of:

- `chore/remove-legacy-routes` (deletes `/marketplace`, `/agents`, `/solutions` and the rest, about 120,000 lines) is **not merged**. It was cut before Varun's last ten commits. Varun touched three files under the old routes (`ai-stack` and one demand-planning page), so the branch now has delete-versus-edit conflicts. They are trivial (take the deletion) but need doing before merge.
- Live check on `kpmgeaiq.vercel.app` on 28 Nov: `/marketplace` still served, which is consistent with the above.

---

## 2. What EAiQ says it is

One front door (the orchestrator), one schema (the graph), one boundary (the client's Google Cloud). Four rules the ontology must make possible, because the product promises them:

1. **The engine computes every figure.** Scores, penalties, capacity, 7R, gates. Never a model.
2. **Gemini only explains**, writing around fact IDs, and stray numbers are rejected. This needs every fact to have a stable ID the graph can resolve.
3. **A person approves any change** (ITSM change, pull request, rollback, waiver). EAiQ writes nothing on its own. This needs an approval record in the graph, not just a log line.
4. **Every answer is traceable**: orchestrator plans, engine runs, Gemini writes, number check passes. The trace card on E1–E4 shows this.

Ten agents, two suites and a shared layer:

| Code | Agent | Suite |
|---|---|---|
| D1 | Correlation and incident | Data center |
| D2 | Capacity and twin | Data center |
| D3 | Risk (predictive maintenance) | Data center |
| D4 | Change and switchover | Data center |
| E1 | Portfolio and architecture | Enterprise |
| E2 | Code and dependency (the graph builder for the estate) | Enterprise |
| E3 | Pipeline support (release gates, production trace) | Enterprise |
| E4 | Estate scan and optimization | Enterprise |
| S1 | Knowledge (search, advisories) | Shared |
| S2 | Graph curator (proposes links, a person confirms) | Shared |

Read order matters: E1, E3 and E4 read what E2 builds. E4 reads stored results of E1–E3 and does not call them. S1 and S2 serve both suites.

---

## 3. What the product shows today, feature by feature

For each feature: what a client sees, what it needs from the graph, and whether the current ontology can supply it. "Hand-written" means the demo runs on a scenario written in the UI code, not read from the dataset (see section 5).

### Data center

| Feature | What the client sees | Graph needs | Supported by v2.4? |
|---|---|---|---|
| Command view (CEO) | One screen: health, incident queue, SLA exposure in INR, headroom, PUE trend, AI brief, every tile drills down | Site, Hall, Rack, Asset, Incident, Contract, `pue_monthly` | Yes |
| Digital twin and capacity planner (D2) | Varun's isometric 3D hall (drag, zoom, click a cabinet): power vs budget, inlet temperature, UPS-2 failure overlay. Tabs: where can it go, what if it fails, when are we full. Fit check such as "2 MW at 60 kW per rack". | Hall, Row, Rack, Asset chain, rated and de-rated kW, **cooling method per hall**, **space, weight, ports**, **reservations** | Mostly. Missing cooling method, weight, ports, reservations (section 6). Q4/Q5 stranded capacity already computed from the dataset. |
| Predictive maintenance (D3) | Health gauge per asset, measured trend, dashed forecast with 95% cone, failure threshold, act-by marker set by part lead time, ranked watchlist | `asset_state_hourly` (temp, load), MaintenanceRecord, AssetModel (design life, lead time, replacement cost), battery lot | Yes for signals. The forecast, watchlist and warning are **results** with no home in the graph. |
| Event correlation (D1) | Animated alarm-storm replay on the dependency map, 02:14–02:21: chiller to loop to CRAH to rows to hosts to switch to tenants, two incidents in separate zones, alarm counts, replay bar | Alert, `alert_events` (cascade, `root_asset_id`), FEEDS/COOLS_ROW chain, Rack, Server, Tenant | Mostly. **Network switch, cooling loop and generic "device" nodes are not modelled.** Storm uses names (CH-2, Tenant Alpha) that do not exist in the dataset. |
| Switchover planner (D4) | Live single-line power diagram: transformer, UPS-1/2, maintenance bypass, PDUs, racks, single-PSU servers. Each step re-routes the animated flow, shows UPS load, racks backed up, rupees exposed. GO, GO WITH CONDITIONS, NO-GO. Ranked windows over 14 days. | FEEDS (normally_open), REDUNDANT_WITH, POWERS_RACK (side), Booking, Contract notice, runbook | Power path yes (Q3, Q13 computed). **Single-PSU flag on Server, freeze and change windows are missing.** |
| Incident command (D1) | Acknowledge, assign, SLA clock per tenant, time to threshold, penalty exposure, analyst brief | Incident, Contract, Tenant, **person, team, on-call** | Contracts yes. **People and on-call are not modelled.** |
| Facility knowledge graph | Interactive power-path diagram, upstream, downstream, path, tenant and redundancy-peer queries | The whole DC half of the graph | Yes |
| AI briefing and copilot | Daily, incident, risk and switchover briefs, plus "What depends on UPS-1?" | Any traversal, plus fact IDs | Yes in principle. Needs the **fact registry** (section 5.4). |
| Platform, access and audit | Sign-in, four roles on every route, exportable audit log | **User, Role, AuditEvent** | **Not in the graph.** |
| Quality and handover | Commissioning L1 to L5, every asset checked for complete records, snags chased by contractor, TCCC readiness score | **CommissioningLevel, TestResult, Snag, Contractor, Document (as-builts, manuals)** | **Not modelled. Biggest DC gap.** |
| Semantic search (S1) | "Battery getting hot" returns ranked runbooks and incidents with a reason | Runbook, RunbookStep, Incident, plus **embeddings** (keyword and meaning) | Text yes. **Embedding store and Document node missing.** |
| Advisory grounding (S1) | Public advisory for a make and model, source link and date, labelled external | AssetModel, **Advisory (external, with source and date)** | **Advisory node missing.** |

### Enterprise

| Feature | What the client sees | Graph needs | Supported by v2.4? |
|---|---|---|---|
| Portfolio rationalization (E1) | Varun's capability map: every app on the business capability map in its 7R colour, usage line, risk icons (end of support, critical CVEs, data leaving the perimeter, renewal within 90 days). Overlap shows shared functions and the gap. Consolidate folds duplicates, adds decisions, counts rupees recovered. Today vs After-90-days toggle. | Application, Capability (hierarchy), Technology EOL, Library, Regulation, Decision, cost, users, **ApplicationFunction (what an app does)**, **Vulnerability (severity)**, **Vendor, Licence, Renewal date** | Core yes (Q16, Q17, Q21). **Functions, CVEs with severity, licences and renewals missing.** |
| Stack analysis and TOGAF (E1) | Languages, frameworks, hosting, stores, integrations checked against TOGAF in four domains | Component, Technology, Standard, **Principle/Rule per TOGAF domain**, **Finding** | Standards yes (9). **Principles, rules, findings missing.** |
| Dependency map and impact sets (E2) | Verified map of components, calls and data flows, reach of a change, confidence on every link | Component, CALLS (confidence, evidence, protocol), Repo | Component level yes (Q8). **Below component level nothing** (see Code intelligence). |
| Code intelligence and modernization (E2) | Varun's single graph: blast radius rings by hop, red for what breaks, glow for edited nodes, verification badges, real diff per file linked to its graph node, old-vs-new invoice replay, a self-playing run to a pull request that waits for the owner | **CodeFile, Symbol (method, class), Table, BatchJob, ApiEndpoint, BusinessRule, TestSuite, PullRequest** | **No. The graph stops at Component.** |
| Gated releases (E3) | Release lane with each gate's verdict, incidents linked back to the release and the gate they slipped through, rupees at risk, targeted rollback waiting for on-call | **Release, Deployment, Gate, GateResult**, Pipeline, Incident, E2 reach | Partly: `CAUSED_BY_DEPLOYMENT` carries a `deployment_id` **but there is no Deployment node**. `deployments.csv` exists as a table. Gates are not nodes. |
| Gate effectiveness (E3) | Each gate plotted by real failures caught against delay added, sized by flakiness, advice keep, speed up, fix or retire | `pipeline_runs`, `pipeline_runs_extra` (failed stage, duration) | Facts yes. Gate identity is only a stage string. |
| Production support (E3) | Alert with its most likely change, evidence, blast radius, proposed rollback, on-call approves | Incident, Component, Deployment, CALLS, **Approval** | Partly (as above). |
| Scan and scorecard (E4) | Varun's scorecard: four areas, 12 gauges against targets, "Top 3 to fix", ranked fix-first list by value over effort, re-run scan, determinism check | **Measure, MeasureValue (with time), Target, Opportunity (value, effort, status, owner)** | **Only the inputs exist.** Results have no home, so trend and "tracked after release" cannot be stored. |
| Seamless operations and observability (E3) | Service watched from signal to rupees at risk, root cause on the dependency graph | Component, `service_calls_daily`, Incident | Yes for calls. Signals (logs, traces, SLOs) not modelled. |
| Link review queue (S2) | Low-confidence links in one queue, a person confirms or rejects | CALLS confidence, **ProposedLink, Review** | **Proposal state is not modelled.** The dataset README says several edges are proposals, not facts. |

### Shared platform behaviour

Guarded answers, one front door, approval before action, decision log and audit, role-based access, quality gate. Every one of these needs entities the graph does not yet have: **Fact, Approval, AuditEvent, User, Role, AgentIdentity, GoldenTest** (section 6.1).

---

## 4. What the ontology already carries

v2.4 synthetic dataset, seed 2611. Synthetic and not client data: rates, costs, penalties and failure patterns are invented. Real: endoflife.date release data (23 products, 447 cycles) and the FOCUS 1.0 billing column set. Regulation nodes are labels to be confirmed with compliance.

**Size:** 28 node types, 41 edge types, 7,202 nodes, 17,901 edges, 82,688 integrity checks with 0 violations, 6.56M fact rows, 82 validation rules. Platform: Spanner Graph (GQL), BigQuery for facts.

**Nodes by domain**

| Domain | Nodes (count) |
|---|---|
| Space and tenancy | Site (6), Hall (16), Row (118), Rack (2,048), Tenant (19), Contract (34), Booking (4) |
| Power and cooling plant | Asset (887), AssetModel (15), MaintenanceRecord (124) |
| Operations | Alert (23), Incident (219), Runbook (41), RunbookStep (301) |
| IT estate | Enterprise (3), Application (168), Capability (56), Component (370), Server (1,386) |
| Engineering | Repo (244), Pipeline (244), Technology (447), Library (4) |
| Cloud | CloudAccount (8), CloudResource (371) |
| Governance | Decision (31), Regulation (6), Standard (9) |

**Edges that make it one graph rather than two.** `IS_ENTERPRISE` (Tenant to Enterprise) ties a colocation tenant to the enterprise that owns its applications. `PRIMARY_AT` and `DR_AT` (Application to Site) tie applications to physical sites. `RUNS_ON` and `DR_RUNS_ON` (Component to Server) tie software to racks. `INSTALLED_IN` and `POWERS_RACK` tie servers to the power chain. A feed failure can therefore be followed to the bank's applications and its contract penalty. This is the strongest asset we have.

**Edge families:** power chain (FEEDS 1,592 with `normally_open`, POWERS_RACK 3,904 with `side`, REDUNDANT_WITH 455, COOLS_ROW, OF_MODEL, MAINTAINS, ROOT_CAUSE, RAISED_ON_*), space (SITE_HAS_HALL, HALL_HAS_ROW, ROW_HAS_RACK, LEASES, HAS_CONTRACT, CONTRACT_AT, BOOKED_ON), estate (PART_OF, CALLS 519 with confidence, RUNS_ON, DEPLOYED_AS, HOSTED_IN, SUPPORTS_CAPABILITY, SUBCAPABILITY_OF, SUBJECT_TO, AFFECTS_APP, CAUSED_BY_DEPLOYMENT), engineering (HAS_REPO, BUILDS, BUILT_WITH, USES_LIBRARY, GOVERNS_PRODUCT), governance (DECIDES_ON).

**Fact tables (BigQuery, derived from the graph, hourly):** `rack_power_hourly` 2.1M, `server_metrics_hourly` 1.9M, `asset_state_hourly` 1.2M, `alert_events` 81k, `work_orders` 5k, `access_log` 233k, `tenant_tickets` 38k, `colo_billing_monthly` 28k, `cloud_billing_daily` 406k, `pipeline_runs_extra` 360k, `service_calls_daily` 189k, `itsm_tickets` 38k, plus `weather_hourly`, `pue_monthly`, `deployments`, `pipeline_runs`, `billing_focus`, `telemetry`. The generator makes physical sense: rack kW is the sum of its servers, load rolls up the chain with A/B sides and failover, cooling heat flows rack to CRAH to pump to loop to chiller to tower, PUE for Oct 2026 matches, billed kWh equals metered kWh.

**Planted scenarios (the engine's proof set):** MUM1 PDU trip (12 alerts), CHN1 pump trip with its peer in maintenance, drifting batteries and bad lot LOT-7731 in four sites, bank DR on the same utility grid as primary for 3 apps, tier-1 apps with no DR, 3 residency breaches, 2 cross-border personal-data apps, retire-decided apps still running.

**26 computed question results** (`question_results.json`). Six are on the site as traversals. Useful as the first acceptance tests for any v3 schema:

| Q | Question | Q | Question |
|---|---|---|---|
| 1 | Feed loss: racks, tenants, penalty | 14 | Ageing and risk ranking |
| 2 | Alert cascade: cause, symptoms, unrelated | 15 | Penalty versus preventive spend |
| 3, 13 | Change safe-to-do with open alerts | 16 | End-of-life footprint per enterprise |
| 4, 5 | Stranded capacity, headroom for a new ask | 17 | Retire order and money still being spent |
| 6 | Battery lot drift | 18 | Pipeline fail rate, flaky pipelines |
| 7 | Storm to applications | 19 | Idle and untagged cloud resources |
| 8 | Blast radius of a shared service | 20 | Standards conformance |
| 9 | Incidents traced to a deployment | 21 | Data-residency breaches |
| 10 | Cost attribution by tag versus by graph | 22, 23 | DR gaps, shared colo blast radius |
| 11 | Fix-first per enterprise | 24, 25 | Captive vs colo cost, benchmark |
| 12 | Decided but not executed | 26 | Assets past design life |

---

## 5. Inconsistencies found while reading everything

These are not cosmetic. If the graph is the single source of truth, each one is a place where two parts of the product currently disagree.

1. **The demos and the dataset describe different worlds.** The D1 storm uses "Mumbai-1", CH-2, CRAH-5, "Tenant Alpha/Kappa/Delta", INC-2214. The dataset has MUM1, `MUM1-PDU-H1-B2`, Bharat Mercantile Bank and `INC-E-0001`. The home page Q&A and the traversal pages use dataset IDs, the feature consoles use demo IDs. A client who clicks from one to the other will notice. Decision needed: re-point the consoles at the dataset (best), or generate the dataset from the demo scenarios.
2. **7R vocabulary.** The code and most pages say retire, retain, rehost, replatform, repurchase, refactor, **relocate**. My E1 agent page text said **rearchitect** (the research pack's wording). The graph needs one canonical list. Corrected on the E1 page in the same change as this note, to relocate, to match the demo. If the pack's list is the intended one, change the demo instead.
3. **E4's 12 measures differ between the pack and the console.** The pack: T1–T3 (end-of-life share, sprawl, standards conformance), A1–A3 (path coverage, debt per application, capability overlap), P1–P3 (speed, stability, gate health), C1–C3 (unit cost against benchmark, waste, ownership). Varun's scorecard: technology diversity, end-of-life exposure, hosting footprint; redundant applications, modernization debt, ownership coverage; release gate coverage, lead time, change failure rate; idle resources, commitment coverage, cost allocation tags. Different definitions, and the ranking numbers differ too (pack sample 78, 61, 41; console 236, 201, 108). A `Measure` node with canonical IDs and a written formula per measure fixes this.
4. **"Fact IDs" are promised but not defined.** Gemini writes around fact IDs and a number check rejects strays, but no graph entity is a Fact. Today the "ID" is a node or edge ID in prose. We need a stable, queryable fact registry: (fact ID, source node or edge, value, unit, computed by, computed at, input hash).
5. **Ontology version.** The site's ontology file is generated from `ONTOLOGY.md` v2.2. The dataset README now carries the v2.4 volume layer. The site stats show v2.2 with 6.56M fact rows, which is a v2.4 number. Regenerate from the v2.4 file so the page, the numbers and the dataset agree.
6. **Feature count.** The README says 24 features, the list holds 28 (12 data center, 10 enterprise, 6 shared). Minor, but the home page says "28".
7. **Stale and removed notes.** The E2 and S2 "to confirm / proposed" notes were removed from the cards by Varun. The research pack still treats Agent 2 as an unconfirmed assumption. If E2 is now firm, update the pack's status. If not, the proposal state (section 6.3) is the honest way to show it.
8. **Partner and competitor names.** The pack lists names not to use publicly. The code uses a neutral label ("code-intelligence", `ReforgeConsole` is an internal component name only, never rendered). Keep it that way.

---

## 6. Gaps: what the ontology must add to deliver the product as shown

Grouped by how much of the product depends on them. IDs are proposals. All additions should be **nodes and edges in the same graph** (Spanner Graph), with time-varying measurements staying in fact tables.

### 6.1 Cross-cutting (the product's promises depend on these)

| Add | Why | Key properties and edges |
|---|---|---|
| **Fact** | Guarded answers, number check, audit | `id, kind, value, unit, computed_by (engine fn + version), computed_at, input_hash`; `ABOUT` any node; `CITED_BY` Answer |
| **Answer** and **Trace** | Trace card, golden tests | `question, plan, facts[], gemini_text, check_result`; `USED_FACT` |
| **Approval** | "A person approves any change" | `action_type (itsm_change, pr, rollback, waiver, retire, consolidate), requested_by_agent, approver, decided_at, outcome, reason`; `APPROVES` the target (Change, PullRequest, Rollback, Decision) |
| **Person, Team, Role, OnCall** | Incident assign, ownership, approvers, RBAC | `Person-[MEMBER_OF]->Team`, `Team-[OWNS]->Application|Asset|Runbook`, `OnCall-[COVERS]->Team` |
| **AuditEvent, User, AgentIdentity** | Audit export, per-agent identity | `AgentIdentity-[MAY_USE]->Tool`, `User-[HAS_ROLE]->Role`, `Role-[SCOPED_TO]->Site|Enterprise` |
| **Document** (and **Chunk**) | S1, handover, standards, runbooks | `kind (manual, as-built, standard, drawing, advisory)`, `source`, `valid_from`; `DESCRIBES` any node; `Chunk` carries the embedding |
| **Advisory** | S1 external grounding | `source_url, published_on, severity, product, version_range`; `AFFECTS_MODEL` AssetModel, `AFFECTS_TECH` Technology; always `origin = external` |

### 6.2 Data center depth

| Add | Needed by | Notes |
|---|---|---|
| Hall: `cooling_method` (air, rear-door, direct-to-chip, immersion), `max_density_kw` | D2 | "Air-cooled halls stop at 40 kW" is an engine rule, so the data must be a property |
| Rack and AssetModel: `weight_kg`, `u_height`, `ports` | D2 | Listed in D2's reads |
| **Reservation** | D2 | Customer ask: kW, racks, hall, `expires_at`, released automatically. Distinct from Booking (a maintenance slot on an asset) |
| Server: `psu_count`, `dual_corded` | D4 | Single-PSU servers are the NO-GO driver in the switchover diagram |
| **NetworkDevice**, **CoolingLoop** | D1 | Correlation storm runs through a loop and a switch |
| **ChangeWindow**, **FreezePeriod** | D4 | Window ranking, tenant freeze, change management |
| **Commissioning**: `CommissioningLevel` (L1–L5), `TestResult`, `Snag`, `Contractor`, link to Document | Quality and handover | TCCC readiness score is computed from these |
| **WorkOrder** as a node (today only a fact table) | D3, D4 | Approved ticket from D3 should land as a node linked to Asset and Approval |
| **Forecast** / **Watchlist item** (result nodes) | D3 | Version, window, confidence, act-by, inputs hash |

### 6.3 Enterprise depth

| Add | Needed by | Notes |
|---|---|---|
| **ApplicationFunction** (+ `OVERLAPS_WITH`) | E1 capability map | Shared functions and "the gap" need functions, not just capabilities |
| **Vulnerability**, `AFFECTS` Library and Technology | E1 risk icons | `Library.vulnerable` is a boolean today. Need severity and CVE ID |
| **Vendor**, **Licence/Subscription**, `renewal_date`, `annual_cost` | E1 | "Renewal within 90 days", SaaS overlap, rupees recovered |
| **Principle** / **Rule** per TOGAF domain, **Finding** | E1 | `Application-[VIOLATES]->Rule` with evidence |
| **MigrationWave** | E1 | Waves ordered by dependency, `Application-[IN_WAVE]` |
| **CodeFile**, **Symbol**, **Table**, **BatchJob**, **ApiEndpoint**, **DataStore** | E2 | Below-component graph. `CALLS` at symbol level, `READS` and `WRITES` to tables, `file:line` evidence on every edge |
| **BusinessRule** (extracted from legacy code) | E2 modernization | Linked to the Symbols that implement it and the tests that verify it |
| **TestSuite**, **TestResult**, **ReplayRun** (old vs new) | E2 verification | Ties a change to its proof |
| **PullRequest**, **Change** | E2, E3 | Waits for an Approval |
| **Release**, **Deployment** (node), **Gate**, **GateResult**, **Rollback** | E3 | Needed to answer "which gate did this slip through" |
| **Measure**, **MeasureValue** (time series), **Target**, **Opportunity** | E4 | `Opportunity: value_inr, effort (S, M, L), score, owner, status`; value tracking over time |
| **ProposedLink**, **Review** | S2, E2 | Proposed edges live as first-class objects with `confidence` and `evidence`, promoted to real edges only on approval |

### 6.4 Modelling rules to settle before building

1. **Stable IDs everywhere, with prefixes.** Already true in the dataset (`MUM1-PDU-H1-B2`, `APP-BANK-001`). Keep it. Every Fact ID resolves to something a person can find.
2. **Facts versus proposals.** A single `origin` field (`observed`, `derived`, `proposed`, `external`) on every node and edge, plus `confidence` and `evidence`. The dataset README already separates these ("Proposals, not facts: application-to-server link, DR and primary site edges, cost-ownership tags, call-evidence confidence, decision approver fields").
3. **Time.** Current state in the graph, history in fact tables, and `valid_from / valid_to` on the edges that change (RUNS_ON, DEPLOYED_AS, LEASES). Decide now: point-in-time queries ("what did we think on 1 November") need this.
4. **Computed versus stored.** Capacity headroom, penalty, 7R score and measure values are derived. Store only the inputs and the Fact (with version and input hash), so the number check can reproduce it.
5. **Scoping.** Role-based access must be expressible as a graph filter (Site or Enterprise scope), not only as route checks.
6. **Write-back is an object.** No agent mutates plant or code. The only writes are Approvals and Proposals. Everything an agent "does" is a Proposal that a person turns into an Approval.
7. **One schema, two views.** Keep Data center and Enterprise in one graph. The `IS_ENTERPRISE`, `PRIMARY_AT`, `DR_AT`, `RUNS_ON` bridge is what makes the cross-domain questions (feed loss to applications to penalty) possible. Do not split it.

---

## 7. Decisions needed from the team

1. **Rebuild the consoles on the dataset?** Re-point Varun's demos (D1 storm, D2 hall, D3 assets, D4 one-line, E1 apps, E3 releases, E4 measures) at v2.4 IDs, or extend the dataset to cover the demo scenarios. Recommended: dataset is the source, demos read from it.
2. **Canonical 7R list** (relocate or rearchitect) and **canonical 12 E4 measures** with formulas.
3. **Scope of E2.** Do we promise symbol-level code graph (CodeFile, Symbol, Table) or stay at component level with symbol-level shown only in the sample run? The consoles already show symbol-level, so the graph should either carry it or the consoles must say they are illustrative.
4. **Commissioning and handover.** In scope for v3? It is the largest unmodelled feature on the data center side.
5. **People and on-call data.** Where do Person, Team and On-call come from (ITSM, HR, or the client's directory)? This drives the Approval model.
6. **Embedding store.** Spanner vector search or BigQuery for S1, and which fields get chunked.
7. **Retention and time travel.** How far back should "as of" queries go.
8. **Regulation wording.** Labels only today. Compliance should confirm RBI, DPDP, CERT-In and the TOGAF mappings before they appear as hard rules.

## 8. Suggested order of work

1. Add the cross-cutting nodes (Fact, Approval, Person/Team/Role, Document, Advisory). They unblock the product's trust promises and every agent.
2. Add the E3 and E4 spine (Deployment, Gate, GateResult, Measure, MeasureValue, Opportunity). They are small and fix the largest inconsistencies.
3. Add the data center physical gaps (cooling method, PSU count, NetworkDevice, ChangeWindow, Reservation). They make the D2 and D4 verdicts honest.
4. Add the E1 enrichment (functions, vulnerabilities, licences, rules).
5. Decide on E2 depth, then add the code layer.
6. Commissioning and handover last, unless a client asks first.
7. Regenerate the site's ontology page from the v3 file and re-run the 26 question results plus new ones for each added node as acceptance tests.

## 9. Open items that are not ontology

- Merge `chore/remove-legacy-routes` after resolving the three conflicts (take the deletions). Then confirm `/marketplace` returns the new "moved on" page on Vercel.
- The data center vendor-link list was cut off after the Schneider links. A full list arrived later, and the gaps from it are on `main` (load-shift watch, change-window control, SaaS overlap, open protocols).
- Temporary open access (`OPEN_ACCESS` on by default) and the legacy demo passwords in git history are still to retire. Set `AUTH_USERS` and `OPEN_ACCESS=false` for a client-facing deployment.
- Remaining em dashes in copy.
- Telecom-SLM (a KPMG telecom RCA POC) was reviewed and parked. Useful idea if wanted later: draw the causal chain from root cause to customer cost, and route by ID prefix in the chatbot.
