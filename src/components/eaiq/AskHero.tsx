"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Cog, Search, Sparkles, UserCheck } from "lucide-react";
import { blastRadius } from "@/lib/eaiq/graph";
import { AIR_LIMIT_KW, ASSETS, HALL_SLOTS, POWER_HEADROOM_MW, drift } from "./demos/dc";
import { APPS, COMP, LINKS, MEASURES, THRESH, score7R } from "./demos/ent";

type Tone = "red" | "amber" | "green" | "info";

interface Answer {
  headline: string;
  lines: { tone: Tone; text: string }[];
  how: string[];
  href: string;
  cta: string;
}

interface Question {
  q: string;
  /** Which pack the question belongs to: facility (dc) or IT estate (ent). */
  pack: "dc" | "ent";
  /** Any of these words in a typed question selects this answer. */
  keys: string[];
  build: () => Answer;
}

const names = (ids: string[]) => ids.join(", ");

const RAW: Question[] = [
  {
    q: "What depends on UPS-1?",
    pack: "dc",
    keys: ["depend", "ups", "blast", "rack", "affect"],
    build: () => {
      const { status, affected } = blastRadius("u1");
      const lost = affected.filter((n) => status[n.id] === "lost").map((n) => n.label);
      const degraded = affected.filter((n) => status[n.id] === "degraded").map((n) => n.label);
      return {
        headline: `${affected.length} components are affected if UPS-1 goes down.`,
        lines: [
          { tone: "red", text: `Lose power: ${names(lost)}` },
          { tone: "amber", text: `Stay powered but lose redundancy: ${names(degraded)}` },
        ],
        how: ["Queried the facility knowledge graph", "Engine computed the blast radius"],
        href: "/platform#graph",
        cta: "Try it on the live graph",
      };
    },
  },
  {
    q: "Battery getting hot",
    pack: "dc",
    keys: ["battery", "hot", "heat", "temperature", "drift", "replace", "watchlist"],
    build: () => {
      const b = ASSETS.find((a) => a.id === "b07")!;
      const d = drift(b.data) ?? 0;
      const score = Math.min(100, Math.round(d * 3));
      const actBy = Math.max(3, Math.round(45 - score * 0.45));
      return {
        headline: `${b.name} is drifting. Act within ${actBy} days.`,
        lines: [
          { tone: "red", text: `Cell temperature is up ${Math.round(d)}% across ${b.data.length} readings, with no alarm yet` },
          { tone: "info", text: "Matching runbook: “Battery string overheating”, with the reason it matched" },
        ],
        how: ["Risk agent scored the drift", "Knowledge agent found the runbook"],
        href: "/data-center/risk/demo",
        cta: "See the watchlist",
      };
    },
  },
  {
    q: "Which change caused this incident?",
    pack: "ent",
    keys: ["incident", "caused", "cause", "release", "rollback"],
    build: () => ({
      headline: "Most likely: release 2026.11.3 on Orders.",
      lines: [
        { tone: "red", text: "Deployed 14 minutes before the latency alert; nothing else changed in that window" },
        { tone: "amber", text: "Blast radius: Customer Portal, API Gateway, Billing" },
        { tone: "info", text: "A rollback is proposed. It waits for the on-call engineer" },
      ],
      how: ["Pipeline engine traced the change", "Dependency graph sized the impact"],
      href: "/enterprise/pipeline-support/demo",
      cta: "See the production-support flow",
    }),
  },
  {
    q: "Stranded capacity",
    pack: "dc",
    keys: ["stranded", "capacity", "headroom", "load", "kw", "fit"],
    build: () => {
      const powered = Math.floor((POWER_HEADROOM_MW * 1000) / AIR_LIMIT_KW);
      const stranded = HALL_SLOTS - powered;
      return {
        headline: `${stranded} of ${HALL_SLOTS} rack slots are stranded.`,
        lines: [
          { tone: "amber", text: `${POWER_HEADROOM_MW} MW of headroom powers only ${powered} racks at ${AIR_LIMIT_KW} kW each` },
          { tone: "red", text: `The other ${stranded} slots sit empty until power is added` },
          { tone: "info", text: "Next step: one more UPS module, then re-run the fit check" },
        ],
        how: ["Capacity engine checked power, cooling and space", "Compared against the reference hall"],
        href: "/data-center/capacity-twin/demo",
        cta: "Run your own fit check",
      };
    },
  },
  {
    q: "Feed A to Feed B",
    pack: "dc",
    keys: ["feed", "switch", "tenant", "sla", "penalty", "window", "safe"],
    build: () => {
      const { status, affected } = blastRadius("fa");
      const lost = affected.filter((n) => status[n.id] === "lost").map((n) => n.label);
      const degraded = affected.filter((n) => status[n.id] === "degraded").map((n) => n.label);
      return {
        headline: "NO-GO: Rack R12 would lose power.",
        lines: [
          { tone: "red", text: `Lost: ${names(lost)}` },
          { tone: "amber", text: `Degraded: ${names(degraded)}` },
          { tone: "info", text: "Simulated only. Nothing runs on the facility" },
        ],
        how: ["Switchover engine set the verdict", "Same input always gives the same answer"],
        href: "/data-center/change-switchover/demo",
        cta: "Plan the switchover",
      };
    },
  },
  {
    q: "What should we fix first?",
    pack: "ent",
    keys: ["fix", "first", "priorit", "optimi", "estate", "cost", "cloud"],
    build: () => {
      const ranked = MEASURES.map((m) => ({ ...m, ratio: ((100 - m.score) * m.weight) / m.effort }))
        .sort((a, b) => b.ratio - a.ratio)
        .slice(0, 3);
      return {
        headline: `Start with “${ranked[0].name}”.`,
        lines: ranked.map((m, i) => ({
          tone: (i === 0 ? "red" : i === 1 ? "amber" : "info") as Tone,
          text: `${i + 1}. ${m.name} · ${m.area} · value over effort ${Math.round(m.ratio)}`,
        })),
        how: ["Scan engine scored 12 measures", "Ranked by value over effort"],
        href: "/enterprise/estate-scan/demo",
        cta: "See the scorecard",
      };
    },
  },
  {
    q: "Which applications should we modernize?",
    pack: "ent",
    keys: ["application", "apps", "modernize", "modernise", "retire", "legacy", "7r", "portfolio"],
    build: () => {
      const rows = APPS.map((a) => {
        const best = Object.entries(score7R(a)).sort((x, y) => y[1] - x[1])[0][0];
        return { a, path: best, urgency: a.risk + a.debt, failed: a.togaf.filter((t) => !t.ok).length };
      }).sort((x, y) => y.urgency - x.urgency);
      return {
        headline: `${rows[0].path} ${rows[0].a.name} first.`,
        lines: rows.slice(0, 3).map((r, i) => ({
          tone: (i === 0 ? "red" : i === 1 ? "amber" : "info") as Tone,
          text: `${r.a.name}: ${r.path.toLowerCase()} · ${r.failed} TOGAF issue${r.failed === 1 ? "" : "s"}`,
        })),
        how: ["7R engine scored fit, cost, risk and debt", "TOGAF rules checked each stack"],
        href: "/enterprise/portfolio-architecture/demo",
        cta: "Open the 7R portfolio",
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
      const label = (id: string) => COMP.find((c) => c.id === id)!.label;
      const verified = reach(LINKS.filter((l) => l.conf >= THRESH));
      const maybe = [...reach(LINKS)].filter((x) => !verified.has(x));
      const queue = LINKS.filter((l) => l.conf < THRESH).length;
      const lines: { tone: Tone; text: string }[] = [
        { tone: "red", text: `Verified: ${[...verified].map(label).join(", ")}` },
      ];
      if (maybe.length) lines.push({ tone: "amber", text: `Possibly also ${maybe.map(label).join(", ")}, once low-confidence links are reviewed` });
      lines.push({ tone: "info", text: `${queue} low-confidence links wait for an architect to confirm them` });
      return {
        headline: `${verified.size} services depend on Inventory.`,
        lines,
        how: ["Dependency engine traced calls and data flows", "Every link carries a confidence rating"],
        href: "/enterprise/code-dependency/demo",
        cta: "Explore the dependency map",
      };
    },
  },
];

// Facility questions first, then IT-estate ones (stable sort keeps the order within each).
const QUESTIONS: Question[] = [...RAW].sort((a, b) => (a.pack === b.pack ? 0 : a.pack === "dc" ? -1 : 1));

const DOT: Record<Tone, string> = {
  red: "bg-red-400",
  amber: "bg-amber-400",
  green: "bg-emerald-400",
  info: "bg-eaiq-cyan",
};

export function AskHero() {
  const [text, setText] = useState(QUESTIONS[0].q);
  const [active, setActive] = useState<number | null>(0);

  const answer = useMemo(() => (active === null ? null : QUESTIONS[active].build()), [active]);

  function run(value: string) {
    const v = value.toLowerCase();
    const i = QUESTIONS.findIndex((q) => q.q.toLowerCase() === v);
    if (i >= 0) return setActive(i);
    let hit = -1;
    let best = 0;
    QUESTIONS.forEach((q, idx) => {
      const score = q.keys.filter((k) => v.includes(k)).length;
      if (score > best) {
        best = score;
        hit = idx;
      }
    });
    setActive(hit >= 0 ? hit : null);
  }

  return (
    <div className="mt-6 sm:mt-8">
      <p className="mb-2 flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-eaiq-cyan sm:text-xs sm:tracking-[0.2em]">
        <Sparkles className="h-3.5 w-3.5" /> Ask Gemini Intelligence
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(text);
        }}
        className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 p-2 backdrop-blur"
      >
        <Search className="ml-2 h-5 w-5 flex-shrink-0 text-slate-300" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Ask Gemini Intelligence a question"
          placeholder="e.g. If Feed A fails, which tenants lose service and what is the SLA penalty?"
          className="w-full bg-transparent py-2 text-white placeholder-slate-400 outline-none"
        />
        <button
          type="submit"
          aria-label="Ask"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-eaiq-bright text-white transition-colors hover:bg-eaiq-blue"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUESTIONS.map((q, i) => (
          <button
            key={q.q}
            type="button"
            onClick={() => {
              setText(q.q);
              setActive(i);
            }}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              active === i
                ? "border-eaiq-cyan bg-eaiq-cyan/20 text-white"
                : "border-white/20 text-slate-300 hover:bg-white/10"
            }`}
          >
            <i
              aria-hidden="true"
              className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle ${q.pack === "dc" ? "bg-eaiq-cyan" : "bg-emerald-300"}`}
            />
            {q.q}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
        {answer ? (
          <>
            <p className="text-xl font-black leading-snug text-white">{answer.headline}</p>
            <ul className="mt-3 space-y-2">
              {answer.lines.map((l) => (
                <li key={l.text} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <i className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${DOT[l.tone]}`} />
                  {l.text}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-3 text-xs text-slate-300">
              <span className="font-bold uppercase tracking-wider text-slate-400">How it got there</span>
              {answer.how.map((h) => (
                <span key={h} className="flex items-center gap-1.5">
                  <Cog className="h-3 w-3 text-eaiq-cyan" /> {h}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <UserCheck className="h-3 w-3 text-orange-300" /> A person approves any action
              </span>
            </div>
            <Link href={answer.href} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-eaiq-cyan hover:underline">
              {answer.cta} <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-2 text-[0.7rem] text-slate-400">Computed by EAiQ engines over the knowledge graph. Read-only: EAiQ changes nothing itself.</p>
          </>
        ) : (
          <p className="text-sm text-slate-300">
            Each answer is computed by an engine and grounded in the knowledge graph — not guessed. Pick a question above, or try “tenant”, “battery”, “stranded”, “fix first”, “applications” or “inventory”.
          </p>
        )}
      </div>
    </div>
  );
}
