# EAiQ ontology and knowledge graph: final pack

Status date: 30 November 2026. Two parts in one file.

- **Part A.** Design brief: what is built, what the graph carries today, the gaps and the inconsistencies.
- **Part B.** v3 spec: the decisions taken, scope tiers, mapping of consoles to dataset IDs, acceptance queries and build plan.

---

# PART A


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


---

# PART B


Companion to `EAiQ-ontology-design-brief.md` (which lists every gap and open question). This note takes the decisions so work can start. Anything marked **Decision** can be reversed, but the rest of the plan assumes it.

Guiding rule: **add only what a screen already shows or a promise already makes.** Nothing speculative. If a console shows it, the graph carries it, with a stable ID, an origin, and a Fact behind every number.

---

## 1. Decisions

| # | Question in the brief | Decision | Why |
|---|---|---|---|
| 1 | Rebuild demos on the dataset, or extend the dataset? | **Dataset is the source. Re-point demos at v2.4 IDs.** Extend the dataset only where a console needs something v2.4 lacks (section 3). | The home Q&A and traversals already use v2.4. Two worlds is the biggest credibility risk. |
| 2 | Canonical 7R | **Retire, Retain, Rehost, Relocate, Replatform, Repurchase, Refactor.** | Matches every page and demo. Already corrected on E1. |
| 3 | Canonical E4 measures | **Use the research pack's 12 (T1–T3, A1–A3, P1–P3, C1–C3) as the IDs and formulas. Keep Varun's gauge names as display labels** (mapping in 4.3). | The pack has defined formulas and the value ÷ effort rule. The console's labels read better to a client. |
| 4 | E2 depth | **Component level in the graph. Symbol level (file, method, table) only for the products' sample change, loaded as a small curated subgraph.** | Component-level covers every real question we can answer from the dataset. A full code graph is a different project. The console already works on a sample. Label it "sample change" honestly. |
| 5 | Commissioning and handover | **Defer to v3.1.** Model only `Document` now. | Largest gap, but no agent depends on it, and it needs its own data. |
| 6 | People and on-call source | **Model `Person`, `Team`, `OnCall` as nodes. Fill from a small synthetic roster.** Real source is a client integration. | Approvals and incident assignment need it. The source is an integration detail. |
| 7 | Embedding store for S1 | **Spanner vector search on `Chunk` nodes.** One store, one boundary. | Matches the "one schema, one boundary" promise. |
| 8 | Time travel | **Current state in the graph, history in fact tables, `valid_from/valid_to` only on RUNS_ON, DEPLOYED_AS, LEASES, DECIDES_ON.** No full bitemporal model. | Covers "what changed" questions at a fraction of the cost. |
| 9 | Regulation wording | **Keep as labels.** Add `confirmed: false` on every Regulation and every TOGAF rule until compliance signs off. | Honest and cheap. |

---

## 2. Scope tiers

| Tier | Content | Size | Unblocks |
|---|---|---|---|
| **v3.0 (do now)** | Trust spine (Fact, Answer, Approval), people (Person, Team, OnCall), release spine (Deployment, Gate, GateResult), E4 spine (Measure, MeasureValue, Opportunity), Proposal state, demo re-pointing | Medium | Guarded answers, approvals, E3, E4, S2, and one consistent story |
| **v3.1** | DC physical gaps (cooling method, PSU count, NetworkDevice, CoolingLoop, ChangeWindow, Reservation), E1 enrichment (ApplicationFunction, Vulnerability, Licence, Rule/Finding, MigrationWave), Document and Advisory with embeddings | Medium | D1, D2, D4, E1, S1 |
| **v3.2** | Commissioning and handover, WorkOrder as node, Forecast nodes, curated code subgraph | Large | Quality and handover, D3, E2 |

Why this order: v3.0 fixes what the product claims about itself. v3.1 makes the verdicts honest. v3.2 is depth.

---

## 3. v3.0 specification

All IDs use the existing prefix style. `origin` is one of `observed | derived | proposed | external` and is required on every new node and edge. Properties not listed are the usual `id`, `created_at`.

### 3.1 Trust spine

