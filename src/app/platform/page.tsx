import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Challenge, GoToMarket, Opportunity, QuickStart, Solution } from "@/components/eaiq/EaiqLanding";
import { Packs } from "@/components/eaiq/EaiqPacks";

export const metadata: Metadata = {
  title: "EAiQ Platform: the agentic layer and its agents",
  description: "How EAiQ turns signals into decisions, and the agents of the Data Center and Enterprise suites.",
};

export default function PlatformPage() {
  return (
    <EaiqShell>
      <QuickStart />
      <Challenge />
      <Opportunity />
      <GoToMarket />
      <Solution />
      <Packs />
    </EaiqShell>
  );
}
