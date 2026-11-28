/**
 * Agent-level depth for the Data Center Suite agents.
 *
 * Capability areas follow what leading DCIM, observability and predictive
 * maintenance platforms cover: capacity and stranded power, power-chain and
 * cooling visibility, condition-based maintenance, alarm correlation, change
 * impact. Everything here is written for EAiQ in plain language. The "day"
 * walkthroughs use illustrative numbers, and the page says so.
 */

export type CapKind = "engine" | "ai" | "people";

export interface Capability {
  t: string;
  d: string;
  kind: CapKind;
  /** The industry term this answers to, so a buyer recognises it. */
  term?: string;
}

export interface AgentExtras {
  /** Headline facts about how the agent works. Never performance claims. */
  kpis: { big: string; small: string }[];
  /** Feature slugs whose working consoles appear in the product window. */
  consoles: string[];
  groups: { title: string; blurb: string; items: Capability[] }[];
  reads: { title: string; items: string[] }[];
  terms: { term: string; plain: string; how: string }[];
  day: { when: string; title: string; body: string }[];
}

export const AGENT_EXTRAS: Record<string, AgentExtras> = {
  /* ───────────── D1 · Correlation and incident ───────────── */
  D1: {
    kpis: [
      { big: "1", small: "incident from a storm of alarms" },
      { big: "Ranked", small: "causes, each with a confidence" },
      { big: "Per tenant", small: "SLA clock and penalty exposure" },
    ],
    consoles: ["event-correlation", "incident-command"],
    groups: [
      {
        title: "Cut the noise",
        blurb: "AIOps for the facility: many alarms in, one incident out.",
        items: [
          { t: "Alarm storm to one incident", d: "Groups alarms by where they sit in the power and cooling chain, so a breaker trip and everything downstream of it become one incident.", kind: "engine", term: "Event correlation" },
          { t: "Cause ranking", d: "Scores every possible cause on the alarms seen so far, shows a confidence for each, and updates as new alarms arrive.", kind: "engine", term: "Root cause analysis" },
          { t: "Certain enough?", d: "Names a cause only when it clearly leads the runner-up. Otherwise the call goes to the on-call engineer.", kind: "engine" },
          { t: "Cascade tracing", d: "Ties every downstream alarm back to the first one, in time order, so a symptom is never mistaken for the cause.", kind: "engine", term: "Alarm cascade" },
          { t: "Priority by business impact", d: "Ranks alarms by who is behind them, not only by the severity label the device gave.", kind: "engine", term: "Smart alarms" },
        ],
      },
      {
        title: "Know who is hit",
        blurb: "Observability that reaches from the failed part to the customer.",
        items: [
          { t: "Blast radius", d: "Walks from the failed part down the power chain to racks, servers, applications and tenants.", kind: "engine" },
          { t: "Dependencies in one view", d: "Shows every device with what depends on it, from the utility entrance to the rack.", kind: "engine", term: "Power chain" },
          { t: "SLA clock per tenant", d: "Time to threshold and penalty exposure for each contract, running live.", kind: "engine", term: "SLA exposure" },
          { t: "Explained in plain words", d: "Says why this cause ranks first and what it touches, with links to the alarms it used.", kind: "ai" },
        ],
      },
      {
        title: "Run the incident",
        blurb: "SRE discipline: a clear owner, a clock and a record.",
        items: [
          { t: "Next runbook step", d: "Finds the right step with its owner and time limit, and says so when nothing fits well enough.", kind: "engine" },
          { t: "Acknowledge, assign, escalate", d: "The on-call engineer takes the incident and the clocks start.", kind: "people" },
          { t: "Updates for each audience", d: "Drafts the executive, customer and engineer updates from the real timeline. A person approves before anything is sent.", kind: "ai" },
          { t: "Timeline and handover", d: "Every action is timestamped, so the review and the report write themselves from the record.", kind: "engine", term: "MTTR" },
          { t: "ITSM incident, after confirmation", d: "A ticket is raised only once the cause is confirmed.", kind: "people" },
        ],
      },
    ],
    reads: [
      { title: "Alarms and telemetry", items: ["BMS and EMS alarms", "EPMS power chain", "NMS network health", "Rack PDU sensors", "Wired and wireless environmental sensors"] },
      { title: "Context", items: ["DCIM asset register and connections", "Tenant contracts and SLA terms", "Runbook library"] },
      { title: "Writes, only after approval", items: ["ITSM incident"] },
    ],
    terms: [
      { term: "Alarm storm", plain: "One fault, hundreds of alarms, because everything downstream complains at once.", how: "Grouped by position in the power and cooling chain into a single incident." },
      { term: "Root cause", plain: "The first thing that went wrong, as opposed to the symptoms that followed.", how: "Ranked with a confidence, and only called when it clearly leads." },
      { term: "Blast radius", plain: "Everything that loses service, or redundancy, if this part fails.", how: "Computed over the graph from the part to the tenant." },
      { term: "SLA clock", plain: "How long until a customer's contract starts to cost money.", how: "One clock per tenant, from the contract's own threshold." },
      { term: "MTTR", plain: "Mean time to restore: how long service takes to come back.", how: "Measured from the incident timeline, not from memory." },
    ],
    day: [
      { when: "02:14", title: "The first alarm", body: "A UPS input breaker opens. Seconds later the feed, a PDU and a rack switch all raise alarms of their own." },
      { when: "02:15", title: "One incident", body: "D1 groups eight alarms into one incident and ranks four possible causes. The breaker leads, but not by enough to call it." },
      { when: "02:16", title: "Who is behind it", body: "The incident view shows the tenants in the blast radius and their SLA clocks: the nearest is 42 minutes from its threshold." },
      { when: "02:18", title: "Certain enough", body: "The UPS reports it is on battery. The breaker now clearly leads. D1 fetches the next runbook step: move critical load to the paired UPS, owner on-call power engineer, ten minutes." },
      { when: "02:20", title: "A person confirms", body: "The on-call engineer confirms the cause. Only then is the ITSM incident raised, and every step so far is already in the record." },
    ],
  },

  /* ───────────── D2 · Capacity and twin ───────────── */
  D2: {
    kpis: [
      { big: "3", small: "limits forecast separately: power, cooling, space" },
      { big: "4", small: "checks before a rack is suggested" },
      { big: "N-1 · N-2", small: "backup tests on every plan" },
    ],
    consoles: ["digital-twin-and-capacity-planner"],
    groups: [
      {
        title: "See the space",
        blurb: "A live digital twin: where everything is, who owns it, and how it is connected.",
        items: [
          { t: "Floor view with overlays", d: "Every hall as a map, coloured by power budget, inlet temperature or reservation, with the weak spots first.", kind: "engine", term: "Digital twin" },
          { t: "Rack elevation", d: "Open any rack to see what sits in it, unit by unit, with the power, weight, cooling and space each item uses.", kind: "engine", term: "Rack elevation" },
          { t: "Assets inside assets", d: "Capacity down to a chassis or a shelf, not just the rack that holds it.", kind: "engine" },
          { t: "Connections traced", d: "Follow any asset's power and network path, and see who owns it and what it serves.", kind: "engine", term: "Asset management" },
          { t: "Timeline", d: "Replay the hall as it was, and see it as it will be once planned changes land.", kind: "engine" },
        ],
      },
      {
        title: "Count capacity honestly",
        blurb: "Four resources, counted on what the equipment really does, not what the label says.",
        items: [
          { t: "Faceplate, de-rated, measured", d: "Budgets come from measured peaks and de-rating, so a rack is not held back by a number nobody ever reaches.", kind: "engine", term: "De-rated capacity" },
          { t: "Stranded capacity", d: "Finds power, cooling or space you have paid for but cannot use because another resource runs out first.", kind: "engine", term: "Stranded capacity" },
          { t: "Power, cooling, space, weight", d: "Each is counted on its own. The first to run out sets the limit, and the planner says which.", kind: "engine", term: "Capacity planning" },
          { t: "Reservations", d: "Space and power are held for signed customers and released when a deal falls through.", kind: "engine" },
        ],
      },
      {
        title: "Plan and test",
        blurb: "Answers a request like “2 MW at 60 kW per rack” before anyone commits.",
        items: [
          { t: "Best-spot finder", d: "Checks every rack against four tests and ranks the ones that pass all four.", kind: "engine" },
          { t: "What-if scenarios", d: "Test “what if density doubles” or “what if this customer ramps up over 18 months” before signing.", kind: "engine", term: "Growth scenarios" },
          { t: "Failure and backup tests", d: "Remove a part in the model and see what loses power. Check the site survives one or two failures.", kind: "engine", term: "N+1" },
          { t: "Ordered upgrade plan", d: "When there is no fit, it lists what to change, in what order, with the outage impact of each step.", kind: "engine" },
          { t: "Why was rack A12 rejected?", d: "Answered in plain words, with the check it failed.", kind: "ai" },
          { t: "Approve the placement", d: "A person approves any placement, and moving any equipment is done by people.", kind: "people" },
        ],
      },
    ],
    reads: [
      { title: "Facility", items: ["DCIM asset register", "EPMS power chain", "BMS and EMS cooling", "Rack PDU and floor sensors"] },
      { title: "Commercial", items: ["Customer contracts and reservations", "Sales and ITSM requests"] },
      { title: "Asset facts", items: ["Make and model, rated and de-rated values", "Weight, space and port counts"] },
    ],
    terms: [
      { term: "Stranded capacity", plain: "Power, cooling or space that is paid for but cannot be used.", how: "Found by comparing the four resources rack by rack and hall by hall." },
      { term: "Faceplate vs de-rated vs measured", plain: "The label value, the safe working value, and what the rack really draws.", how: "Budgets use measured peaks, so stranded power is released safely." },
      { term: "Density", plain: "Kilowatts per rack. AI racks push it far past what most halls were built for.", how: "Checked against the cooling limit before any rack is suggested." },
      { term: "N+1, N-1, N-2", plain: "How many parts can fail while the site still carries the load.", how: "Run on every plan, and reported in plain words." },
      { term: "Days to full", plain: "How long until a hall runs out of room.", how: "Forecast separately for power, cooling and space, and the earliest wins." },
    ],
    day: [
      { when: "08:30", title: "A request arrives", body: "Sales asks whether 2 MW of GPU racks at 60 kW each can go live in six months." },
      { when: "08:31", title: "D2 frames it", body: "It turns the request into 34 racks and checks what is missing, such as the cooling type, before it computes anything." },
      { when: "08:32", title: "No fit as asked", body: "Air-cooled halls stop at 40 kW per rack and the power headroom is 1.2 MW. D2 returns an ordered upgrade plan with the outage impact of each step." },
      { when: "09:10", title: "A what-if", body: "The planner asks what changes at 40 kW per rack. D2 reruns the whole check in seconds and shows which racks now pass." },
      { when: "09:40", title: "A person approves", body: "The planner approves the placement. Space and power are reserved for the customer and released automatically if the deal falls through." },
    ],
  },

  /* ───────────── D3 · Risk ───────────── */
  D3: {
    kpis: [
      { big: "Hourly", small: "scan of the assets that matter most" },
      { big: "2 dates", small: "per asset: act by and replace by" },
      { big: "Held back", small: "when the data is too thin to score" },
    ],
    consoles: ["predictive-maintenance"],
    groups: [
      {
        title: "Watch the condition",
        blurb: "Condition-based maintenance: service the equipment that needs it, when it needs it.",
        items: [
          { t: "Drift before the alarm", d: "Tracks temperature, vibration, current and resistance against each asset's own normal, and flags the slow change an alarm threshold would miss.", kind: "engine", term: "Predictive maintenance" },
          { t: "Battery string health", d: "Cell temperature, internal resistance and age against design life, string by string.", kind: "engine", term: "Internal resistance" },
          { t: "UPS health", d: "Batteries, fans and capacitors rolled up into one health picture per UPS.", kind: "engine", term: "UPS health" },
          { t: "Cooling health", d: "Approach temperature, delta-T and compressor current for chillers and air handlers.", kind: "engine" },
          { t: "Held back, not guessed", d: "When an asset has too few readings to score, D3 says so instead of inventing a number.", kind: "engine" },
        ],
      },
      {
        title: "Predict",
        blurb: "From a drifting reading to a date someone can plan around.",
        items: [
          { t: "Remaining useful life", d: "An estimate of how long an asset has left, with a confidence, from its drift and its age.", kind: "engine", term: "Remaining useful life" },
          { t: "Act-by and replace-by dates", d: "Two dates on every flagged asset: when to act, and when to replace.", kind: "engine" },
          { t: "Ranked by consequence", d: "The watchlist is ordered by what sits behind each asset, the racks, tenants and SLA clocks, not by reading alone.", kind: "engine" },
          { t: "Spares and lead time", d: "Checks the model's replacement cost and lead time, so a replace-by date is one you can really meet.", kind: "engine" },
          { t: "Why is it on the list?", d: "Explained in plain words, with the readings behind it.", kind: "ai" },
        ],
      },
      {
        title: "Act",
        blurb: "Prevention, with a person in charge.",
        items: [
          { t: "Maintenance ticket, after approval", d: "A ticket is raised only once the maintenance lead approves it.", kind: "people" },
          { t: "Follow-up tests recorded", d: "The reading taken at each visit is written back, so the next prediction starts from fact.", kind: "engine" },
          { t: "Advisories for the make and model", d: "Public advisories are fetched by make and model only, labelled external, with their source and date.", kind: "ai" },
          { t: "Feeds the change planner", d: "Weak equipment on a switchover path is flagged to D4 before a window is chosen.", kind: "engine" },
        ],
      },
    ],
    reads: [
      { title: "Condition signals", items: ["UPS and battery monitoring", "BMS and EMS", "EPMS power chain", "Rack and floor sensors"] },
      { title: "History", items: ["Maintenance and work-order records", "Past incidents and root causes"] },
      { title: "Asset facts", items: ["Make and model", "Design life", "Replacement cost and lead time"] },
    ],
    terms: [
      { term: "Drift", plain: "A slow, steady change in a reading that is still inside its alarm limits.", how: "Scored against the asset's own history, and ranked." },
      { term: "Condition-based maintenance", plain: "Servicing equipment because of how it is behaving, not because the calendar says so.", how: "Replaces blanket schedules with a ranked, dated watchlist." },
      { term: "Remaining useful life", plain: "How much working life an asset is likely to have left.", how: "An estimate with a confidence. It is never shown as a certainty." },
      { term: "Internal resistance", plain: "A battery cell's resistance, which climbs as the cell ages.", how: "Tracked per string, with follow-up tests written back." },
      { term: "Design life", plain: "How long the maker expects the asset to last in service.", how: "Read from the asset model and compared with install date." },
    ],
    day: [
      { when: "Every hour", title: "The scan", body: "D3 picks the assets worth scanning this hour, using their consequence and how stale their last reading is." },
      { when: "Tuesday", title: "A drift appears", body: "Cell temperature on one battery string has crept up for days with no alarm. D3 scores it and puts it first on the watchlist: act within three days." },
      { when: "Same scan", title: "Held back", body: "A chiller compressor has only four readings. D3 says it is too thin to score and asks for more data instead of guessing." },
      { when: "That afternoon", title: "Why it matters", body: "The watchlist shows the racks and tenants behind the string, and the replacement lead time from the asset model." },
      { when: "Next morning", title: "A person approves", body: "The maintenance lead approves the ticket. The reading taken at the visit is written back for the next prediction." },
    ],
  },

  /* ───────────── D4 · Change and switchover ───────────── */
  D4: {
    kpis: [
      { big: "14 days", small: "of windows ranked for every change" },
      { big: "3", small: "verdicts: GO, GO WITH CONDITIONS, NO-GO" },
      { big: "Simulates", small: "only. Nothing runs on the facility" },
    ],
    consoles: ["switchover-planner"],
    groups: [
      {
        title: "Know what a change touches",
        blurb: "Change impact analysis, before anyone opens a cabinet.",
        items: [
          { t: "Affected loads", d: "Racks, servers and tenants downstream of the asset, each marked lost, degraded or still redundant.", kind: "engine", term: "Blast radius" },
          { t: "Single-path check", d: "Lists every pair left running on one path for the length of the work.", kind: "engine", term: "Single path" },
          { t: "Redundancy during the work", d: "Checks the rest of the chain still carries the load if a second part fails mid-change.", kind: "engine", term: "N+1" },
          { t: "Weak equipment on the path", d: "Asks D3 about batteries and units near end of life on the path being relied on.", kind: "engine" },
        ],
      },
      {
        title: "Pick the safest time",
        blurb: "A date chosen by evidence, not by whoever is free.",
        items: [
          { t: "Ranked windows over 14 days", d: "Each window scored on load, tenants affected and SLA clocks.", kind: "engine" },
          { t: "Calendar clashes", d: "Spots other bookings on the same asset or its neighbours.", kind: "engine" },
          { t: "SLA exposure per window", d: "The money at risk if something goes wrong in that window.", kind: "engine" },
          { t: "A fixed-rule verdict", d: "GO, GO WITH CONDITIONS or NO-GO from set rules, so the same input always gives the same answer.", kind: "engine" },
        ],
      },
      {
        title: "Prepare and approve",
        blurb: "A change plan an auditor would accept.",
        items: [
          { t: "Procedure and rollback", d: "The steps in order, each with an owner and a time limit, and a rollback that is ready before the first step.", kind: "engine", term: "Method of procedure" },
          { t: "Conditions in plain words", d: "Explains each condition and why it is there.", kind: "ai" },
          { t: "Tenant notices drafted", d: "Drafts notices that respect each contract's notification time. A person sends them.", kind: "ai" },
          { t: "Approval, then ITSM change", d: "The change approver signs. Only then is the change raised, and people do every switch.", kind: "people" },
        ],
      },
    ],
    reads: [
      { title: "Plant and connections", items: ["DCIM asset register", "EPMS power chain", "BMS and EMS cooling"] },
      { title: "Plans and promises", items: ["Maintenance calendar and bookings", "Tenant contracts and notice periods", "Runbook library"] },
      { title: "Writes, only after approval", items: ["ITSM change record"] },
    ],
    terms: [
      { term: "Single path", plain: "A load left on one feed while the other is out of service.", how: "Every pair on a single path is listed and counted." },
      { term: "Redundancy", plain: "Having a second route or spare, so one failure does not stop service.", how: "Re-checked for the length of the work." },
      { term: "Method of procedure", plain: "The written step-by-step plan for the work, including the rollback.", how: "Assembled from the runbook library and the specific change." },
      { term: "Maintenance window", plain: "The agreed time when planned work may affect service.", how: "Ranked across 14 days, by risk and cost." },
      { term: "Rollback", plain: "How to undo the change safely if something goes wrong.", how: "Prepared and shown before any approval." },
    ],
    day: [
      { when: "09:00", title: "A change is proposed", body: "An engineer proposes taking a feed out of service for ATS maintenance." },
      { when: "09:01", title: "Impact in seconds", body: "D4 traces the power chain. One rack would lose power on a single path, so the verdict is NO-GO as planned." },
      { when: "09:05", title: "Fix the plan", body: "D4 shows what to change first: move the load to the paired side. The rerun comes back GO WITH CONDITIONS." },
      { when: "09:10", title: "Best window", body: "The ranked windows put the quietest slot on day 14. Tenant notice periods are checked against it." },
      { when: "09:20", title: "A person approves", body: "The change approver signs. The ITSM change is raised with the procedure and rollback attached." },
    ],
  },

  /* ───────────── S1 · Knowledge ───────────── */
  S1: {
    kpis: [
      { big: "Reasons", small: "shown with every result" },
      { big: "No match", small: "said out loud, never guessed" },
      { big: "Only yours", small: "results limited to what each person may see" },
    ],
    consoles: ["semantic-search", "advisory-grounding"],
    groups: [
      {
        title: "Find by meaning",
        blurb: "Search that understands “battery getting hot” without the right keyword.",
        items: [
          { t: "Semantic search", d: "Finds runbooks, manuals, standards and past incidents by what they mean, not only by the words they contain.", kind: "engine", term: "Semantic search" },
          { t: "Reason for every result", d: "Each result says why it matched, so an engineer can judge it in a second.", kind: "engine" },
          { t: "No good match", d: "When nothing fits well enough, S1 says so and does not guess.", kind: "engine" },
          { t: "Respects permissions", d: "Search only returns what the person is allowed to see.", kind: "engine" },
        ],
      },
      {
        title: "Keep knowledge current",
        blurb: "Documents become records the whole platform can use.",
        items: [
          { t: "Documents read into records", d: "Manuals, drawings and standards are read in once and indexed, with their source kept.", kind: "engine", term: "Document AI" },
          { t: "Answers with their sources", d: "A written answer always links to the documents it came from.", kind: "ai" },
          { t: "Feeds the other agents", d: "D1 gets the next runbook step from S1. D4 gets the procedure. D3 gets the advisory.", kind: "engine" },
        ],
      },
      {
        title: "Ground in the outside world",
        blurb: "Public advisories for the equipment you actually run.",
        items: [
          { t: "Advisories by make and model", d: "Looks up public advisories for a component's make and model, and sends nothing else.", kind: "ai", term: "Advisory grounding" },
          { t: "Labelled external", d: "Every advisory carries its source link and date, and is marked as coming from outside.", kind: "engine" },
          { t: "Off where it should be", d: "On the enterprise side the web lookup is switched off.", kind: "people" },
        ],
      },
    ],
    reads: [
      { title: "Knowledge", items: ["Runbooks and method statements", "Vendor manuals and drawings", "Standards and decisions"] },
      { title: "History", items: ["Past incidents and their runbooks", "Maintenance records"] },
      { title: "Outside, make and model only", items: ["Public advisories"] },
    ],
    terms: [
      { term: "Semantic search", plain: "Search by meaning: “getting hot” finds “thermal overheating”.", how: "Embeddings and a vector index, with the reason shown." },
      { term: "Runbook", plain: "A written procedure for a known situation.", how: "Matched to the incident, with owner and time limit." },
      { term: "Grounded answer", plain: "An answer that cites where every fact came from.", how: "Every written answer links to its sources." },
      { term: "Advisory", plain: "A maker's public notice about a fault or a fix.", how: "Fetched by make and model only, and labelled external." },
    ],
    day: [
      { when: "03:10", title: "A question", body: "An engineer types “battery getting hot” at the console." },
      { when: "03:10", title: "Ranked, with reasons", body: "S1 returns the battery overheating runbook first, each result showing which words and meanings matched." },
      { when: "03:11", title: "No good match", body: "A second question, about a fault that is not in the library, returns “no good match” instead of a confident guess." },
      { when: "03:12", title: "The advisory", body: "For the UPS make and model, S1 adds a public advisory, labelled external, with its source and date." },
    ],
  },

  /* ───────────── S2 · Graph curator ───────────── */
  S2: {
    kpis: [
      { big: "Proposes", small: "never changes the graph on its own" },
      { big: "Rated", small: "every link checked before review" },
      { big: "1 queue", small: "for every low-confidence link" },
    ],
    consoles: ["facility-knowledge-graph"],
    groups: [
      {
        title: "Keep the graph complete",
        blurb: "A knowledge graph is only useful while it matches the facility.",
        items: [
          { t: "Unmapped tags found", d: "Spots a sensor tag or asset that no node explains yet.", kind: "engine" },
          { t: "New documents placed", d: "Finds where a new drawing or manual belongs in the graph.", kind: "engine" },
          { t: "Link checks", d: "Rates every proposed link on how well the evidence supports it.", kind: "engine", term: "Link confidence" },
        ],
      },
      {
        title: "Keep it honest",
        blurb: "Nothing machine-made goes in without a person.",
        items: [
          { t: "One review queue", d: "Low-confidence links wait in a single queue instead of being trusted silently.", kind: "engine" },
          { t: "A domain expert approves", d: "Every link is confirmed or rejected by a person, and the choice is logged.", kind: "people" },
          { t: "Audit trail", d: "Who approved which link, and when, is kept with the link.", kind: "engine" },
        ],
      },
    ],
    reads: [
      { title: "What it checks", items: ["DCIM tags and asset names", "New documents and drawings", "Existing graph relationships"] },
    ],
    terms: [
      { term: "Knowledge graph", plain: "A connected map of assets, tenants, applications and how they depend on each other.", how: "Kept current through reviewed links." },
      { term: "Link confidence", plain: "How strongly the evidence supports a proposed connection.", how: "Rated before a person ever sees it." },
      { term: "Curation", plain: "Looking after a body of knowledge so it stays accurate.", how: "Machines propose, experts decide." },
    ],
    day: [
      { when: "Daily", title: "Something new appears", body: "A sensor tag shows up that no node explains, and a new drawing arrives for Hall 2." },
      { when: "Same run", title: "Links proposed and rated", body: "S2 proposes where each belongs and rates how well the evidence supports it." },
      { when: "Review", title: "A person decides", body: "A domain expert works down the queue, starting with the weakest links. Each choice is logged." },
      { when: "After", title: "The graph grows", body: "Only approved links are added, so every other agent keeps working from a graph it can trust." },
    ],
  },
};

export const findAgentExtras = (code: string) => AGENT_EXTRAS[code];
