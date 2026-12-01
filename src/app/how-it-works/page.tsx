import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { HowItWorks, Platform } from "@/components/eaiq/EaiqLanding";
import { Guardrails, Packs } from "@/components/eaiq/EaiqPacks";

export const metadata: Metadata = {
  title: "How EAiQ works: reasoning layer, agents, stack and trust",
  description: "The reasoning layer, the agents of both suites, the Gemini stack and the controls on every call.",
};

export default function HowItWorksPage() {
  return (
    <EaiqShell>
      <HowItWorks />
      <Packs />
      <Platform />
      <Guardrails />
    </EaiqShell>
  );
}
