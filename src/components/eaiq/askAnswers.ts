/**
 * The questions on the home page, their answers, and the drill-down behind
 * every answer.
 *
 *   Level 1  the answer           headline + findings
 *   Level 2  a finding's detail   click any highlighted item
 *   Level 3  a related item       click an item inside a detail
 *   Level 4  the full demo        deep link, pre-selected on that item
 *
 * Everything is computed from the same reference data as the demos, so the
 * numbers here always match what the demo shows.
 */
import { EDGES, NODES, blastRadius } from "@/lib/eaiq/graph";
import { AIR_LIMIT_KW, ASSETS, HALL_SLOTS, POWER_HEADROOM_MW, UPS_MODULE_MW, drift } from "./demos/dc";
import { APPS, COMP, LINKS, MEASURES, THRESH, score7R } from "./demos/ent";

export type Tone = "red" | "amber" | "green" | "info";
export interface Ref { id: string; label: string }
export interface Line { tone: Tone; text: string; refs?: Ref[] }
export interface Fact { k: string; v: string }
export interface Detail {
  title: string;
  kicker: string;
  facts: Fact[];
  related?: { title: string; refs: Ref[] };
  href: string;
  cta: string;
}
export interface Answer {
  headline: string;
  lines: Line[];
  how: string[];
  href: string;
  cta: string;
  /** Detail for a clicked item. Returns null for an unknown id. */
  detail: (id: string) => Detail | null;
}
export interface Question {
  q: string;
  /** Facility (dc) or IT estate (ent). */
  pack: "dc" | "ent";
  /** Words in a typed question that select this answer; most hits wins. */
  keys: string[];
  build: () => Answer;
}

const join = (xs: string[], none = "None") => (xs.length ? xs.join(", ") : none);
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/* ───────────── facility power chain (Q1, Q5) ───────────── */

const nodeLabel = (id: string) => NODES.find((n) => n.id === id)!.label;
const SWITCHABLE = ["fa", "fb", "u1", "u2", "pa", "pb"];

function graphAnswerDetail(root: string) {
  const { status } = blastRadius(root);
  const rootLabel = nodeLabel(root);
  return (id: string): Detail | null => {
    const n = NODES.find((x) => x.id === id);
    if (!n) return null;
    const fedBy = EDGES.filter(([, b]) => b === id).map(([a]) => a);
    const feeds = EDGES.filter(([a]) => a === id).map(([, b]) => b);
    const st = status[id];
    const facts: Fact[] = [
      { k: "Type", v: n.kind },
      {
        k: `If ${rootLabel} goes down`,
        v: st === "lost" ? "Loses power" : st === "degraded" ? "Stays powered, but no longer redundant" : st === "root" ? "Is the asset taken out" : "Unaffected",
      },
      { k: "Fed by", v: join(fedBy.map(nodeLabel), "The utility grid") },
      { k: "Feeds", v: join(feeds.map(nodeLabel), "Nothing downstream") },
    ];
    if (n.kind === "Tenant") facts.push({ k: "SLA clock (synthetic)", v: n.id === "ta" ? "42 min to threshold" : "118 min to threshold" });
    const neighbours = [...fedBy, ...feeds].map((x) => ({ id: x, label: nodeLabel(x) }));
    return {
      title: n.label,
      kicker: n.kind,
      facts,
      related: neighbours.length ? { title: "Connected to", refs: neighbours } : undefined,
      href: SWITCHABLE.includes(id) ? `/data-center/change-switchover/demo?asset=${id}` : "/platform#graph",
      cta: SWITCHABLE.includes(id) ? `Plan a switchover for ${n.label}` : "See it on the live graph",
    };
  };
}

function graphAnswer(root: string, headline: (n: number) => string, href: string, cta: string, how: string[]): Answer {
  const { status, affected } = blastRadius(root);
  const refs = (s: "lost" | "degraded") => affected.filter((n) => status[n.id] === s).map((n) => ({ id: n.id, label: n.label }));
  return {
    headline: headline(affected.length),
    lines: [
      { tone: "red", text: "Lose power:", refs: refs("lost") },
      { tone: "amber", text: "Stay powered but lose redundancy:", refs: refs("degraded") },
    ],
    how,
    href,
    cta,
    detail: graphAnswerDetail(root),
  };
}

