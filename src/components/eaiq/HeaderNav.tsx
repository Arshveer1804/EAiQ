"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/* Tabs sit in one rounded pill; the current tab gets a soft filled chip. */
export function HeaderNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] p-1 lg:flex">
      {links.map((l) => {
        const on = l.href === "/" ? path === "/" : path === l.href || path.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors xl:px-4 ${
              on ? "bg-white/15 text-white shadow-sm" : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
