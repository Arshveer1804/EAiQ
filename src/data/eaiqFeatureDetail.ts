/**
 * What the flagship Data Center Suite features, taken from the
 * Command View and the Digital Twin and Capacity Planner.
 * Keyed by the feature slug in eaiqFeatures.ts.
 */

export const ROLES = ["CEO / COO", "Head of DC Operations", "Account Manager", "CISO / Compliance", "Site Manager"] as const;
export type Role = (typeof ROLES)[number];

export interface FeatureDetail {
  title: string;
  oneLine: string;
  /** Key of the working console in components/eaiq/features/consoles.tsx. */
  console: string;
  engine: { t: string; d: string; ai: boolean }[];
  auto: string[];
  people: string;
  outputs: { name: string; shows: string }[];
  drill?: string[];
}


export const FEATURE_DETAIL: Record<string, FeatureDetail> = {
  "ceo-command-view": {
    title: "Command View",
    oneLine: "One screen that tells each person what is at risk, what it could cost, and what to do next.",
    console: "command-view",
    engine: [
      { t: "Adding up", d: "Turns hundreds of readings into a few boxes, and puts the most urgent first.", ai: false },
      { t: "Money maths", d: "Turns a risk into rupees using the contract.", ai: false },
      { t: "Forecasts", d: "When a hall will be full, and which equipment may fail, from the prediction engine.", ai: false },
      { t: "Explaining", d: "Answers “Why is Site B red?” in plain words, with links to the proof.", ai: true },
      { t: "Daily summary", d: "A short note for each role, written only from the real numbers.", ai: true },
    ],
    auto: [
      "Updates the boxes as new data arrives",
      "Opens a suggested ticket when something turns red, if the client wants it",
      "Starts the reporting clock for a security incident",
      "Sends the daily summary to each role",
      "Flags missing data",
      "Reminds people if a red box is ignored",
    ],
    people: "Touching equipment and approving anything. EAiQ suggests and records; people decide.",
    outputs: [
      { name: "Dashboard", shows: "5 to 8 tiles per role, coloured by status, each drilling to evidence" },
      { name: "Recommendations", shows: "“Move maintenance to Thursday”, “add cooling to hall 3”, each with its reason" },
      { name: "Predictive alerts", shows: "“UPS-2 battery string likely to fail in ~3 weeks”; “hall 3 full in 140 days”" },
      { name: "Simulations", shows: "The result of a what-if from the Digital Twin, shown as a tile" },
      { name: "Executive insights", shows: "Top 3 risks, ₹ exposure, trend vs last week" },
      { name: "Reports", shows: "Scheduled PDF and email, board pack, audit extract" },
      { name: "Copilot", shows: "Ask in plain English; the answer comes with its sources" },
      { name: "Workflows", shows: "Red tile → recommended ticket → acknowledgement → record" },
    ],
    drill: ["Tile", "Site", "System (power / cooling)", "Asset", "Alarms, rule fired, data time, tenants affected"],
  },

  "digital-twin-and-capacity-planner": {
    title: "Digital Twin and Capacity Planner",
    oneLine: "A live copy of the data centre in software. It shows what is there and what is left, and lets you test “what if” safely.",
    console: "capacity-planner",
    engine: [
      { t: "Capacity maths", d: "How much space, power and cooling is left after allowing for backup.", ai: false },
      { t: "Failure test", d: "Remove a part in the model and see what loses power.", ai: false },
      { t: "Backup check", d: "Can the site survive one or two failures? Engineers call this N-1 and N-2.", ai: false },
      { t: "Best spot finder", d: "Checks every rack and ranks the ones that pass all four checks.", ai: false },
      { t: "Power budgets", d: "Sets each rack's budget from real measured peaks instead of label ratings, which frees stranded power safely.", ai: false },
      { t: "Reservations", d: "Holds space, power and ports for signed customers and releases them if the deal falls through.", ai: false },
      { t: "Separate forecasts", d: "Power, cooling and space each get their own days to full, and the planner shows which one runs out first.", ai: false },
      { t: "Growth scenarios", d: "Tests “what if density doubles” or “what if this customer ramps up over 18 months” before signing.", ai: false },
      { t: "Explaining", d: "“Why was rack A12 rejected?” answered in plain words.", ai: true },
    ],
    auto: [
      "Recalculates capacity when load changes",
      "Warns when a hall is getting full",
      "Tests every planned maintenance automatically",
      "Suggests the best rack for a new order",
      "Flags racks that lose their backup",
    ],
    people: "Approving placements and maintenance, and moving any equipment.",
    outputs: [
      { name: "Dashboard", shows: "Capacity by site, hall and resource; floor heat map; racks near limit" },
      { name: "Recommendations", shows: "Ranked racks for a new deployment, with reasons" },
      { name: "Predictive alerts", shows: "“Hall 3 full in ~140 days”; “cabinet C04 will exceed budget next month”" },
      { name: "Simulations", shows: "Failure, maintenance and growth what-ifs with affected racks and tenants" },
      { name: "Executive insights", shows: "Days to full, stranded kW and ₹, build-or-buy timing" },
      { name: "Reports", shows: "Capacity report, what-if report, quote pack" },
      { name: "Copilot", shows: "“Where can I put 40 kW of GPU racks?”" },
      { name: "Workflows", shows: "Request → placement → approval → change ticket → twin updated" },
      { name: "Capacity plan timeline", shows: "When each hall fills, which resource runs out first, and when to order more" },
      { name: "Reservation register", shows: "Space and power held for signed customers, with release dates" },
    ],
  },
  "predictive-maintenance": {
    title: "Proactive Monitoring and Predictive Maintenance",
    oneLine: "It finds the equipment that is quietly getting weaker, shows which customers and how many rupees depend on it, and helps fix it at the right time, before it fails.",
    console: "predictive-maintenance",
    engine: [
      { t: "Rules", d: "Known failure patterns from day one: battery cell spread, slow transfer switches, generator start time, chiller drift, hot joints.", ai: false },
      { t: "Spot the unusual", d: "Flags odd readings at a new site with no history needed, and with clearer trend, season and spike explanations once history builds.", ai: false },
      { t: "Allow for weather and load", d: "Stops a hot afternoon looking like a fault.", ai: false },
      { t: "Predict when a limit is crossed", d: "Days until failure with a 95% range.", ai: false },
      { t: "Rank", d: "Risk × customers × ₹ × part lead time, from the knowledge graph.", ai: false },
      { t: "Explain", d: "“Cell 14 weakening, 85% sure, 3–5 weeks, ₹38 lakh exposed” — written from computed facts only.", ai: true },
      { t: "Learn", d: "Right / wrong feedback from engineers tunes thresholds and models every night.", ai: false },
    ],
    auto: [
      "Scores every asset's health continuously",
      "Raises ranked warnings with proof",
      "Checks spare part lead times and says “order now”",
      "Drafts the work order with steps from the manual",
      "Proposes a window outside customer blackout dates",
      "Escalates ignored warnings",
      "Tightens rules before summer and monsoon",
      "Starts the reporting clock if a failure hits customers",
      "Retrains models every night",
    ],
    people: "Approving and doing the work. EAiQ recommends, ranks and records.",
    outputs: [
      { name: "Health dashboard", shows: "Every asset at every site, red/amber/green, with trend" },
      { name: "Predictive alerts", shows: "What, how sure, how soon, ₹ at risk, customers affected" },
      { name: "Recommendations", shows: "Fix now or later, parts to order, best window, and how to extend asset life" },
      { name: "Executive insight", shows: "₹ at risk from weak assets; penalties avoided this quarter" },
      { name: "Season readiness report", shows: "Assets to fix before summer or monsoon" },
      { name: "Reports", shows: "Monthly maintenance report, audit pack, customer reliability report" },
      { name: "Copilot", shows: "“Why is UPS-2 amber?”, “What does alarm E42 mean?”" },
      { name: "Workflow", shows: "Warning → order part → work order → fix → right or wrong?" },
    ],
    drill: ["Warning", "Order part", "Work order", "Fix", "Right or wrong?"],
  },

  "facility-knowledge-graph": {
    title: "Facility Knowledge Graph",
    oneLine: "A live map of how everything in the data centre is connected, and who and how much money depends on each connection.",
    console: "knowledge-graph",
    engine: [
      { t: "Walk the map", d: "Exact answers to “what does this feed?” and “what feeds this?” with GQL on Spanner Graph.", ai: false },
      { t: "Match names", d: "“AHU-03” = “Air Handler 3” = “AH3” across all systems; a person approves each match.", ai: true },
      { t: "Read drawings", d: "Draft links from as-built drawings and manuals.", ai: true },
      { t: "Check the model", d: "Shape rules catch impossible or missing links.", ai: false },
      { t: "Usable capacity", d: "Space, power, cooling, backup and maintenance together — not just empty space.", ai: false },
      { t: "Recovery check", d: "Can the other site really take the load?", ai: false },
      { t: "Answer in plain English", d: "Answers built from the map, with the links used shown.", ai: true },
      { t: "Check AI before acting", d: "Recommendations from other features are checked against the graph rules first.", ai: false },
    ],
    auto: [
      "Detects new or changed equipment and proposes links",
      "Flags stale links after each change",
      "Blocks a change whose impact breaks a customer's required backup level",
      "Runs nightly recovery checks",
      "Answers impact questions for the other features instantly",
    ],
    people: "Approving new links and definitions.",
    outputs: [
      { name: "Graph explorer", shows: "Click anything to see what feeds it and what it feeds, with ₹ at stake" },
      { name: "Impact report", shows: "Effect of a failure or maintenance job, down to customers and applications" },
      { name: "Change go / no-go", shows: "Block or allow based on customers' required backup level" },
      { name: "Recovery check", shows: "Whether the backup site can really take the load" },
      { name: "Usable capacity map", shows: "Usable vs empty space" },
      { name: "Due-diligence pack", shows: "A customer's independent power and cooling paths, with proof" },
      { name: "Proof view", shows: "For any number: meter, calibration, method, time, owner and approval status" },
      { name: "Data quality scorecard", shows: "Mapped, stale, missing and conflicting links by site" },
      { name: "Copilot", shows: "“Which racks lose power if PDU-3B trips?”" },
    ],
  },
};

export function findFeatureDetail(slug: string): FeatureDetail | undefined {
  return FEATURE_DETAIL[slug];
}
