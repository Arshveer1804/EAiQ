import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { HowItWorks, Platform, Watch } from "@/components/eaiq/EaiqLanding";
import { Guardrails } from "@/components/eaiq/EaiqPacks";

export const metadata: Metadata = {
  title: "How EAiQ works: reasoning layer, stack and trust",
  description: "The knowledge graph, the Gemini stack and the controls on every call.",
};

export default function HowItWorksPage() {
  return (
    <EaiqShell>
      <Watch />
      <HowItWorks />
      <Platform />
      <Guardrails />
    </EaiqShell>
  );
}
