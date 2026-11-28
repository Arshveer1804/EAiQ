import { ArrowRight, Bot, Cog, UserCheck } from "lucide-react";
import { Heading, Kicker } from "@/components/eaiq/ui";
import type { FeatureDetail } from "@/data/eaiqFeatureDetail";
import { CommandViewConsole } from "./CommandViewConsole";
import { CapacityPlannerConsole } from "./CapacityPlannerConsole";

export function FeatureDeepDive({ d }: { d: FeatureDetail }) {
  return (
    <>
      <section className="eaiq-grid relative bg-eaiq-deep py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker dark>{d.title}</Kicker>
          <Heading dark>{d.oneLine}</Heading>
          <div className="mt-10">{d.console === "command-view" ? <CommandViewConsole /> : <CapacityPlannerConsole />}</div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Kicker>What it can do</Kicker>
          <Heading>Every figure computed by an engine — every explanation backed by its records.</Heading>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {d.engine.map((e) => (
              <div key={e.t} className="rounded-xl border border-slate-200 p-5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  {e.ai ? <Bot className="h-4 w-4 text-eaiq-bright" /> : <Cog className="h-4 w-4 text-emerald-600" />}
                  <span className={e.ai ? "text-eaiq-bright" : "text-emerald-700"}>{e.ai ? "Gemini explains" : "Engine computes"}</span>
                </p>
                <p className="mt-3 text-lg font-black text-eaiq-deep">{e.t}</p>
                <p className="mt-1 text-sm text-slate-600">{e.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {d.outputs.map((o) => (
              <div key={o.name} className="rounded-xl bg-slate-50 p-5">
                <p className="font-black text-eaiq-deep">{o.name}</p>
                <p className="mt-1 text-sm text-slate-600">{o.shows}</p>
              </div>
            ))}
          </div>
          {d.drill && (
            <div className="mt-8 flex flex-wrap items-center gap-2 rounded-xl bg-eaiq-ice p-4 text-sm font-semibold text-eaiq-deep">
              <span className="mr-2 text-xs font-bold uppercase tracking-wider text-eaiq-bright">Drill-down</span>
              {d.drill.map((s, i) => (
                <span key={s} className="flex items-center gap-2">{i > 0 && <ArrowRight className="h-4 w-4 text-eaiq-bright" />}{s}</span>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="eaiq-grid relative bg-eaiq-navy py-20 text-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-6">
            <p className="mb-4 font-black">What EAiQ does on its own</p>
            <ul className="space-y-2 text-sm text-slate-200">
              {d.auto.map((a) => <li key={a} className="flex gap-2"><ArrowRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-eaiq-cyan" />{a}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl border-2 border-orange-300/50 bg-orange-400/5 p-6">
            <p className="mb-4 flex items-center gap-2 font-black text-orange-200"><UserCheck className="h-5 w-5" /> What stays with people</p>
            <p className="text-lg text-slate-100">{d.people}</p>
          </div>
        </div>
      </section>
    </>
  );
}