| Node | Properties | Edges |
|---|---|---|
| **Fact** | `kind` (figure, list, verdict), `value`, `unit`, `computed_by` (function and version), `computed_at`, `input_hash`, `origin = derived` | `ABOUT` Fact to any node. `DERIVED_FROM` Fact to Fact. `CITED_IN` Fact to Answer. |
| **Answer** | `question`, `plan` (JSON), `text`, `check` (pass or reject reasons), `model`, `asked_by` | `USED_FACT` Answer to Fact. `ASKED_BY` Answer to Person. |
| **Approval** | `action` (itsm_change, pull_request, rollback, waiver, retire, consolidate, ticket), `decided_at`, `outcome` (approved, declined), `reason` | `APPROVES` Approval to Change, PullRequest, Rollback, Decision, Opportunity, WorkOrder. `DECIDED_BY` Approval to Person. `REQUESTED_BY` Approval to AgentIdentity. |

Rule: **an engine function writes a Fact and nothing else.** Gemini receives Fact IDs only and may quote nothing else. The number check compares every numeral in the text to the Facts the Answer used.

### 3.2 People and ownership

| Node | Properties | Edges |
|---|---|---|
| **Person** | `name`, `role`, `email` (synthetic) | `MEMBER_OF` Person to Team. `HAS_ROLE` Person to Role. |
| **Team** | `name`, `kind` (power, cooling, platform, app, release) | `OWNS` Team to Application, Asset, Runbook, Pipeline. |
| **OnCall** | `starts_at`, `ends_at` | `COVERS` OnCall to Team. `STAFFED_BY` OnCall to Person. |
| **Role** | `name`, `scope_kind` | `SCOPED_TO` Role to Site or Enterprise. |
| **AgentIdentity** | `code` (D1..S2), `tools[]` | `MAY_USE` AgentIdentity to Tool (small enum node). |

This is what turns "on-call approves the rollback" and "a person assigns the incident" into queries.

### 3.3 Release spine (E3)

Today `CAUSED_BY_DEPLOYMENT` carries a `deployment_id` that points at nothing. Make it real.

| Node | Properties | Edges |
|---|---|---|
| **Deployment** | `deployed_at`, `release_version`, `environment`, `result`, `canary_pct`, from the existing `deployments.csv` | `OF_COMPONENT` Deployment to Component. `BY_PIPELINE` Deployment to Pipeline. `CAUSED` Deployment to Incident (replaces the loose property). |
| **Gate** | `kind` (build, test, security, quality, reach, approval), `owner_team`, `avg_delay_min`, `flaky_pct` | `RUNS_IN` Gate to Pipeline. |
| **GateResult** | `verdict` (pass, warn, fail), `ran_at`, `reason` | `FOR` GateResult to Deployment. `OF_GATE` GateResult to Gate. `MISSED` GateResult to Incident (the gate it slipped through). |
| **Rollback** | `proposed_at`, `scope`, `status` | `OF` Rollback to Deployment. Needs an Approval. |

Gate effectiveness (failures caught, delay added, flakiness, missed incidents) becomes a graph query over these plus `pipeline_runs_extra`, not hand-written numbers.

### 3.4 E4 spine

| Node | Properties | Edges |
|---|---|---|
| **Measure** | `id` T1..C3, `area`, `label`, `formula`, `unit`, `higher_is_better`, `source_agents[]` | none needed |
| **MeasureValue** | `scope` (enterprise), `value`, `as_of`, `fact_id`, `data_status` (`measured` or `unmeasured`) | `OF_MEASURE`, `FOR_ENTERPRISE`, `HAS_FACT` |
| **Target** | `value`, `agreed_by`, `agreed_on` | `FOR_MEASURE` |
| **Opportunity** | `title`, `area`, `value_inr`, `effort` (S, M, L → 1, 2, 3), `score = value ÷ effort`, `status`, `owner` | `IMPROVES` Opportunity to Measure. `OWNED_BY` Opportunity to Team. `APPROVED_BY` via Approval. |

`unmeasured` is a first-class status, so the scorecard shows honest gaps.

### 3.5 Proposal state (S2, E2)

