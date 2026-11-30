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
        keywords={["AIOps", "DCIM", "Observability", "Predictive maintenance", "Digital twin", "Capacity planning", "Root cause analysis"]}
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
