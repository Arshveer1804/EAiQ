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
        keywords={["SRE", "ITOM", "ITSM", "FinOps", "CMDB", "DevOps", "Application portfolio", "Root cause analysis"]}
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
