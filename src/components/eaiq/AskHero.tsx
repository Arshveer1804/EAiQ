"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, ChevronsRight, Cog, Hexagon, Loader2, Network, Search, SearchCode, Sparkles, UserCheck, X } from "lucide-react";
import { QUESTIONS, type Detail, type Ref, type Tone } from "./askAnswers";

const DOT: Record<Tone, string> = {
  red: "bg-red-400",
  amber: "bg-amber-400",
  green: "bg-emerald-400",
  info: "bg-eaiq-cyan",
};

const STACK: { name: string; icon: React.ReactNode }[] = [
  {
    name: "Google Cloud",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path d="M14.9 7.6l1.6-1.6.1-.7A8.3 8.3 0 0 0 3.2 9.4l.6-.1 3.2-.5.2-.3a4.7 4.7 0 0 1 6.4-.9z" fill="#EA4335" />
        <path d="M19.4 9.4a8.3 8.3 0 0 0-2.8-4.1l-2.2 2.2a4.6 4.6 0 0 1 1.7 3.7v.4a2.3 2.3 0 0 1 0 4.6h-4.1l-.4.4v2.5l.4.4h4.1a5.4 5.4 0 0 0 3.3-10.1z" fill="#4285F4" />
        <path d="M7.9 19.5H12v-3.3H7.9a2.3 2.3 0 0 1-.9-.2l-.6.2-1.7 1.6-.1.6a5.4 5.4 0 0 0 3.3 1.1z" fill="#34A853" />
        <path d="M7.9 8.8a5.4 5.4 0 0 0-3.3 9.6L7 16a2.3 2.3 0 1 1 3-3l2.4-2.4a5.4 5.4 0 0 0-4.5-1.8z" fill="#FBBC05" />
      </svg>
    ),
  },
  { name: "Google ADK", icon: <Hexagon className="h-5 w-5 fill-sky-300/30 text-sky-300" /> },
  { name: "Knowledge Catalog", icon: <Network className="h-5 w-5 text-sky-300" /> },
  { name: "Cloud Run", icon: <ChevronsRight className="h-5 w-5 text-sky-300" /> },
  {
    name: "Gemini",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <defs>
          <linearGradient id="gem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4285F4" />
            <stop offset="1" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <path d="M12 0C12.6 6.6 17.4 11.4 24 12C17.4 12.6 12.6 17.4 12 24C11.4 17.4 6.6 12.6 0 12C6.6 11.4 11.4 6.6 12 0Z" fill="url(#gem)" />
      </svg>
    ),
  },
  { name: "BigQuery", icon: <SearchCode className="h-5 w-5 text-sky-300" /> },
];

const FEED_A = `The Command Center record does not contain an explicit impact walk for a hypothetical Feed A failure. For complete upstream/downstream dependency walks and trace analysis, refer to the Knowledge Graph tab.

For context on MUM-1 current active risk exposure, ALM-204479 carries an SLA exposure of ₹1,840 lakh (₹18.40 crore) across 4 tenants if its power path drops:
- Bharat Financial Network: ₹680 lakh (₹6.80 crore) penalty once an outage passes 2 hours
- Setu Payments: ₹520 lakh (₹5.20 crore) penalty once an outage passes 2 hours
- Aarav Cloud Services: ₹410 lakh (₹4.10 crore) penalty once an outage passes 4 hours
- Nimbus Software: ₹230 lakh (₹2.30 crore) penalty once an outage passes 4 hours`;

function RefChip({ r, onClick, active }: { r: Ref; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Details: ${r.label}`}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold transition-colors ${
        active
          ? "border-eaiq-cyan bg-eaiq-cyan/25 text-white"
          : "border-eaiq-cyan/40 bg-eaiq-cyan/10 text-eaiq-cyan hover:bg-eaiq-cyan/20"
      }`}
    >
      {r.label}
      <ChevronRight className="h-3 w-3" />
    </button>
  );
}

