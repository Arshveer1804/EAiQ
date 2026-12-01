"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { FEATURES } from "@/data/eaiqFeatures";

const DC = FEATURES.filter((f) => f.pack === "dc");
const ENT = FEATURES.filter((f) => f.pack === "ent");
const SHARED = FEATURES.filter((f) => f.pack === "shared");

const TABS = [
  { id: "dc", label: "Data Center Suite", count: DC.length, items: DC, proofLabel: "Outcome", accent: "bg-eaiq-bright" },
  { id: "ent", label: "Enterprise Suite", count: ENT.length, items: ENT, proofLabel: "Outcome", accent: "bg-emerald-600" },
  { id: "shared", label: "Shared by both", count: SHARED.length, items: SHARED, proofLabel: "Built on", accent: "bg-slate-600" },
];

export function FeatureShowcase({ only }: { only?: "dc" | "ent" } = {}) {
  const [active, setActive] = useState<string>(only ?? "dc");
  const tab = TABS.find((t) => t.id === active)!;

  return (
    <div>
      {!only && <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === active}
            onClick={() => setActive(t.id)}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
              t.id === active
                ? "bg-eaiq-deep text-white shadow"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t.label} <span className="ml-1 opacity-60">· {t.count}</span>
          </button>
        ))}
      </div>}

      <div className={`${only ? "" : "mt-8 "}grid gap-5 sm:grid-cols-2 lg:grid-cols-3`}>
        {tab.items.map((f) => (
          <Link key={f.slug} href={`/features/${f.slug}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-xl">
            <div className={`mb-4 h-1 w-12 rounded-full ${tab.accent}`} />
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-extrabold leading-snug text-eaiq-deep">{f.name}</h3>
              {f.note && (
                <span className="flex-shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-amber-800">
                  {f.note}
                </span>
              )}
            </div>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{f.gets}</p>
            <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-eaiq-bright" />
              <span>
                <b className="text-slate-700">{tab.proofLabel}:</b> {f.proof}
              </span>
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-eaiq-bright">
              Open feature <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
