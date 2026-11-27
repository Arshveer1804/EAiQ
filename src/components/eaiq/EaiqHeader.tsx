import Link from "next/link";
import { ArrowRight, Menu } from "lucide-react";

const LINKS = [
  { href: "/platform", label: "The platform" },
  { href: "/data-center", label: "Data center" },
  { href: "/enterprise", label: "Enterprise" },
  { href: "/features", label: "Features" },
  { href: "/marketplace", label: "Agent Library" },
];

export function EaiqHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-eaiq-navy/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="rounded bg-white px-1.5 py-0.5 text-[0.7rem] font-black tracking-tight text-eaiq-kpmg">KPMG</span>
          <span className="text-xl font-extrabold tracking-tight text-white">
            EA<span className="text-eaiq-cyan">i</span>Q
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-semibold text-slate-300 transition-colors hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/#packs"
            className="hidden items-center gap-1.5 rounded-lg bg-eaiq-bright px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-eaiq-blue sm:inline-flex"
          >
            Meet the agents
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <details className="relative md:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg text-white hover:bg-white/10 [&::-webkit-details-marker]:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Menu</span>
            </summary>
            <div className="absolute right-0 top-12 w-56 rounded-xl border border-white/10 bg-eaiq-navy p-2 shadow-xl">
              {[...LINKS, { href: "/#packs", label: "Meet the agents" }].map((l) => (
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
