import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { PackPage } from "@/components/eaiq/PackPage";

export const metadata: Metadata = {
  title: "EAiQ Data Center Suite — the facility, thinking ahead",
  description: "AIOps and observability for the data center: four agents that correlate alarms, plan capacity, predict risk and test every switchover before anyone touches the facility.",
};

export default function DataCenterPage() {
  return (
    <EaiqShell>
      <PackPage
        pack="dc"
        title={<>The facility, <span className="text-eaiq-cyan">thinking ahead.</span></>}
        lead="Operators need resilient infrastructure. EAiQ turns every power, cooling and tenant signal into one living picture of the data center — and tells you what will break, what a change will touch and what to do first."
        storyKicker="A day in the control room"
        storyHeading="Before the alarm. During the storm. Before the change. In the boardroom."
        beats={[
          { when: "Before the alarm", title: "A battery is drifting. Nobody has been paged yet.", body: "Risk scans the assets that matter this hour and puts the drifting battery on a ranked watchlist, with a replace-by date.", agent: "D3" },
          { when: "When it fires", title: "A storm of alerts becomes one incident.", body: "Correlation groups the alerts, ranks the causes, and shows which tenants and SLA clocks are really at stake.", agent: "D1" },
          { when: "Before you commit", title: "“Will 2 MW at 60 kW per rack fit?”", body: "Capacity answers in the 3D twin, or returns an ordered upgrade plan with outage impact.", agent: "D2" },
          { when: "Before you touch it", title: "Switch Feed A to Feed B, on paper first.", body: "Change lists the single-path pairs, the tenants, the safest window and a GO, GO WITH CONDITIONS or NO-GO verdict.", agent: "D4" },
        ]}
        keywords={["AIOps", "DCIM", "Observability", "Predictive maintenance", "Digital twin", "Capacity planning", "Root cause analysis"]}
        closing="Operators need resilient infrastructure. EAiQ gives them a live digital twin of every asset, faster fault detection and compliance made easy — without ever changing the facility itself."
        kpis={[
          { big: "148", small: "components in the reference facility graph" },
          { big: "4", small: "specialist agents, one engine each" },
          { big: "14 days", small: "of switchover windows ranked per change" },
          { big: "0", small: "actions taken without a person’s approval" },
        ]}
      />
    </EaiqShell>
  );
}
