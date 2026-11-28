"use client";

import type { ComponentType } from "react";
import { DEMOS } from "../demos";
import { GraphDemo } from "../GraphDemo";
import { AskHero } from "../AskHero";
import {
  AccessView,
  ApprovalView,
  DecisionLogView,
  FrontDoorView,
  GuardedAnswersView,
  QualityGateView,
} from "./PlatformViews";

function PlatformAccessAudit() {
  return (
    <div className="space-y-5">
      <AccessView />
      <DecisionLogView />
    </div>
  );
}

/** Views that render on the dark band (built for the navy hero palette). */
const DARK: Record<string, ComponentType> = {
  "facility-knowledge-graph": GraphDemo,
  "ai-briefing-and-copilot": AskHero,
};

const LIGHT: Record<string, ComponentType> = {
  "platform-access-and-audit": PlatformAccessAudit,
  "guarded-answers": GuardedAnswersView,
  "one-front-door": FrontDoorView,
  "approval-before-action": ApprovalView,
  "decision-log-and-audit": DecisionLogView,
  "role-based-access": AccessView,
  "quality-gate": QualityGateView,
};

export function hasLiveView(slug: string, agent?: string) {
  return Boolean(DARK[slug] || LIGHT[slug] || (agent && DEMOS[agent]));
}

export function FeatureLive({ slug, agent, title }: { slug: string; agent?: string; title: string }) {
  const Dark = DARK[slug];
  if (Dark) {
    return (
      <section className="eaiq-grid relative bg-eaiq-deep py-16 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <p className="mb-6 text-xs font-bold uppercase tracking-[0.2em] text-eaiq-cyan">See it work · {title}</p>
          <Dark />
        </div>
      </section>
    );
  }
  const View = LIGHT[slug] ?? (agent ? DEMOS[agent] : undefined);
  if (!View) return null;
  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        <p className="mb-6 text-xs font-bold uppercase tracking-[0.2em] text-eaiq-bright">See it work · {title}</p>
        <View />
      </div>
    </section>
  );
}