/* ───────────── risk (Q2) ───────────── */

function assetScore(a: (typeof ASSETS)[number]) {
  const d = drift(a.data);
  if (d === null) return null;
  const score = Math.min(100, Math.round(d * 3));
  return { d, score, actBy: Math.max(3, Math.round(45 - score * 0.45)), replaceBy: Math.max(14, Math.round(180 - score * 1.6)) };
}

/* ───────────── enterprise helpers (Q3, Q7, Q8, Q9) ───────────── */

const comp = (id: string) => COMP.find((c) => c.id === id)!;
const appById = (id: string) => APPS.find((a) => a.id === id)!;

function bestPaths(a: (typeof APPS)[number]) {
  return Object.entries(score7R(a)).sort((x, y) => y[1] - x[1]);
}

function appDetail(id: string): Detail | null {
  const a = APPS.find((x) => x.id === id);
  if (!a) return null;
  const [best, second] = bestPaths(a);
  const failed = a.togaf.filter((t) => !t.ok);
  const dependents = APPS.filter((x) => x.deps.includes(a.id));
  const refs = [...a.deps.map((d) => ({ id: d, label: `${appById(d).name} (depends on)` })), ...dependents.map((d) => ({ id: d.id, label: `${d.name} (depends on it)` }))];
  return {
    title: a.name,
    kicker: "Application",
    facts: [
      { k: "Stack", v: a.stack },
      { k: "Hosting", v: a.hosting },
      { k: "Business value · tech fit", v: `${a.value} · ${a.fit}` },
      { k: "Risk · debt", v: `${a.risk} · ${a.debt}` },
      { k: "Recommended 7R path", v: `${best[0]} (runner-up: ${second[0]})` },
      { k: "TOGAF", v: failed.length ? failed.map((t) => `${t.domain}: ${t.why}`).join(" · ") : "Passes all four checks" },
    ],
    related: refs.length ? { title: "Dependencies", refs } : undefined,
    href: `/enterprise/portfolio-architecture/demo?app=${a.id}`,
    cta: `Open ${a.name} in the 7R portfolio`,
  };
}

function componentDetail(id: string, headline?: string): Detail | null {
  const c = COMP.find((x) => x.id === id);
  if (!c) return null;
  const out = LINKS.filter((l) => l.from === id);
  const inn = LINKS.filter((l) => l.to === id);
  const fmt = (l: (typeof LINKS)[number], other: string) => `${comp(other).label} (${Math.round(l.conf * 100)}%${l.conf < THRESH ? ", unverified" : ""})`;
  const nb = [...out.map((l) => l.to), ...inn.map((l) => l.from)];
  return {
    title: c.label,
    kicker: "Component",
    facts: [
      ...(headline ? [{ k: "In this answer", v: headline }] : []),
      { k: "Calls", v: join(out.map((l) => fmt(l, l.to)), "Nothing") },
      { k: "Called by", v: join(inn.map((l) => fmt(l, l.from)), "Nothing") },
    ],
    related: nb.length ? { title: "Connected to", refs: [...new Set(nb)].map((x) => ({ id: x, label: comp(x).label })) } : undefined,
    href: `/enterprise/code-dependency/demo?component=${id}`,
    cta: `Open ${c.label} in the dependency map`,
  };
}

/* ───────────── the questions ───────────── */

