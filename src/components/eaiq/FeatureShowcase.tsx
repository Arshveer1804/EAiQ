"use client";

import { useState } from "react";
import { Check } from "lucide-react";

type Feature = { name: string; gets: string; proof: string; note?: string };

const DC: Feature[] = [
  { name: "CEO command view", gets: "One screen with facility health, live incident queue, SLA exposure in INR, capacity headroom, PUE trend and an AI brief. Every tile drills to its records.", proof: "Every tile is computed from the dataset and carries an as-of date." },
  { name: "Digital twin and capacity planner", gets: "A navigable 3D view of hall, row and rack with colour overlays; a fit check such as “2 MW at 60 kW per rack”; an upgrade plan with components, outage impact and best order.", proof: "A no-fit gives an ordered upgrade plan." },
  { name: "Predictive maintenance", gets: "Drift flagged before any alarm with an act-by date; end-of-life score and replace-by date; a ranked watchlist with the evidence.", proof: "A drifting asset is flagged first." },
  { name: "Facility knowledge graph", gets: "Halls, racks, components, tenants, contracts, alerts and runbooks as one graph, with upstream, downstream, path, tenant and redundancy-peer queries.", proof: "The downstream set matches the expected result for all 148 components." },
  { name: "Event correlation", gets: "Alerts grouped into one incident with ranked causes, a confidence indication, blast radius and the next runbook step with owner and time limit.", proof: "The seeded alert storm resolves to one root cause with the right tenants and SLA clocks." },
  { name: "Switchover planner", gets: "For a planned change: affected loads, SLA exposure, ranked windows over 14 days, a GO, GO WITH CONDITIONS or NO-GO verdict and a runbook with rollback. It simulates only.", proof: "Same input, same output." },
  { name: "Incident command", gets: "Acknowledge and assign; an SLA clock per tenant with time to threshold and penalty exposure; an analyst brief.", proof: "Every action is written to the audit log." },
  { name: "AI briefing and copilot", gets: "Daily, incident, risk and switchover briefs, and a question box such as “What depends on UPS-1?”.", proof: "A template answer appears with Gemini off; any stray number is rejected." },
  { name: "Platform, access and audit", gets: "Email and Microsoft sign-in, four roles enforced on every server route, and an audit log exportable to CSV.", proof: "Each role sees and does only what it should." },
  { name: "Semantic search", gets: "“Battery getting hot” returns ranked runbooks and incidents, each with a reason and a link.", proof: "The right runbooks come back, with reasons." },
  { name: "Advisory grounding", gets: "Public advisories for a component’s make and model, with source link and date, labelled external.", proof: "Built only after every Must item passes acceptance." },
];

const ENT: Feature[] = [
  { name: "Portfolio rationalization", gets: "A 7R path per application (retire, retain, rehost, replatform, repurchase, refactor, relocate) from fit, cost, risk and debt, with approved paths ordered into waves by dependency and cost.", proof: "An architect can open any path and see the facts behind it." },
  { name: "Stack analysis and TOGAF comparison", gets: "Each application’s languages, frameworks, hosting, data stores and integrations, checked against TOGAF across business, data, application and technology.", proof: "Every number in the answer traces to an engine fact ID." },
  { name: "Dependency map and impact sets", gets: "A verified map of components, calls and data flows, with the reach of any change and a confidence rating on each link.", proof: "The impact set matches a reference tool’s call graph.", note: "Assumed — to confirm" },
  { name: "Gated releases", gets: "Automated checks from commit to production; the engine alone passes or blocks, and fixes arrive only as pull requests.", proof: "A person merges every fix." },
  { name: "Production support", gets: "An alert shown with its most likely change, the evidence and the blast radius, plus a proposed rollback.", proof: "No rollback starts without the on-call person’s approval." },
  { name: "Scan and scorecard", gets: "Four areas scored on 12 measures from stored results, ranked by value over effort, with trend until targets are agreed.", proof: "A re-run on unchanged data gives the same ranking." },
  { name: "Link review queue", gets: "Low-confidence dependency links sent to one review queue instead of trusted silently.", proof: "An architect confirms each link before it is used.", note: "Proposed" },
];

const SHARED: Feature[] = [
  { name: "Guarded answers", gets: "Engines compute every figure, Gemini writes around fact IDs, stray numbers are rejected and a template answer is the fallback.", proof: "Cloud Run engines · Gemini Pro and Flash" },
  { name: "One front door", gets: "People and other agents reach the platform only through the orchestrator; specialists never call it back and no request goes past two agents.", proof: "Agent Runtime · ADK · Agent Registry" },
  { name: "Approval before action", gets: "A person approves in a workflow before an ITSM change, pull request or rollback goes out. EAiQ itself changes nothing.", proof: "Workflows · Apigee · Integration Connectors" },
  { name: "Decision log and audit", gets: "Every decision is stored with its inputs, fact IDs, approver and time, and exported as the audit record.", proof: "AlloyDB · Cloud Audit Logs" },
  { name: "Role-based access", gets: "Each user sees only their own sites or applications; each agent has its own identity and approved tools.", proof: "IAP · IAM · Agent Identity · Agent Gateway" },
  { name: "Quality gate", gets: "Golden test sets gate every release; traces flag anomalies.", proof: "Agent Evaluation · Agent Observability" },
];

const TABS = [
  { id: "dc", label: "Data center pack", count: DC.length, items: DC, proofLabel: "Proven when", accent: "bg-eaiq-bright" },
  { id: "ent", label: "Enterprise pack", count: ENT.length, items: ENT, proofLabel: "Proven when", accent: "bg-emerald-600" },
  { id: "shared", label: "Shared by both", count: SHARED.length, items: SHARED, proofLabel: "Built on", accent: "bg-slate-600" },
];

export function FeatureShowcase() {
  const [active, setActive] = useState("dc");
  const tab = TABS.find((t) => t.id === active)!;

  return (
    <div>
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === active}
            onClick={() => setActive(t.id)}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
              t.id === active
                ? "bg-eaiq-deep text-white shadow"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t.label} <span className="ml-1 opacity-60">· {t.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tab.items.map((f) => (
          <div key={f.name} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className={`mb-4 h-1 w-12 rounded-full ${tab.accent}`} />
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-extrabold leading-snug text-eaiq-deep">{f.name}</h3>
              {f.note && (
                <span className="flex-shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-amber-800">
                  {f.note}
                </span>
              )}
            </div>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{f.gets}</p>
            <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-eaiq-bright" />
              <span>
                <b className="text-slate-700">{tab.proofLabel}:</b> {f.proof}
              </span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
