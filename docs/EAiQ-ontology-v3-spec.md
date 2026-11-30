# EAiQ ontology v3: the doable scope, with decisions made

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
