import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";

/** Keeps the brand written EAiQ inside text that CSS would otherwise uppercase. */
export function brandify(node: React.ReactNode): React.ReactNode {
  if (typeof node === "string") {
    const parts = node.split("EAiQ");
    if (parts.length === 1) return node;
    return parts.flatMap((t, i) => (i === 0 ? [t] : [<span key={i} className="normal-case">EAiQ</span>, t]));
  }
  if (Array.isArray(node)) return node.map((n, i) => <span key={i} className="contents">{brandify(n)}</span>);
  return node;
}

export function Kicker({ n, children, dark }: { n?: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] ${dark ? "text-eaiq-cyan" : "text-eaiq-bright"}`}>
      {n && <span className="text-base font-black tracking-normal opacity-60">{n}</span>}
      {brandify(children)}
    </p>
  );
}

export function Heading({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <h2 className={`max-w-4xl text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl ${dark ? "text-white" : "text-eaiq-deep"}`}>
      {children}
    </h2>
  );
}

export function Takeaway({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`mt-12 border-l-4 py-1 pl-5 text-lg font-medium leading-relaxed ${dark ? "border-eaiq-cyan text-slate-200" : "border-eaiq-bright text-slate-700"}`}>
      {children}
    </p>
  );
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-2 text-sm text-slate-300">
      {items.map((c, i) => (
        <span key={c.label} className="flex items-center gap-2">
          {c.href ? (
            <Link href={c.href} className="hover:text-white hover:underline">
              {c.label}
            </Link>
          ) : (
            <span className="font-semibold text-white">{c.label}</span>
          )}
          {i < items.length - 1 && <span className="opacity-40">/</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHero({
  crumbs,
  kicker,
  title,
  lead,
  keywords,
  children,
  aside,
}: {
  crumbs?: { label: string; href?: string }[];
  kicker?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** Industry terms shown as a strip under the lead. */
  keywords?: string[];
  children?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="eaiq-grid relative overflow-hidden bg-gradient-to-br from-eaiq-navy via-eaiq-deep to-eaiq-kpmg text-white">
      <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-eaiq-bright/30 blur-[120px]" />
      <div className={`relative mx-auto max-w-7xl px-6 py-16 lg:py-24 ${aside ? "grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]" : ""}`}>
        <div>
          {crumbs && <Crumbs items={crumbs} />}
          {kicker && <Kicker dark>{kicker}</Kicker>}
          <h1 className="max-w-4xl text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{title}</h1>
          {lead && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">{lead}</p>}
          {keywords && <KeywordStrip items={keywords} className="mt-5" />}
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
        {aside}
      </div>
    </section>
  );
}

export function CtaLink({ href, children, variant = "light" }: { href: string; children: React.ReactNode; variant?: "light" | "ghost" | "solid" }) {
  const cls = {
    light: "bg-white text-eaiq-kpmg hover:bg-eaiq-ice shadow-lg",
    ghost: "border border-white/30 text-white hover:bg-white/10",
    solid: "bg-eaiq-bright text-white hover:bg-eaiq-blue shadow-lg",
  }[variant];
  return (
    <Link href={href} className={`inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-bold transition-colors ${cls}`}>
      {children}
      {variant !== "ghost" && <ArrowRight className="h-4 w-4" />}
    </Link>
  );
}

/** The "rabbit hole" connector between acts: a teaser line and how deep you are. */
export function Bridge({ text, href, depth, label }: { text: string; href: string; depth: number; label: string }) {
  return (
    <div className="border-y border-slate-200 bg-white py-10 text-center">
      <div className="mx-auto max-w-3xl px-6">
        <p className="flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
          <span className="flex gap-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <i key={i} className={`h-1.5 w-6 rounded-full ${i <= depth ? "bg-eaiq-bright" : "bg-slate-200"}`} />
            ))}
          </span>
          Level {depth} of 5 · {label}
        </p>
        <a href={href} className="mt-4 inline-flex flex-col items-center gap-2 text-xl font-extrabold leading-snug text-eaiq-deep hover:text-eaiq-bright sm:text-2xl">
          {text}
          <ArrowDown className="h-5 w-5 text-eaiq-bright motion-safe:animate-bounce" />
        </a>
      </div>
    </div>
  );
}

/** The industry terms this page speaks to: observability, AIOps, SRE and so on. */
export function KeywordStrip({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label="Topics">
      {items.map((k) => (
        <li key={k} className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-wider text-slate-200">
          {k}
        </li>
      ))}
    </ul>
  );
}
