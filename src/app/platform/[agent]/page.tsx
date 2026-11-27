import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EaiqShell } from "@/components/eaiq/EaiqShell";
import { AgentPage } from "@/components/eaiq/AgentPage";
import { agentsByPack, findAgent } from "@/data/eaiq";

export function generateStaticParams() {
  return agentsByPack("shared").map((a) => ({ agent: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ agent: string }> }): Promise<Metadata> {
  const a = findAgent("shared", (await params).agent);
  return a ? { title: `EAiQ ${a.code} ${a.name} — ${a.headline}`, description: a.does } : {};
}

export default async function Page({ params }: { params: Promise<{ agent: string }> }) {
  const a = findAgent("shared", (await params).agent);
  if (!a) notFound();
  return <EaiqShell><AgentPage agent={a} /></EaiqShell>;
}
