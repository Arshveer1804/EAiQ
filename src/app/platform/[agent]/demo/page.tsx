import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { DemoPage } from "@/components/eaiq/DemoPage";
import { agentsByPack, findAgent } from "@/data/eaiq";

export function generateStaticParams() {
  return agentsByPack("shared").map((a) => ({ agent: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ agent: string }> }): Promise<Metadata> {
  const a = findAgent("shared", (await params).agent);
  return a ? { title: `EAiQ ${a.code} interactive demo — ${a.name}`, description: a.scenario.text } : {};
}

export default async function Page({ params }: { params: Promise<{ agent: string }> }) {
  const a = findAgent("shared", (await params).agent);
  if (!a) notFound();
  return (
    <EaiqShell>
      <DemoPage agent={a} />
    </EaiqShell>
  );
}
