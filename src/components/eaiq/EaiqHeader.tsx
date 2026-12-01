import Link from "next/link";
import { ArrowRight, Menu } from "lucide-react";
import { KpmgLogo } from "@/components/ui/KpmgLogo";

export const TABS = [
  { href: "/", label: "Overview" },
  { href: "/platform", label: "The platform" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
  { href: "/knowledge-graph", label: "Knowledge graph" },
  { href: "/data-center", label: "Data center" },
  { href: "/enterprise", label: "Enterprise" },
];
const LINKS = TABS;

/* KPMG is the company, EAiQ the platform: the mark and the product sit side
 * by side at a similar height, separated by a thin rule. */
function BrandLockup() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="KPMG EAiQ home">
      <KpmgLogo className="h-7 w-auto shrink-0 text-white" />
      <span className="h-7 w-px shrink-0 bg-white/25" aria-hidden="true" />
      <span className="text-[1.7rem] font-extrabold leading-none tracking-tight text-white">
        EA<span className="text-eaiq-cyan">i</span>Q
      </span>
    </Link>
  );
}

export function EaiqHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-eaiq-navy/85 backdrop-blur-md">
      <div className="flex items-center justify-between gap-6 py-3 pl-4 pr-6 sm:pl-6">
        <BrandLockup />

        <nav className="hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-semibold text-slate-300 transition-colors hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/how-it-works#packs"
            className="hidden items-center gap-1.5 rounded-lg bg-eaiq-bright px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-eaiq-blue sm:inline-flex"
          >
            Meet the agents
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <details className="relative lg:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg text-white hover:bg-white/10 [&::-webkit-details-marker]:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Menu</span>
            </summary>
            <div className="absolute right-0 top-12 w-56 rounded-xl border border-white/10 bg-eaiq-navy p-2 shadow-xl">
              {[...LINKS, { href: "/how-it-works#packs", label: "Meet the agents" }].map((l) => (
                <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10">
                  {l.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