export function AskHero() {
  const [text, setText] = useState("");
  const [active, setActive] = useState<number | null>(null);
  // The answer box stays hidden until someone picks or asks a question.
  const [asked, setAsked] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The drill-down path below the answer: [] = Level 1, [a] = Level 2, [a, b] = Level 3.
  const [trail, setTrail] = useState<Ref[]>([]);

  const answer = useMemo(() => (active === null ? null : QUESTIONS[active].build()), [active]);
  const details = useMemo(
    () => (answer ? trail.map((r) => answer.detail(r.id)) : []),
    [answer, trail],
  );
  const detail: Detail | null = details.length ? details[details.length - 1] : null;

  function choose(i: number | null) {
    setAsked(true);
    setActive(i);
    setTrail([]);
    setLoading(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoading(false), 3000);
  }

  /** Open an item: from the answer it becomes Level 2; from a detail it becomes (or replaces) Level 3. */
  function open(ref: Ref, from: "answer" | "detail") {
    setTrail((t) => (from === "answer" ? [ref] : [t[0], ref]));
  }

  function run(value: string) {
    if (!value.trim()) return;
    setQuestion(value.trim());
    setText("");
    const v = value.trim().toLowerCase();
    const i = QUESTIONS.findIndex((q) => q.q.toLowerCase() === v);
    if (i >= 0) return choose(i);
    let hit = -1;
    let best = 0;
    QUESTIONS.forEach((q, idx) => {
      const score = q.keys.filter((k) => v.includes(k)).length;
      if (score > best) {
        best = score;
        hit = idx;
      }
    });
    choose(hit >= 0 ? hit : null);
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
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
        </button>
      </form>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {STACK.map((t) => (
          <div key={t.name} className="flex items-center gap-3 rounded-xl border border-white/15 bg-eaiq-blue/30 px-3 py-2.5">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10">{t.icon}</span>
            <span className="text-sm font-bold text-white">{t.name}</span>
          </div>
        ))}
      </div>

      {asked && (
        <div aria-live="polite" className="relative mt-5 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
          <p className="flex items-center gap-2 pr-8 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-eaiq-cyan sm:text-xs">
            <Sparkles className="h-3.5 w-3.5" /> Gemini Intelligence · Live Copilot
          </p>
          <button
            type="button"
            aria-label="Close answer"
            onClick={() => {
              setAsked(false);
              setActive(null);
              setTrail([]);
              setText("");
              setQuestion("");
              setLoading(false);
            }}
            className="absolute right-3 top-3 rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="mt-4 flex justify-end">
            <p className="max-w-[88%] rounded-xl border border-eaiq-cyan/30 bg-eaiq-navy/80 px-4 py-2.5 text-[15px] text-white">{question}</p>
          </div>
          <div className="mt-4 rounded-xl border border-white/15 bg-white/[0.06] p-4">
            {loading ? (
              <p className="flex items-center gap-2.5 text-[15px] text-slate-200">
                <Loader2 className="h-4 w-4 animate-spin text-eaiq-cyan" /> Analyzing knowledge graph &amp; telemetry…
              </p>
            ) : /feed\s*a(?![a-z])/i.test(question) ? (
              <>
                <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-100">{FEED_A}</p>
                <p className="mt-4 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-slate-400">Insight_agent · Gemini</p>
              </>
            ) : answer ? (
              <>
                <p className="text-xl font-black leading-snug text-white">{answer.headline}</p>
                <ul className="mt-3 space-y-2">
                  {answer.lines.map((l) => (
                    <li key={l.text} className="flex items-start gap-2.5 text-sm text-slate-200">
                      <i className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${DOT[l.tone]}`} />
                      <span>
                        {l.text}
                        {l.refs && (
                          <span className="ml-1.5 inline-flex flex-wrap gap-1.5 align-middle">
                            {l.refs.map((r) => (
                              <RefChip key={r.id} r={r} active={trail[0]?.id === r.id} onClick={() => open(r, "answer")} />
                            ))}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                {!detail && answer.lines.some((l) => l.refs) && (
                  <p className="mt-3 text-[0.7rem] font-semibold text-slate-400">Click any highlighted item to go one level deeper.</p>
                )}
                {detail && (
                  <div className="mt-4 rounded-xl border border-eaiq-cyan/30 bg-eaiq-navy/70 p-4">
                    <nav aria-label="Drill-down path" className="flex flex-wrap items-center gap-1 text-[0.62rem] font-bold uppercase tracking-wider text-slate-400">
                      <button type="button" onClick={() => setTrail([])} className="hover:text-white">Answer</button>
                      {trail.map((r, i) => (
                        <span key={r.id + i} className="flex items-center gap-1">
                          <ChevronRight className="h-3 w-3" />
                          {i < trail.length - 1 ? (
                            <button type="button" onClick={() => setTrail(trail.slice(0, i + 1))} className="hover:text-white">
                              Level {i + 2} · {r.label}
                            </button>
                          ) : (
                            <span className="text-eaiq-cyan">Level {i + 2} · {r.label}</span>
                          )}
                        </span>
                      ))}
                    </nav>
                    <p className="mt-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-eaiq-cyan">{detail.kicker}</p>
                    <p className="text-lg font-black text-white">{detail.title}</p>
                    <dl className="mt-3 space-y-1.5">
                      {detail.facts.map((f) => (
                        <div key={f.k} className="grid gap-x-3 text-sm sm:grid-cols-[11rem_1fr]">
                          <dt className="font-semibold text-slate-400">{f.k}</dt>
                          <dd className="text-slate-100">{f.v}</dd>
                        </div>
                      ))}
                    </dl>
                    {detail.related && (
                      <div className="mt-3">
                        <p className="mb-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-slate-400">
                          {trail.length < 2 ? "Go deeper" : "Related"} · {detail.related.title}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {detail.related.refs.map((r) => (
                            <RefChip key={r.id} r={r} active={trail[1]?.id === r.id} onClick={() => open(r, "detail")} />
                          ))}
                        </div>
                      </div>
                    )}
                    <Link href={detail.href} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-eaiq-cyan hover:underline">
                      {detail.cta} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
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
                <p className="mt-4 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-slate-400">Insight_agent · Gemini</p>
              </>
            ) : (
              <p className="text-sm text-slate-300">
                Each answer is computed by an engine and grounded in the knowledge graph, not guessed. Try “tenant”, “battery”, “stranded”, “fix first”, “applications”, “inventory” or “compliance”.
              </p>
            )}
          </div>
          <p className="mt-4 text-[0.7rem] text-slate-400">Ask a follow-up in the box above. Answers are grounded in EAiQ’s knowledge graph and computed engines.</p>
        </div>
      )}
    </div>
  );
}
