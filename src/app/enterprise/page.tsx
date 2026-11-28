import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { PackPage } from "@/components/eaiq/PackPage";

export const metadata: Metadata = {
  title: "EAiQ Enterprise Suite — every application, a decision",
  description: "SRE, FinOps and ITOM for the IT estate: four agents that rationalize the portfolio, map dependencies, gate releases and rank what to fix first across the IT estate.",
};

export default function EnterprisePage() {
  return (
    <EaiqShell>
      <PackPage
        pack="ent"
        title={<>Every application, <span className="text-eaiq-cyan">a decision.</span></>}
        lead="Enterprises need uninterrupted services and AI adopted without disruption. EAiQ reads the estate read-only, maps what depends on what — and gives each application a path, each release a gate and each optimization a rank."
        storyKicker="From application to decision"
        storyHeading="Choose the path. Know the blast radius. Ship with a gate. Fix what matters first."
        beats={[
          { when: "Decide the path", title: "Retire, retain, rehost, replatform, repurchase, refactor or relocate.", body: "Each application gets a 7R path with the stack facts, TOGAF checks and scores behind it. The architect approves.", agent: "E1" },
          { when: "Know the blast radius", title: "What does this change actually touch?", body: "A verified map of components, calls and data flows, with a confidence rating on every link.", agent: "E2" },
          { when: "Ship and recover", title: "Releases gate themselves. Rollbacks wait for a person.", body: "The engine alone passes or blocks a release, every fix is a pull request, and no rollback starts without approval.", agent: "E3" },
          { when: "Prioritise the estate", title: "One scorecard. Twelve measures.", body: "Landscape, applications, pipelines and cloud ranked by value over effort. The owner chooses what starts.", agent: "E4" },
        ]}
        keywords={["SRE", "ITOM", "ITSM", "FinOps", "CMDB", "DevOps", "Application portfolio", "Root cause analysis"]}
        closing="Enterprises get end-to-end IT visibility, cost brought under control and AI adopted without disruption — with an architect or owner approving every decision that matters."
        kpis={[
          { big: "7R", small: "paths for every application, with evidence" },
          { big: "12", small: "measures on the estate scorecard" },
          { big: "4", small: "points where a person decides" },
          { big: "0", small: "changes made without a pull request or approval" },
        ]}
      />
    </EaiqShell>
  );
}