| Node | Properties | Edges |
|---|---|---|
| **ProposedLink** | `kind` (CALLS, RUNS_ON, DR_AT, tag), `confidence`, `evidence`, `origin = proposed` | `FROM`, `TO` (any node), `REVIEWED_IN` to Review |
| **Review** | `status` (open, confirmed, rejected), `reviewer`, `decided_at` | promotes the link to a real edge only on `confirmed` |

The rule from the dataset README ("proposals, not facts") becomes structural.

---

## 4. Mapping Varun's consoles to dataset IDs

This is the work that fixes the two-worlds problem. It needs no new schema, only data and a loader. Rename scenario items to real v2.4 entities.

### 4.1 Data center

| Console | Demo name today | Re-point to (v2.4) |
|---|---|---|
| D1 correlation storm, cooling | CH-2 chiller, Chilled water loop 2, CRAH-5/6, rows E/F/G | **CHN1 pump trip** (`CHN1-CHWP-H1-2`, cascade of 10 alerts, root and 8 symptoms, one unrelated AL-022) |
| D1 power incident | PDU-4B, Row R, Tenant Delta | **MUM1 PDU trip** (`MUM1-PDU-H1-B2`, 12 alerts: 1 cause, 8 symptoms, 1 upstream consequence, 2 unrelated AL-011 and AL-012) |
| Tenants | Alpha, Kappa, Delta | Real tenants from the `Tenant` table, with contracts from `Contract` (penalty per hour, notice) |
| D2 hall | Mumbai-1 Hall 3, 2100 kW | `MUM1` and `MUM2` halls, stranded capacity from Q4 (`MUM2-HALL-H2`, cooling-bound, 378 kW stranded) |
| D3 degradation | Generic battery string | `MUM1-BATT-H1-A1-S2`, lot `LOT-7731`, +7.5 °C, z 8.5, 160 racks (Q6) |
| D4 one-line | UPS-1, UPS-2, PDU-3B | `MUM1-PDU-H1-A2` change with `MUM1-PDU-H1-B2` open: 40 racks lost, ₹8,75,000 (Q3, Q13) |

### 4.2 Enterprise

| Console | Demo name today | Re-point to |
|---|---|---|
| E1 capability map | Invented apps | `ENT-BANK` applications and `Capability` hierarchy from the dataset |
| E1 retire order | Invented | Q17: LegacyGL, ChequeClear, CollectionsPlus with real "still costing" rupees |
| E2 impact | Billing GST rounding sample | Keep as a labelled **sample change**. Add a second, real one: blast radius of `IdentityGate` (Q8: 31 direct callers, 88 all, 60 applications, 13 tier-1, 7 weak links) |
| E3 release lane | 2026.11.3 Recommendations release | Use real incidents with `CAUSED_BY_DEPLOYMENT` (Q9: 49 of 57 for Zenith) |
| E4 scorecard | Invented values | Computed from the dataset per enterprise (Q16, Q18, Q19, Q20) |

### 4.3 E4 measures: canonical ID to console label

| ID | Pack definition | Console label today |
|---|---|---|
| T1 | End-of-life share | End-of-life exposure |
| T2 | Sprawl | Technology diversity |
| T3 | Standards conformance | (none today, add) |
| A1 | Approved path coverage | Redundant applications (related) |
| A2 | Debt per application | Modernization debt |
| A3 | Capability overlap | Redundant applications |
| P1 | Speed | Lead time |
| P2 | Stability | Change failure rate |
| P3 | Gate health | Release gate coverage |
| C1 | Unit cost against benchmark | Commitment coverage (related) |
| C2 | Waste | Idle resources |
| C3 | Ownership | Cost allocation tags, Ownership coverage |

Three console gauges have no exact pack equivalent (Hosting footprint, Ownership coverage as a separate gauge, Commitment coverage). Either drop them or add them to the pack as T4, A4, C4 with formulas. Recommendation: drop, keep twelve.

---

## 5. Acceptance queries

Each v3.0 addition ships with a question the graph must answer, added to the 26 existing results. Targets are phrased so a failing run is obvious.

