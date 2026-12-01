"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { TABS } from "./EaiqHeader";

/** Pill that moves to the next nav tab, in header order. */
export function NextTab({ className = "" }: { className?: string }) {
  const path = usePathname();
  const i = TABS.findIndex((t) => t.href === path);
  if (i < 0) return null;
  const last = i === TABS.length - 1;
  const next = last ? TABS[0] : TABS[i + 1];
  return (
    <Link
      href={next.href}
      className={`group inline-flex items-center gap-2 rounded-full bg-eaiq-bright px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-eaiq-blue ${className}`}
    >
      {last ? "Back to" : "Next:"} {next.label}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

/** Slim band above the footer on every tab page except Overview. */
export function NextTabBand() {
  const path = usePathname();
  if (path === "/" || !TABS.some((t) => t.href === path)) return null;
  return (
    <div className="border-t border-slate-200 bg-slate-50 py-10 text-center">
      <NextTab />
    </div>
  );
}
