import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EaiqHeader } from "@/components/eaiq/EaiqHeader";
import { TwinDetail } from "@/components/eaiq/features/twin/TwinDetail";

const TWIN = "digital-twin-and-capacity-planner";

export function generateStaticParams() {
  return [{ slug: TWIN }];
}

export const metadata: Metadata = {
  title: "EAiQ Facility Digital Twin: Mumbai-1",
  description: "A live 3D twin of the data center: heat map, airflow, power paths, cable trays, sensors, rack elevations and business impact.",
};

export default async function TwinDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  if ((await params).slug !== TWIN) notFound();
  return (
    <>
      <EaiqHeader />
      <TwinDetail />
    </>
  );
}