| # | Question | Needs | Pass condition |
|---|---|---|---|
| 27 | For incident X, which gate did the faulty release slip through, and what did that gate catch in the last 90 days? | Deployment, Gate, GateResult | Returns the gate and its catch and delay numbers, each as a Fact |
| 28 | Who is on call for the team that owns this asset, and who approved the last change on it? | Person, Team, OnCall, Approval | Returns a named person for both |
| 29 | Which answers used a Fact that has since been recomputed? | Answer, Fact, input_hash | Lists stale answers |
| 30 | What is the E4 score for ENT-BANK on each measure, and which are unmeasured? | Measure, MeasureValue | 12 rows, unmeasured shown explicitly |
| 31 | Which opportunities rank top three by value ÷ effort, and who owns each? | Opportunity | Ranking reproduces on a re-run on unchanged data (the determinism check) |
| 32 | Which proposed links are waiting for review, weakest first? | ProposedLink, Review | Ordered by confidence |
| 33 | Which approvals were declined, by whom, and what did the agent propose? | Approval | Complete trail, no missing approver |
| 34 | Every numeral in answer A, mapped to its Fact | Answer, Fact | 100 percent coverage, otherwise the answer fails the number check |

Also keep all 26 existing results passing after the schema change, and the 82 validation rules, plus new rules: every new node has `origin`, every Fact has `computed_by` and `input_hash`, every Approval has a `DECIDED_BY`, every GateResult has a Deployment, every `MeasureValue` has a `data_status`.

---

## 6. Build plan

Work happens in the dataset generator (`code/` on the `dataset-v2.4` branch: `build2.py`, `ent2.py`, `dc2.py`, `validate.py`) and the ontology generator (`scripts/gen_ontology.py`, which writes the site's ontology file).

| Step | Work | Output | Effort |
|---|---|---|---|
| 1 | Add node and edge definitions for 3.1 to 3.5 to the dataset generator, emit CSVs and DDL | New nodes and edges in v2.5 | M |
| 2 | Generate the new data from what exists: Deployment from `deployments.csv`, Gate from pipeline stages, GateResult from `pipeline_runs_extra`, Person and Team from a small synthetic roster, Measure from section 4.3, MeasureValue and Opportunity from Q11, Q16 to Q20 | Populated v3.0 tables | M |
| 3 | Extend `validate.py` with the new rules and run the 26 plus 8 acceptance queries | Green validation report | S |
| 4 | Regenerate `src/data/eaiqOntology.ts` from the v2.5 `ONTOLOGY.md`. The site's ontology explorer, type pages and stats update on their own | Site shows v3.0 | S |
| 5 | Add traversals for Q27, Q28, Q30 to the site (`eaiqTraversals.ts`), each with parts, fragment and real result | Three new "watch it think" paths | S |
| 6 | Re-point consoles per section 4, one at a time, starting with D1 (CHN1 pump trip, MUM1 PDU trip) and E3 (real deployments) | One consistent world | M per console |
| 7 | Move the Fact and Approval rules into the answer pipeline so the number check runs against `Fact` | Trust promise is structural | M |

Order within step 6: D1, D4, E3, E4, E1, D2, D3, E2 sample. D1 and D4 share the same planted scenarios, E3 and E4 benefit most from the new nodes.

Definition of done for v3.0: the 34 queries pass, the ontology page shows the new types, no console shows an ID that is absent from the dataset, and every figure on an agent page traces to a Fact.

---

## 7. What this deliberately leaves out

- A full symbol-level code graph. Sample change only, clearly labelled.
- Commissioning and handover (v3.2).
- Any claim about performance against competitors or benchmarks.
- Real client data. Everything stays synthetic until a client engagement supplies it, and regulation wording stays "to confirm".

## 8. Risks

1. **Scope creep through consoles.** Varun's consoles are rich and will keep suggesting new entities. The rule in section 1 (add only what a screen shows) needs an owner.
2. **Re-pointing breaks the visuals.** The consoles use hand-placed layouts (x/y positions in the correlation map, fixed 3D cabinets). Real data has different shapes. Plan for a layout step per console.
3. **Generator provenance.** The v2.4 generator needs an endoflife.date clone at a fixed path to rebuild. Capture that dependency in the README before extending it.
4. **Two sources of truth during transition.** Until a console is re-pointed it keeps its own scenario. Mark those consoles "illustrative" until they move, so the site never mixes the two without saying so.
