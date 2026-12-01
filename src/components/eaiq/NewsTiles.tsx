"use client";

import { useEffect, useState } from "react";
import { Clock, ExternalLink } from "lucide-react";

interface Article { title: string; description: string; url: string; image: string | null; source: string; publishedAt: string; }

function ago(iso: string) {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3.6e6);
  if (h < 1) return "just now";
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

/** Six latest data center and enterprise architecture stories. Hidden if the feed is unavailable. */
export function NewsTiles() {
  const [items, setItems] = useState<Article[] | null>(null);
  useEffect(() => {
    const load = (retry: boolean) =>
      fetch("/api/news")
        .then((r) => r.json())
        .then((d) => {
          const a = d.articles ?? [];
          if (!a.length && retry) setTimeout(() => load(false), 4000);
          else setItems(a);
        })
        .catch(() => (retry ? setTimeout(() => load(false), 4000) : setItems([])));
    load(true);
  }, []);
  if (!items || items.length === 0) return null;

  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex items-center gap-2">
          <i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Global news · data centers and enterprise architecture</p>
          <span className="ml-auto text-[11px] text-slate-400">Refreshes hourly</span>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((a) => (
            <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-lg">
              {a.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.image} alt="" loading="lazy" className="h-36 w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
              )}
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-bold uppercase tracking-wide text-eaiq-kpmg">{a.source}</span>
                  <span className="ml-auto flex items-center gap-1 text-slate-400"><Clock className="h-3 w-3" />{ago(a.publishedAt)}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-eaiq-deep">{a.title}</p>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{a.description}</p>
                <span className="mt-auto flex items-center gap-1 pt-3 text-xs font-semibold text-eaiq-bright">Read more <ExternalLink className="h-3 w-3" /></span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
