import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Challenge, GoToMarket, Opportunity, QuickStart, Solution } from "@/components/eaiq/EaiqLanding";

export const metadata: Metadata = {
  title: "EAiQ Platform: the agentic layer for IT assets",
  description: "Why the layer in the middle matters, how EAiQ fills it, and who it is for.",
};

export default function PlatformPage() {
  return (
    <EaiqShell>
      <QuickStart />
      <Challenge />
      <Opportunity />
      <Solution />
      <GoToMarket />
    </EaiqShell>
  );
}
