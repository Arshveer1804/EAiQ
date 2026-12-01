"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronRight, Cog, Search, Sparkles, UserCheck, X } from "lucide-react";
import { QUESTIONS, type Detail, type Ref, type Tone } from "./askAnswers";

const DOT: Record<Tone, string> = {
  red: "bg-red-400",
  amber: "bg-amber-400",
  green: "bg-emerald-400",
  info: "bg-eaiq-cyan",
};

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
  const [list, setList] = useState(false);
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
  }

  /** Open an item: from the answer it becomes Level 2; from a detail it becomes (or replaces) Level 3. */
  function open(ref: Ref, from: "answer" | "detail") {
    setTrail((t) => (from === "answer" ? [ref] : [t[0], ref]));
  }

  function run(value: string) {
    const v = value.toLowerCase();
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
          <ArrowRight className="h-5 w-5" />
        </button>
      </form>

      <div className="mt-3 overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]">
        <button
          type="button"
          onClick={() => setList((v) => !v)}
          aria-expanded={list}
          className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-slate-200 hover:bg-white/[0.05]"
        >
          Suggested questions
          <span className="text-xs font-medium text-slate-400">· {QUESTIONS.length}</span>
          <ChevronDown className={`ml-auto h-4 w-4 text-slate-400 transition-transform ${list ? "rotate-180" : ""}`} />
        </button>
        {list && (
          <div className="grid border-t border-white/10 sm:grid-cols-2 sm:divide-x sm:divide-white/10">
            {(["dc", "ent"] as const).map((pk) => (
              <div key={pk} className="py-1.5">
                <p className="px-4 pb-1 pt-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-slate-400">
                  {pk === "dc" ? "Data Center" : "Enterprise"}
                </p>
                <ul>
                  {QUESTIONS.map((q, i) =>
                    q.pack !== pk ? null : (
                      <li key={q.q}>
                        <button
                          type="button"
                          onClick={() => {
                            setText(q.q);
                            choose(i);
                          }}
                          className={`group flex w-full items-center gap-2.5 px-4 py-1.5 text-left text-[13px] transition-colors ${
                            active === i ? "bg-eaiq-cyan/15 text-white" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                          }`}
                        >
                          <i aria-hidden="true" className={`h-1 w-1 flex-shrink-0 rounded-full ${pk === "dc" ? "bg-eaiq-cyan" : "bg-emerald-300"}`} />
                          <span className="flex-1">{q.q}</span>
                          <ChevronRight className="h-3.5 w-3.5 flex-shrink-0 text-slate-500 opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {asked && (
      <div aria-live="polite" className="relative mt-5 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
        <button
          type="button"
          aria-label="Close answer"
          onClick={() => {
            setAsked(false);
            setActive(null);
            setTrail([]);
            setText("");
          }}
          className="absolute right-3 top-3 rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        {answer ? (
          <>
            <p className="pr-8 text-xl font-black leading-snug text-white">{answer.headline}</p>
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
            <p className="mt-2 text-[0.7rem] text-slate-400">Computed by EAiQ engines over the knowledge graph. Read-only: EAiQ changes nothing itself.</p>
          </>
        ) : (
          <p className="pr-8 text-sm text-slate-300">
            Each answer is computed by an engine and grounded in the knowledge graph — not guessed. Pick a question above, or try “tenant”, “battery”, “stranded”, “fix first”, “applications”, “inventory” or “compliance”.
          </p>
        )}
      </div>
      )}
    </div>
  );
}
