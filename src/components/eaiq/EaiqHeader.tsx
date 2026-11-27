import Link from "next/link";
import { ArrowRight } from "lucide-react";

const ANCHORS = [
  { href: "#challenge", label: "Challenge" },
  { href: "#solution", label: "Solution" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#packs", label: "Two packs" },
  { href: "#trust", label: "Trust" },
  { href: "#features", label: "Features" },
  { href: "#go-to-market", label: "Who it's for" },
];

export function EaiqHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-eaiq-navy/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="rounded bg-white px-1.5 py-0.5 text-[0.7rem] font-black tracking-tight text-eaiq-kpmg">
            KPMG
          </span>
          <span className="text-xl font-extrabold tracking-tight text-white">
            EA<span className="text-eaiq-cyan">i</span>Q
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {ANCHORS.map((a) => (
            <a
              key={a.href}
              href={a.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              {a.label}
            </a>
          ))}
        </nav>

        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 rounded-lg bg-eaiq-bright px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-eaiq-blue"
        >
          Explore the agents
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}