const RAW: Question[] = [
  {
    q: "What depends on UPS-1?",
    pack: "dc",
    keys: ["depend", "ups"],
    build: () =>
      graphAnswer("u1", (n) => `${n} components are affected if UPS-1 goes down.`, "/platform#graph", "Try it on the live graph", [
        "Queried the facility knowledge graph",
        "Engine computed the blast radius",
      ]),
  },
  {
    q: "Battery getting hot",
    pack: "dc",
    keys: ["battery", "hot", "heat", "temperature"],
    build: () => {
      const b = ASSETS.find((a) => a.id === "b07")!;
      const s = assetScore(b)!;
      return {
        headline: `${b.name} is drifting. Act within ${s.actBy} days.`,
        lines: [
          { tone: "red", text: `Cell temperature is up ${Math.round(s.d)}% across ${b.data.length} readings, with no alarm yet:`, refs: [{ id: "b07", label: b.name }] },
          { tone: "info", text: "Matching runbook, with the reason it matched:", refs: [{ id: "doc", label: "Battery string overheating" }] },
        ],
        how: ["Risk agent scored the drift", "Knowledge agent found the runbook"],
        href: "/data-center/risk/demo",
        cta: "See the watchlist",
        detail: (id) => {
          if (id === "doc") {
            return {
              title: "Battery string overheating",
              kicker: "Runbook",
              facts: [
                { k: "Why it matched", v: "battery, temperature ≈ hot, thermal" },
                { k: "What it says", v: "Isolate the string, ventilate, verify cooling" },
                { k: "Match strength", v: "Highest of the 5 data-center runbooks searched" },
              ],
              related: { title: "About", refs: [{ id: "b07", label: b.name }] },
              href: "/platform/knowledge/demo?q=Battery%20getting%20hot",
              cta: "Search the knowledge base",
            };
          }
          const a = ASSETS.find((x) => x.id === id);
          if (!a) return null;
          const sc = assetScore(a);
          const others = ASSETS.filter((x) => x.id !== id).map((x) => ({ id: x.id, label: x.name }));
          return {
            title: a.name,
            kicker: "Asset",
            facts: sc
              ? [
                  { k: "Signal", v: a.metric },
                  { k: "Drift score", v: `${sc.score} of 100 (${Math.round(sc.d)}% up across ${a.data.length} readings)` },
                  { k: "Act by", v: `${sc.actBy} days` },
                  { k: "Replace by", v: `${sc.replaceBy} days` },
                ]
              : [
                  { k: "Signal", v: a.metric },
                  { k: "Status", v: `Held back: only ${a.data.length} readings, too thin to score` },
                ],
            related: { title: id === "b07" ? "Also on the watchlist" : "Other assets", refs: id === "b07" ? [{ id: "doc", label: "Runbook: Battery string overheating" }, ...others] : others },
            href: `/data-center/risk/demo?asset=${a.id}`,
            cta: `Open ${a.name} on the watchlist`,
          };
        },
      };
    },
  },
  {
    q: "Which change caused this incident?",
    pack: "ent",
    keys: ["change", "incident", "caused", "cause"],
    build: () => {
      const services: Ref[] = ["web", "gw", "bil"].map((id) => ({ id, label: comp(id).label }));
      return {
        headline: "Most likely: release 2026.11.3 on Orders.",
        lines: [
          { tone: "red", text: "Deployed 14 minutes before the latency alert; nothing else changed in that window:", refs: [{ id: "rel", label: "Release 2026.11.3" }] },
          { tone: "amber", text: "Blast radius:", refs: services },
          { tone: "info", text: "A rollback is proposed. It waits for the on-call engineer" },
        ],
        how: ["Pipeline engine traced the change", "Dependency graph sized the impact"],
        href: "/enterprise/pipeline-support/demo",
        cta: "See the production-support flow",
        detail: (id) => {
          if (id === "rel") {
            return {
              title: "Release 2026.11.3",
              kicker: "Change",
              facts: [
                { k: "Service", v: "Orders" },
                { k: "Timing", v: "Deployed 14 minutes before the alert" },
                { k: "Evidence", v: "Latency started within 2 minutes of the deploy · no infrastructure change in the window · the previous release did not show the pattern" },
                { k: "Proposed action", v: "Roll back to 2026.11.2. Needs the on-call engineer's approval" },
              ],
              related: { title: "Blast radius", refs: services },
              href: "/enterprise/pipeline-support/demo",
              cta: "Open the production-support flow",
            };
          }
          return componentDetail(id, "Inside this incident's blast radius");
        },
      };
    },
  },
  {
    q: "Stranded capacity",
    pack: "dc",
    keys: ["stranded", "capacity", "headroom"],
    build: () => {
      const powered = Math.floor((POWER_HEADROOM_MW * 1000) / AIR_LIMIT_KW);
      const stranded = HALL_SLOTS - powered;
      const needMw = (stranded * AIR_LIMIT_KW) / 1000;
      const modules = Math.ceil(needMw / UPS_MODULE_MW);
      const fillMw = ((HALL_SLOTS * AIR_LIMIT_KW) / 1000).toFixed(1);
      const R = (id: string, label: string): Ref => ({ id, label });
      return {
        headline: `${stranded} of ${HALL_SLOTS} rack slots are stranded.`,
        lines: [
          { tone: "amber", text: `${POWER_HEADROOM_MW} MW of headroom powers only ${powered} racks at ${AIR_LIMIT_KW} kW each:`, refs: [R("power", "Power headroom")] },
          { tone: "red", text: `The other ${stranded} slots sit empty until power is added:`, refs: [R("slots", "Stranded slots")] },
          { tone: "info", text: "Next step: one more UPS module, then re-run the fit check:", refs: [R("ups", "UPS module")] },
        ],
        how: ["Capacity engine checked power, cooling and space", "Compared against the reference hall"],
        href: "/data-center/capacity-twin/demo",
        cta: "Run your own fit check",
        detail: (id) => {
          const rel = (...r: Ref[]) => ({ title: "Related", refs: r });
          if (id === "power")
            return {
              title: "Power headroom", kicker: "Constraint",
              facts: [
                { k: "Headroom", v: `${POWER_HEADROOM_MW} MW` },
                { k: "Air-cooled limit", v: `${AIR_LIMIT_KW} kW per rack` },
                { k: "Racks it can power", v: String(powered) },
              ],
              related: rel(R("slots", "Stranded slots"), R("ups", "UPS module")),
              href: "/data-center/capacity-twin/demo", cta: "Open the capacity planner",
            };
          if (id === "slots")
            return {
              title: "Stranded slots", kicker: "Finding",
              facts: [
                { k: "Slots in the hall", v: String(HALL_SLOTS) },
                { k: "Slots that can be powered", v: String(powered) },
                { k: "Stranded", v: `${stranded} slots, which would need ${needMw.toFixed(2)} MW more at ${AIR_LIMIT_KW} kW` },
              ],
              related: rel(R("power", "Power headroom"), R("ups", "UPS module")),
              href: `/data-center/capacity-twin/demo?mw=${fillMw}&kw=${AIR_LIMIT_KW}`, cta: `Run the fit check to fill the hall (${fillMw} MW)`,
            };
          if (id === "ups")
            return {
              title: "UPS module", kicker: "Upgrade step",
              facts: [
                { k: "Adds", v: `${UPS_MODULE_MW} MW, about ${Math.floor((UPS_MODULE_MW * 1000) / AIR_LIMIT_KW)} racks` },
                { k: "To fill the hall", v: plural(modules, "module") },
                { k: "Outage impact", v: "A planned switchover on the paired UPS (see the switchover planner)" },
              ],
              related: rel(R("slots", "Stranded slots"), R("power", "Power headroom")),
              href: `/data-center/capacity-twin/demo?mw=${(POWER_HEADROOM_MW + UPS_MODULE_MW).toFixed(1)}&kw=${AIR_LIMIT_KW}`, cta: "Re-run the fit check with one more module",
            };
          return null;
        },
      };
    },
  },
  {
    q: "Feed A to Feed B",
    pack: "dc",
    keys: ["feed", "switch"],
    build: () => {
      const a = graphAnswer("fa", () => "NO-GO: Rack R12 would lose power.", "/data-center/change-switchover/demo?asset=fa", "Plan the switchover", [
        "Switchover engine set the verdict",
        "Same input always gives the same answer",
      ]);
      a.lines[0] = { ...a.lines[0], text: "Lost:" };
      a.lines[1] = { ...a.lines[1], text: "Degraded:" };
      a.lines.push({ tone: "info", text: "Simulated only. Nothing runs on the facility" });
      return a;
    },
  },
  {
    q: "What should we fix first?",
    pack: "ent",
    keys: ["fix", "first", "priorit", "optimi"],
    build: () => {
      const ranked = MEASURES.map((m) => ({ ...m, ratio: ((100 - m.score) * m.weight) / m.effort })).sort((a, b) => b.ratio - a.ratio);
      const top = ranked.slice(0, 3);
      return {
        headline: `Start with “${top[0].name}”.`,
        lines: top.map((m, i) => ({
          tone: (i === 0 ? "red" : i === 1 ? "amber" : "info") as Tone,
          text: `${i + 1}. ${m.area} · value over effort ${Math.round(m.ratio)}:`,
          refs: [{ id: m.name, label: m.name }],
        })),
        how: ["Scan engine scored 12 measures", "Ranked by value over effort"],
        href: "/enterprise/estate-scan/demo",
        cta: "See the scorecard",
        detail: (id) => {
          const m = ranked.find((x) => x.name === id);
          if (!m) return null;
          const siblings = ranked.filter((x) => x.area === m.area && x.name !== m.name).map((x) => ({ id: x.name, label: x.name }));
          return {
            title: m.name,
            kicker: `Scorecard · ${m.area}`,
            facts: [
              { k: "Score", v: `${m.score} of 100` },
              { k: "Weight · effort", v: `${m.weight} · ${m.effort} of 5` },
              { k: "Value", v: `${(100 - m.score) * m.weight} (gap to 100 × weight)` },
              { k: "Value over effort", v: String(Math.round(m.ratio)) },
              { k: "Rank", v: `${ranked.indexOf(m) + 1} of ${ranked.length}` },
            ],
            related: siblings.length ? { title: `Other ${m.area} measures`, refs: siblings } : undefined,
            href: "/enterprise/estate-scan/demo",
            cta: "Open the scorecard",
          };
        },
      };
    },
  },
  {
    q: "Which applications should we modernize?",
    pack: "ent",
    keys: ["application", "apps", "modernize", "modernise", "retire", "legacy", "7r", "portfolio"],
    build: () => {
      const rows = APPS.map((a) => ({ a, path: bestPaths(a)[0][0], urgency: a.risk + a.debt, failed: a.togaf.filter((t) => !t.ok).length })).sort((x, y) => y.urgency - x.urgency);
      return {
        headline: `${rows[0].path} ${rows[0].a.name} first.`,
        lines: rows.slice(0, 3).map((r, i) => ({
          tone: (i === 0 ? "red" : i === 1 ? "amber" : "info") as Tone,
          text: `${r.path.toLowerCase()} · ${plural(r.failed, "TOGAF issue")}:`,
          refs: [{ id: r.a.id, label: r.a.name }],
        })),
        how: ["7R engine scored fit, cost, risk and debt", "TOGAF rules checked each stack"],
        href: "/enterprise/portfolio-architecture/demo",
        cta: "Open the 7R portfolio",
        detail: appDetail,
      };
    },
  },
  {
    q: "What breaks if we change Inventory?",
    pack: "ent",
    keys: ["inventory", "breaks", "break", "dependenc"],
    build: () => {
      const reach = (links: typeof LINKS) => {
        const out = new Set<string>();
        const stack = ["inv"];
        while (stack.length) {
          const cur = stack.pop()!;
          for (const l of links) if (l.to === cur && !out.has(l.from)) { out.add(l.from); stack.push(l.from); }
        }
        return out;
      };
      const verified = reach(LINKS.filter((l) => l.conf >= THRESH));
      const maybe = [...reach(LINKS)].filter((x) => !verified.has(x));
      const lowLinks = LINKS.filter((l) => l.conf < THRESH);
      const ref = (id: string): Ref => ({ id, label: comp(id).label });
      const lines: Line[] = [{ tone: "red", text: "Verified:", refs: [...verified].map(ref) }];
      if (maybe.length) lines.push({ tone: "amber", text: "Possibly also, once low-confidence links are reviewed:", refs: maybe.map(ref) });
      lines.push({ tone: "info", text: `${plural(lowLinks.length, "low-confidence link")} wait for an architect to confirm:`, refs: [{ id: "queue", label: "Review queue" }] });
      return {
        headline: `${verified.size} services depend on Inventory.`,
        lines,
        how: ["Dependency engine traced calls and data flows", "Every link carries a confidence rating"],
        href: "/enterprise/code-dependency/demo?component=inv",
        cta: "Explore the dependency map",
        detail: (id) => {
          if (id === "queue") {
            return {
              title: "Review queue", kicker: "S2 Graph curator",
              facts: lowLinks.map((l) => ({ k: `${comp(l.from).label} → ${comp(l.to).label}`, v: `${Math.round(l.conf * 100)}% confidence, unverified` })),
              related: { title: "Components involved", refs: [...new Set(lowLinks.flatMap((l) => [l.from, l.to]))].map(ref) },
              href: "/enterprise/code-dependency/demo?component=inv", cta: "Review the links in the demo",
            };
          }
          return componentDetail(id, verified.has(id) ? "Verified: depends on Inventory" : maybe.includes(id) ? "Possible: waits on a low-confidence link" : "Not in the impact set");
        },
      };
    },
  },
  {
    q: "Where are our compliance gaps?",
    pack: "ent",
    keys: ["compliance", "gap", "togaf", "audit", "policy", "dpdpa", "iso", "control"],
    build: () => {
      const domains = ["Business", "Data", "Application", "Technology"];
      const failing = APPS.filter((a) => a.togaf.some((t) => !t.ok));
      const byDomain = domains
        .map((d) => ({ d, apps: APPS.filter((a) => a.togaf.some((t) => t.domain === d && !t.ok)) }))
        .filter((x) => x.apps.length)
        .sort((x, y) => y.apps.length - x.apps.length);
      const reasons = (d: string) => [...new Set(APPS.flatMap((a) => a.togaf.filter((t) => t.domain === d && !t.ok).map((t) => t.why)))];
      return {
        headline: `${failing.length} of ${APPS.length} applications fail at least one TOGAF check.`,
        lines: [
          ...byDomain.map((x, i) => ({
            tone: (i === 0 ? "red" : i === 1 ? "amber" : "info") as Tone,
            text: `${x.d}: ${plural(x.apps.length, "application")}. Most common: ${reasons(x.d)[0]}.`,
            refs: [{ id: `dom:${x.d}`, label: `${x.d} gaps` }],
          })),
          { tone: "info" as Tone, text: "An architect approves or excepts every failure. The rule it broke is always named" },
        ],
        how: ["TOGAF rule checks across business, data, application and technology", "Every failure names the rule it broke"],
        href: "/enterprise/portfolio-architecture/demo",
        cta: "Open the portfolio and its TOGAF checks",
        detail: (id) => {
          if (id.startsWith("dom:")) {
            const d = id.slice(4);
            const apps = APPS.filter((a) => a.togaf.some((t) => t.domain === d && !t.ok));
            return {
              title: `${d} gaps`, kicker: "TOGAF domain",
              facts: [
                { k: "Applications failing", v: join(apps.map((a) => a.name)) },
                { k: "What failed", v: join(reasons(d)) },
                { k: "Who decides", v: "The architect approves a path or an exception for each" },
              ],
              related: { title: "Applications", refs: apps.map((a) => ({ id: a.id, label: a.name })) },
              href: "/enterprise/portfolio-architecture/demo", cta: "Open the portfolio",
            };
          }
          return appDetail(id);
        },
      };
    },
  },
];

// Facility questions first, then IT-estate ones (stable sort keeps the order within each).
export const QUESTIONS: Question[] = [...RAW].sort((a, b) => (a.pack === b.pack ? 0 : a.pack === "dc" ? -1 : 1));
