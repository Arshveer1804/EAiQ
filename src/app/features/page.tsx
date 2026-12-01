import type { Metadata } from "next";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { Features } from "@/components/eaiq/EaiqPacks";
import { FEATURES } from "@/data/eaiqFeatures";

export const metadata: Metadata = {
  title: `EAiQ Features: ${FEATURES.length} features, one platform`,
  description: "Every EAiQ feature states what the user gets and the outcome to expect.",
};

export default function FeaturesPage() {
  return (
    <EaiqShell>
      <Features />
    </EaiqShell>
  );
}
